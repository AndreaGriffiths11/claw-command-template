import { NextRequest, NextResponse } from "next/server";
import { readFile, readdir } from "fs/promises";
import { existsSync } from "fs";
import { getAgent, getAgents, checkAgentHealth } from "@/lib/agents";

export async function GET(request: NextRequest) {
  const agentId = new URL(request.url).searchParams.get("agent");

  if (!agentId) {
    const agents = getAgents();
    const statuses = await Promise.all(agents.map(async (a) => {
      const online = await checkAgentHealth(a);
      return { id: a.id, name: a.name, status: online ? "active" : "offline", framework: a.framework };
    }));
    return NextResponse.json({ agents: statuses });
  }

  const agent = getAgent(agentId);
  if (!agent) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  try {
    const online = await checkAgentHealth(agent);

    let model = "unknown";
    let provider = "unknown";
    if (agent.configPath && existsSync(agent.configPath)) {
      const config = await readFile(agent.configPath, "utf-8");
      if (agent.configFormat === "json") {
        try {
          const parsed = JSON.parse(config);
          model = parsed?.agents?.defaults?.model?.primary || parsed?.default_model || parsed?.model || "unknown";
        } catch {}
      } else if (agent.configFormat === "toml") {
        const modelMatch = config.match(/default_model\s*=\s*"([^"]+)"/);
        const providerMatch = config.match(/default_provider\s*=\s*"([^"]+)"/);
        if (modelMatch) model = modelMatch[1];
        if (providerMatch) provider = providerMatch[1];
      }
    }

    let heartbeat = null;
    const hbPath = `${agent.workspace}/HEARTBEAT.md`;
    if (agent.workspace && existsSync(hbPath)) {
      heartbeat = await readFile(hbPath, "utf-8");
    }

    let memoryFileCount = 0;
    let latestMemory: string | null = null;
    if (agent.memoryDir && agent.workspace) {
      const memDir = `${agent.workspace}/${agent.memoryDir}`;
      if (existsSync(memDir)) {
        const entries = await readdir(memDir);
        const files = entries.filter(e => e.endsWith(".md") || e.endsWith(".json")).sort().reverse();
        memoryFileCount = files.length;
        latestMemory = files[0] || null;
      }
    }

    let skills: string[] = [];
    if (agent.skillsDir && agent.workspace) {
      const dir = `${agent.workspace}/${agent.skillsDir}`;
      if (existsSync(dir)) {
        const entries = await readdir(dir, { withFileTypes: true });
        skills = entries.filter(e => e.isDirectory()).map(e => e.name);
      }
    }

    let scripts: string[] = [];
    if (agent.scriptsDir && agent.workspace) {
      const dir = `${agent.workspace}/${agent.scriptsDir}`;
      if (existsSync(dir)) {
        scripts = await readdir(dir);
      }
    }

    return NextResponse.json({
      id: agent.id,
      name: agent.name,
      status: online ? "active" : (heartbeat ? "unknown" : "offline"),
      online,
      model,
      provider,
      framework: agent.framework,
      channels: agent.channels,
      heartbeat,
      memoryFileCount,
      latestMemory,
      skills,
      scripts,
    });
  } catch (e) {
    return NextResponse.json({ status: "error", error: String(e) }, { status: 500 });
  }
}
