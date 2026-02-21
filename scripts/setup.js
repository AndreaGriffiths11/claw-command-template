#!/usr/bin/env node

/**
 * Claw Command Center — Auto Setup
 *
 * Detects installed agents (OpenClaw, ZeroClaw, Zo API) and generates .env.local.
 * Run: node scripts/setup.js
 *
 * Can also be invoked by an agent:
 *   openclaw agent -m "run: cd /path/to/claw-command-center && node scripts/setup.js --auto"
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const crypto = require("crypto");
const readline = require("readline");

const ENV_FILE = path.join(__dirname, "..", ".env.local");
const AUTO_MODE = process.argv.includes("--auto") || process.argv.includes("-y");
const JSON_OUTPUT = process.argv.includes("--json");

// ─── Colors ──────────────────────────────────────────────────────────────────

const c = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  red: "\x1b[31m",
};

function log(msg) { if (!JSON_OUTPUT) console.log(msg); }
function heading(msg) { log(`\n${c.bold}${c.cyan}${msg}${c.reset}`); }
function found(msg) { log(`  ${c.green}✓${c.reset} ${msg}`); }
function notFound(msg) { log(`  ${c.dim}✗ ${msg}${c.reset}`); }
function warn(msg) { log(`  ${c.yellow}⚠${c.reset} ${msg}`); }
function info(msg) { log(`  ${c.blue}→${c.reset} ${msg}`); }

// ─── Detection helpers ───────────────────────────────────────────────────────

function which(cmd) {
  try {
    return execSync(`which ${cmd} 2>/dev/null`).toString().trim();
  } catch { return null; }
}

function fileExists(p) {
  try { return fs.existsSync(p); } catch { return false; }
}

function readJson(p) {
  try { return JSON.parse(fs.readFileSync(p, "utf-8")); } catch { return null; }
}

function readToml(p) {
  try {
    const content = fs.readFileSync(p, "utf-8");
    const get = (key) => {
      const m = content.match(new RegExp(`${key}\\s*=\\s*"([^"]+)"`));
      return m ? m[1] : null;
    };
    return { raw: content, get };
  } catch { return null; }
}

function probeHealth(url, timeoutMs = 3000) {
  try {
    execSync(`curl -sf --max-time ${Math.ceil(timeoutMs / 1000)} "${url}" > /dev/null 2>&1`);
    return true;
  } catch { return false; }
}

function getEnv(key) {
  return process.env[key] || null;
}

// ─── Detect OpenClaw ─────────────────────────────────────────────────────────

function detectOpenClaw() {
  heading("Scanning for OpenClaw...");

  const searchPaths = [
    path.join(process.env.HOME || "/root", ".openclaw"),
    "/root/.openclaw",
    "/home/workspace/.openclaw",
  ];

  let openclawDir = null;
  let configPath = null;
  let binPath = null;
  let workspace = null;

  // Find install directory
  for (const p of searchPaths) {
    if (fileExists(path.join(p, "openclaw.json"))) {
      openclawDir = p;
      configPath = path.join(p, "openclaw.json");
      found(`Config: ${configPath}`);
      break;
    }
  }

  if (!openclawDir) {
    // Try finding config anywhere
    try {
      const result = execSync("find / -name 'openclaw.json' -maxdepth 5 2>/dev/null | head -1").toString().trim();
      if (result) {
        configPath = result;
        openclawDir = path.dirname(result);
        found(`Config: ${configPath}`);
      }
    } catch {}
  }

  if (!openclawDir) {
    notFound("OpenClaw not found");
    return null;
  }

  // Find binary
  const possibleBins = [
    path.join(openclawDir, "bin", "openclaw"),
    which("openclaw"),
  ].filter(Boolean);

  for (const p of possibleBins) {
    if (p && fileExists(p)) {
      binPath = p;
      found(`Binary: ${binPath}`);
      break;
    }
  }

  // Find workspace
  const possibleWorkspaces = [
    path.join(openclawDir, "workspace"),
  ];
  for (const p of possibleWorkspaces) {
    if (fileExists(p)) {
      workspace = p;
      found(`Workspace: ${workspace}`);
      break;
    }
  }

  // Read config for model info
  let model = "unknown";
  const config = readJson(configPath);
  if (config) {
    model = config?.agents?.defaults?.model?.primary || config?.default_model || "unknown";
    if (model !== "unknown") found(`Model: ${model}`);
    
    // Security check: warn if gateway is not bound to localhost
    if (config?.gateway?.bind && config.gateway.bind !== "127.0.0.1" && config.gateway.bind !== "localhost") {
      warn(`OpenClaw gateway bound to ${config.gateway.bind} — should be 127.0.0.1 for security`);
      info(`Edit ${configPath} and set gateway.bind to "127.0.0.1"`);
    }
  }

  // Check health
  const healthPorts = [19001, 19000, 8081];
  let healthUrl = null;
  for (const port of healthPorts) {
    const url = `http://127.0.0.1:${port}/`;
    if (probeHealth(url)) {
      healthUrl = url;
      found(`Gateway online: ${url}`);
      break;
    }
  }
  if (!healthUrl) warn("Gateway not responding (agent may be stopped)");

  // Check for personality files
  const personalityFiles = [];
  if (workspace) {
    for (const f of ["SOUL.md", "IDENTITY.md", "TOOLS.md", "AGENTS.md", "USER.md", "BOOTSTRAP.md"]) {
      if (fileExists(path.join(workspace, f))) personalityFiles.push(f);
    }
    if (personalityFiles.length > 0) found(`Personality files: ${personalityFiles.join(", ")}`);
  }

  const hasMemory = workspace && fileExists(path.join(workspace, "memory"));
  const hasSkills = workspace && fileExists(path.join(workspace, "skills"));
  const hasScripts = workspace && fileExists(path.join(workspace, "scripts"));

  return {
    id: "openclaw",
    name: "OpenClaw Agent",
    description: "OpenClaw-powered agent",
    framework: "OpenClaw",
    workspace,
    cli: binPath ? `${binPath} agent --agent main -m '{message}' --json` : null,
    parser: "openclaw-json",
    healthUrl,
    healthPort: healthUrl ? new URL(healthUrl).port : "19001",
    killCmd: "pkill -9 openclaw",
    startCmd: "nohup openclaw > /dev/shm/openclaw.log 2>&1 &",
    configPath,
    configFormat: "json",
    icon: "moon",
    color: "lavender",
    personalityFiles,
    hasMemory,
    hasSkills,
    hasScripts,
    model,
  };
}

// ─── Detect ZeroClaw ─────────────────────────────────────────────────────────

function detectZeroClaw() {
  heading("Scanning for ZeroClaw...");

  const binPath = which("zeroclaw");
  if (!binPath) {
    notFound("ZeroClaw not found");
    return null;
  }
  found(`Binary: ${binPath}`);

  const searchPaths = [
    path.join(process.env.HOME || "/root", ".zeroclaw"),
    "/root/.zeroclaw",
  ];

  let configPath = null;
  let workspace = null;

  for (const p of searchPaths) {
    const cfg = path.join(p, "config.toml");
    if (fileExists(cfg)) {
      configPath = cfg;
      found(`Config: ${configPath}`);
      break;
    }
  }

  if (!configPath) {
    try {
      const result = execSync("find / -name 'config.toml' -path '*zeroclaw*' -maxdepth 5 2>/dev/null | head -1").toString().trim();
      if (result) {
        configPath = result;
        found(`Config: ${configPath}`);
      }
    } catch {}
  }

  // Workspace
  const zeroDir = configPath ? path.dirname(configPath) : null;
  if (zeroDir) {
    const ws = path.join(zeroDir, "workspace");
    if (fileExists(ws)) {
      workspace = ws;
      found(`Workspace: ${workspace}`);
    }
  }

  // Read config
  let model = "unknown";
  let provider = "unknown";
  if (configPath) {
    const toml = readToml(configPath);
    if (toml) {
      model = toml.get("default_model") || "unknown";
      provider = toml.get("default_provider") || "unknown";
      if (model !== "unknown") found(`Model: ${model} (${provider})`);
      
      // Security check: warn if gateway is not bound to localhost
      const hostMatch = toml.raw.match(/host\s*=\s*"([^"]+)"/);
      if (hostMatch && hostMatch[1] !== "127.0.0.1" && hostMatch[1] !== "localhost") {
        warn(`ZeroClaw gateway bound to ${hostMatch[1]} — should be 127.0.0.1 for security`);
        info(`Edit ${configPath} and set gateway.host to "127.0.0.1"`);
      }
    }
  }

  // Check health
  const healthPorts = [8080, 8081, 3001];
  let healthUrl = null;
  for (const port of healthPorts) {
    const url = `http://127.0.0.1:${port}/health`;
    if (probeHealth(url)) {
      healthUrl = url;
      found(`Gateway online: ${url}`);
      break;
    }
  }
  if (!healthUrl) warn("Gateway not responding (agent may be stopped)");

  return {
    id: "zeroclaw",
    name: "ZeroClaw Agent",
    description: "ZeroClaw-powered agent",
    framework: "ZeroClaw",
    workspace,
    cli: `zeroclaw agent -m '{message}'`,
    parser: "zeroclaw-stdout",
    healthUrl,
    healthPort: healthUrl ? new URL(healthUrl).port : "8080",
    killCmd: "pkill -9 zeroclaw",
    startCmd: "nohup zeroclaw daemon > /dev/shm/zeroclaw.log 2>&1 &",
    configPath,
    configFormat: "toml",
    icon: "crab",
    color: "rose",
    channels: "Telegram,CLI",
    model,
    provider,
  };
}

// ─── Detect Zo API ───────────────────────────────────────────────────────────

function detectZoApi() {
  heading("Scanning for Zo API...");

  const token = getEnv("ZO_CLIENT_IDENTITY_TOKEN");
  const zoUser = getEnv("ZO_USER");

  if (token) {
    found(`ZO_CLIENT_IDENTITY_TOKEN found in environment`);
    if (zoUser) found(`ZO_USER: ${zoUser}`);

    // Check workspace
    const workspace = getEnv("ZO_WORKSPACE") || "/home/workspace";
    if (fileExists(workspace)) {
      found(`Workspace: ${workspace}`);
    }

    const hasSkills = fileExists(path.join(workspace, "Skills"));
    const hasProjects = fileExists(path.join(workspace, "Projects"));

    return {
      detected: true,
      token: "(from environment)",
      workspace,
      hasSkills,
      hasProjects,
      user: zoUser,
    };
  }

  // Check if we're on a Zo machine
  if (fileExists("/etc/zo") || fileExists("/home/.z")) {
    found("Zo Computer detected (filesystem markers)");
    return {
      detected: true,
      token: null,
      workspace: "/home/workspace",
      hasSkills: fileExists("/home/workspace/Skills"),
      hasProjects: fileExists("/home/workspace/Projects"),
      note: "ZO_CLIENT_IDENTITY_TOKEN not in env — you may need to set it manually",
    };
  }

  notFound("Zo API not detected");
  return null;
}

// ─── Detect GitHub ───────────────────────────────────────────────────────────

function detectGitHub() {
  heading("Checking GitHub CLI...");

  const ghPath = which("gh");
  if (!ghPath) {
    notFound("gh CLI not found");
    return null;
  }

  try {
    const status = execSync("gh auth status 2>&1").toString();
    const userMatch = status.match(/Logged in to github\.com account (\S+)/);
    if (userMatch) {
      found(`Authenticated as: ${userMatch[1]}`);
      return { username: userMatch[1] };
    }
  } catch {}

  notFound("gh CLI found but not authenticated");
  return null;
}

// ─── Generate .env.local ─────────────────────────────────────────────────────

function generateEnv(results) {
  const { openclaw, zeroclaw, zo, github } = results;
  const lines = [];

  lines.push("# Generated by: node scripts/setup.js");
  lines.push(`# Date: ${new Date().toISOString()}`);
  lines.push("");

  // App
  lines.push("# --- App ---");
  lines.push(`NEXT_PUBLIC_APP_NAME="Claw Command Center"`);
  lines.push(`APP_URL=`);
  lines.push("");

  // Auth
  lines.push("# --- Authentication ---");
  lines.push(`SESSION_SECRET=${crypto.randomBytes(32).toString("hex")}`);
  lines.push(`GITHUB_CLIENT_ID=         # Create at https://github.com/settings/developers`);
  lines.push(`GITHUB_CLIENT_SECRET=     # From your GitHub OAuth App`);
  if (github?.username) {
    lines.push(`GITHUB_ALLOWED_USERS=${github.username}`);
    lines.push(`GITHUB_USERNAME=${github.username}`);
  } else {
    lines.push(`GITHUB_ALLOWED_USERS=     # Your GitHub username`);
    lines.push(`GITHUB_USERNAME=`);
  }
  lines.push("");

  // Zo
  if (zo?.detected) {
    lines.push("# --- Zo (Primary Agent) ---");
    lines.push(`ZO_WORKSPACE=${zo.workspace || "/home/workspace"}`);
    lines.push(`ZO_API_URL=https://api.zo.computer/zo/ask`);
    if (zo.token && zo.token !== "(from environment)") {
      lines.push(`ZO_CLIENT_IDENTITY_TOKEN=${zo.token}`);
    } else {
      lines.push(`ZO_CLIENT_IDENTITY_TOKEN=  # Set if not already in environment`);
    }
    lines.push(`ZO_AGENT_NAME=Zo`);
    lines.push("");
  }

  // Agent 1 (OpenClaw)
  if (openclaw) {
    lines.push("# --- Agent 1: OpenClaw ---");
    lines.push(`AGENT_1_ID=${openclaw.id}`);
    lines.push(`AGENT_1_NAME=${openclaw.name}`);
    lines.push(`AGENT_1_DESCRIPTION=${openclaw.description}`);
    lines.push(`AGENT_1_FRAMEWORK=${openclaw.framework}`);
    if (openclaw.workspace) lines.push(`AGENT_1_WORKSPACE=${openclaw.workspace}`);
    if (openclaw.cli) lines.push(`AGENT_1_CLI=${openclaw.cli}`);
    lines.push(`AGENT_1_PARSER=${openclaw.parser}`);
    lines.push(`AGENT_1_HEALTH_URL=${openclaw.healthUrl || `http://127.0.0.1:${openclaw.healthPort}/`}`);
    lines.push(`AGENT_1_KILL_CMD=${openclaw.killCmd}`);
    lines.push(`AGENT_1_START_CMD=${openclaw.startCmd}`);
    if (openclaw.configPath) lines.push(`AGENT_1_CONFIG_PATH=${openclaw.configPath}`);
    lines.push(`AGENT_1_CONFIG_FORMAT=${openclaw.configFormat}`);
    lines.push(`AGENT_1_CHANNELS=Web Chat`);
    lines.push(`AGENT_1_ICON=${openclaw.icon}`);
    lines.push(`AGENT_1_COLOR=${openclaw.color}`);
    if (openclaw.personalityFiles.length > 0) {
      lines.push(`AGENT_1_PERSONALITY_FILES=${openclaw.personalityFiles.join(",")}`);
    }
    if (openclaw.hasMemory) lines.push(`AGENT_1_MEMORY_DIR=memory`);
    if (openclaw.hasSkills) lines.push(`AGENT_1_SKILLS_DIR=skills`);
    if (openclaw.hasScripts) lines.push(`AGENT_1_SCRIPTS_DIR=scripts`);
    lines.push("");
  }

  // Agent 2 (ZeroClaw)
  if (zeroclaw) {
    lines.push("# --- Agent 2: ZeroClaw ---");
    lines.push(`AGENT_2_ID=${zeroclaw.id}`);
    lines.push(`AGENT_2_NAME=${zeroclaw.name}`);
    lines.push(`AGENT_2_DESCRIPTION=${zeroclaw.description}`);
    lines.push(`AGENT_2_FRAMEWORK=${zeroclaw.framework}`);
    if (zeroclaw.workspace) lines.push(`AGENT_2_WORKSPACE=${zeroclaw.workspace}`);
    lines.push(`AGENT_2_CLI=${zeroclaw.cli}`);
    lines.push(`AGENT_2_PARSER=${zeroclaw.parser}`);
    lines.push(`AGENT_2_HEALTH_URL=${zeroclaw.healthUrl || `http://127.0.0.1:${zeroclaw.healthPort}/health`}`);
    lines.push(`AGENT_2_KILL_CMD=${zeroclaw.killCmd}`);
    lines.push(`AGENT_2_START_CMD=${zeroclaw.startCmd}`);
    if (zeroclaw.configPath) lines.push(`AGENT_2_CONFIG_PATH=${zeroclaw.configPath}`);
    lines.push(`AGENT_2_CONFIG_FORMAT=${zeroclaw.configFormat}`);
    lines.push(`AGENT_2_CHANNELS=${zeroclaw.channels || "Telegram,CLI"}`);
    lines.push(`AGENT_2_ICON=${zeroclaw.icon}`);
    lines.push(`AGENT_2_COLOR=${zeroclaw.color}`);
    lines.push("");
  }

  return lines.join("\n") + "\n";
}

// ─── Interactive prompts ─────────────────────────────────────────────────────

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(`${c.cyan}?${c.reset} ${question} `, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  log(`${c.bold}${c.magenta}`);
  log(`  🐾 Claw Command Center — Setup`);
  log(`${c.reset}${c.dim}  Auto-detecting agents on this system...${c.reset}`);

  const openclaw = detectOpenClaw();
  const zeroclaw = detectZeroClaw();
  const zo = detectZoApi();
  const github = detectGitHub();

  // Summary
  heading("Detection Summary");
  const agentCount = [openclaw, zeroclaw, zo?.detected ? zo : null].filter(Boolean).length;

  if (agentCount === 0) {
    warn("No agents detected. You can still configure manually in .env.local");
  } else {
    found(`${agentCount} agent(s) detected`);
  }

  // JSON mode — just output results and exit
  if (JSON_OUTPUT) {
    const output = {
      agents: { openclaw, zeroclaw, zo },
      github,
      agentCount,
    };
    console.log(JSON.stringify(output, null, 2));
    return;
  }

  // Check for existing .env.local
  if (fileExists(ENV_FILE)) {
    if (!AUTO_MODE) {
      const overwrite = await ask(`${c.yellow}.env.local already exists.${c.reset} Overwrite? (y/N)`);
      if (overwrite.toLowerCase() !== "y") {
        log(`\n  Keeping existing .env.local. Run with --auto to skip prompts.`);
        process.exit(0);
      }
    } else {
      warn(".env.local exists — overwriting (--auto mode)");
    }
  }

  // Agent naming
  if (!AUTO_MODE && openclaw) {
    const name = await ask(`Name for OpenClaw agent? (${openclaw.name})`);
    if (name) openclaw.name = name;
    const id = await ask(`ID for this agent? (${openclaw.id})`);
    if (id) openclaw.id = id;
  }

  if (!AUTO_MODE && zeroclaw) {
    const name = await ask(`Name for ZeroClaw agent? (${zeroclaw.name})`);
    if (name) zeroclaw.name = name;
    const id = await ask(`ID for this agent? (${zeroclaw.id})`);
    if (id) zeroclaw.id = id;
  }

  // Generate
  const envContent = generateEnv({ openclaw, zeroclaw, zo, github });
  fs.writeFileSync(ENV_FILE, envContent);

  heading("Setup Complete!");
  found(`.env.local written to ${ENV_FILE}`);
  log("");

  if (!github?.username) {
    info("Next: Set GITHUB_USERNAME in .env.local");
  }

  log(`  ${c.bold}Remaining manual steps:${c.reset}`);
  log("");
  log(`  1. Create a GitHub OAuth App:`);
  log(`     ${c.cyan}https://github.com/settings/developers${c.reset}`);
  log(`     → "New OAuth App"`);
  log(`     → Callback URL: ${c.green}https://YOUR_DOMAIN/api/auth/callback${c.reset}`);
  log("");
  log(`  2. Add the Client ID and Secret to .env.local:`);
  log(`     ${c.dim}GITHUB_CLIENT_ID=...${c.reset}`);
  log(`     ${c.dim}GITHUB_CLIENT_SECRET=...${c.reset}`);
  log("");
  log(`  3. Start the dashboard:`);
  log(`     ${c.green}npm run build && npm start${c.reset}`);
  log("");
  log(`  ${c.bold}Security Reminder:${c.reset}`);
  log("");
  log(`  - Ensure that all agent gateways are bound to localhost (127.0.0.1)`);
  log(`  - Avoid exposing agent APIs to the public internet`);
  log("");
}

main().catch((err) => {
  console.error("Setup failed:", err);
  process.exit(1);
});
