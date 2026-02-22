import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export interface AgentConfig {
  id: string;
  name: string;
  description: string;
  framework: string;
  workspace: string;
  cliCommand: string;
  cliResponseParser: "openclaw-json" | "zeroclaw-stdout" | "zo-api" | "custom";
  healthUrl: string;
  killCommand: string;
  startCommand: string;
  configPath?: string;
  configFormat?: "json" | "toml";
  channels: string[];
  icon: string;
  color: string;
  personalityFiles?: string[];
  memoryDir?: string;
  skillsDir?: string;
  scriptsDir?: string;
}


function getAgentsFromEnv(): AgentConfig[] {
  const raw = process.env.AGENTS_CONFIG;
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        throw new Error("AGENTS_CONFIG must be a JSON array");
      }
      return parsed;
    } catch (err) {
      console.error("Failed to parse AGENTS_CONFIG:", err);
      console.error("Invalid JSON or format. AGENTS_CONFIG must be a valid JSON array of agent configs.");
      return [];
    }
  }

  const agents: AgentConfig[] = [];

  if (process.env.ZO_API_URL || process.env.ZO_CLIENT_IDENTITY_TOKEN) {
    agents.push({
      id: "primary",
      name: process.env.ZO_AGENT_NAME || "Primary",
      description: "Primary API agent",
      framework: "Zo Computer",
      workspace: process.env.ZO_WORKSPACE || "/home/workspace",
      cliCommand: "",
      cliResponseParser: "zo-api",
      healthUrl: "",
      killCommand: "",
      startCommand: "",
      channels: (process.env.ZO_CHANNELS || "Web Chat").split(",").map(s => s.trim()),
      icon: process.env.ZO_ICON || "sparkles",
      color: process.env.ZO_COLOR || "amber",
    });
  }

  // Support up to AGENT_5 (easily extensible)
  for (let i = 1; i <= 5; i++) {
    const prefix = `AGENT_${i}`;
    const cli = process.env[`${prefix}_CLI`];
    if (!cli) continue;

    agents.push({
      id: process.env[`${prefix}_ID`] || `agent-${i}`,
      name: process.env[`${prefix}_NAME`] || `Agent ${i}`,
      description: process.env[`${prefix}_DESCRIPTION`] || "",
      framework: process.env[`${prefix}_FRAMEWORK`] || "Custom",
      workspace: process.env[`${prefix}_WORKSPACE`] || "",
      cliCommand: cli,
      cliResponseParser: (process.env[`${prefix}_PARSER`] as AgentConfig["cliResponseParser"]) || "custom",
      healthUrl: process.env[`${prefix}_HEALTH_URL`] || "",
      killCommand: process.env[`${prefix}_KILL_CMD`] || "",
      startCommand: process.env[`${prefix}_START_CMD`] || "",
      configPath: process.env[`${prefix}_CONFIG_PATH`] || "",
      configFormat: (process.env[`${prefix}_CONFIG_FORMAT`] as "json" | "toml") || "json",
      channels: (process.env[`${prefix}_CHANNELS`] || "CLI").split(",").map(s => s.trim()),
      icon: process.env[`${prefix}_ICON`] || "bot",
      color: process.env[`${prefix}_COLOR`] || "green",
      personalityFiles: process.env[`${prefix}_PERSONALITY_FILES`]?.split(",").map(s => s.trim()),
      memoryDir: process.env[`${prefix}_MEMORY_DIR`] || "",
      skillsDir: process.env[`${prefix}_SKILLS_DIR`] || "",
      scriptsDir: process.env[`${prefix}_SCRIPTS_DIR`] || "",
    });
  }

  return agents;
}

let _agents: AgentConfig[] | null = null;
export function getAgents(): AgentConfig[] {
  if (!_agents) _agents = getAgentsFromEnv();
  return _agents;
}

export function getAgent(id: string): AgentConfig | undefined {
  return getAgents().find(a => a.id === id);
}

export function getPrimaryAgent(): AgentConfig | undefined {
  return getAgents()[0];
}

export function getZoWorkspace(): string {
  return process.env.ZO_WORKSPACE || "/home/workspace";
}

export function getCliAgents(): AgentConfig[] {
  return getAgents().filter(a => a.cliResponseParser !== "zo-api");
}

function parseCliResponse(stdout: string, parser: AgentConfig["cliResponseParser"]): string {
  switch (parser) {
    case "openclaw-json": {
      const data = JSON.parse(stdout);
      const text = data?.result?.payloads?.[0]?.text;
      if (!text) throw new Error("No response payload");
      return text;
    }
    case "zeroclaw-stdout": {
      const clean = stdout.replace(/\x1b\[[0-9;]*m/g, "").trim();
      const lines = clean.split("\n").filter(l => !l.match(/^\d{4}-/) && !l.includes("Memory initialized"));
      const reply = lines.join("\n").trim();
      if (!reply) throw new Error("No response");
      return reply;
    }
    default:
      return stdout.trim();
  }
}

/** Shell-escape a string for safe interpolation into single-quoted contexts */
function shellEscape(s: string): string {
  // Replace single quotes with the standard shell escape sequence
  // and strip any null bytes that could truncate the string
  return s.replace(/\0/g, "").replace(/'/g, "'\\''");
}

export async function askAgent(agent: AgentConfig, message: string): Promise<string> {
  if (agent.cliResponseParser === "zo-api") {
    return askZoApi(message);
  }

  if (!agent.cliCommand.includes("'{message}'") && !agent.cliCommand.includes("'{message}")) {
    // The CLI template must wrap {message} in single quotes for safe escaping.
    // If it doesn't, we wrap it ourselves after escaping.
    const escaped = shellEscape(message);
    const cmd = agent.cliCommand.replace("{message}", `'${escaped}'`);
    const { stdout } = await execAsync(cmd, { timeout: 60000 });
    return parseCliResponse(stdout, agent.cliResponseParser);
  }

  const escaped = shellEscape(message);
  const cmd = agent.cliCommand.replace("{message}", escaped);
  const { stdout } = await execAsync(cmd, { timeout: 60000 });
  return parseCliResponse(stdout, agent.cliResponseParser);
}

export async function askZoApi(message: string): Promise<string> {
  const url = process.env.ZO_API_URL || "https://api.zo.computer/zo/ask";
  const token = process.env.ZO_CLIENT_IDENTITY_TOKEN || "";

  const res = await fetch(url, {
    method: "POST",
    headers: { authorization: token, "content-type": "application/json" },
    body: JSON.stringify({ input: message }),
  });

  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  return data.output ?? "No response";
}

export async function checkAgentHealth(agent: AgentConfig): Promise<boolean> {
  if (!agent.healthUrl) return true;
  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(agent.healthUrl, { signal: controller.signal });
    clearTimeout(id);
    return res.ok || res.status < 500;
  } catch {
    return false;
  }
}

export async function restartAgent(agent: AgentConfig): Promise<{ name: string; status: string; error: string | null }> {
  try {
    if (agent.killCommand) await execAsync(agent.killCommand).catch(() => {});
    await new Promise(r => setTimeout(r, 1000));
    if (agent.startCommand) await execAsync(agent.startCommand);
    await new Promise(r => setTimeout(r, 3000));
    const healthy = await checkAgentHealth(agent);
    return { name: agent.name, status: healthy ? "restarted" : "restart_pending", error: null };
  } catch (err: any) {
    return { name: agent.name, status: "failed", error: err.message };
  }
}
