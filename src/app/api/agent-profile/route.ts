import { NextRequest, NextResponse } from "next/server";
import { readFile, readdir } from "fs/promises";
import { existsSync } from "fs";
import { getAgent, getZoWorkspace } from "@/lib/agents";

export async function GET(request: NextRequest) {
  const agentId = new URL(request.url).searchParams.get("agent");
  if (!agentId) {
    return NextResponse.json({ error: "agent param required" }, { status: 400 });
  }

  const agent = getAgent(agentId);
  if (!agent) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  try {
    if (agent.cliResponseParser === "zo-api") {
      const workspace = getZoWorkspace();
      const skillsDir = `${workspace}/Skills`;
      const skills: { name: string; description: string | null }[] = [];
      if (existsSync(skillsDir)) {
        const entries = await readdir(skillsDir, { withFileTypes: true });
        for (const e of entries) {
          if (!e.isDirectory()) continue;
          let description: string | null = null;
          const skillMd = `${skillsDir}/${e.name}/SKILL.md`;
          if (existsSync(skillMd)) {
            const content = await readFile(skillMd, "utf-8");
            const descMatch = content.match(/description:\s*(.+)/i);
            if (descMatch) description = descMatch[1].trim();
          }
          skills.push({ name: e.name, description });
        }
      }

      const projectsDir = `${workspace}/Projects`;
      let projects: string[] = [];
      if (existsSync(projectsDir)) {
        const entries = await readdir(projectsDir, { withFileTypes: true });
        projects = entries.filter(e => e.isDirectory()).map(e => e.name);
      }

      return NextResponse.json({
        skills,
        projects,
        integrations: (process.env.ZO_INTEGRATIONS || "").split(",").map(s => s.trim()).filter(Boolean),
        channels: agent.channels,
        workspace,
      });
    }

    const files: Record<string, string | null> = {};
    if (agent.personalityFiles && agent.workspace) {
      for (const name of agent.personalityFiles) {
        const p = `${agent.workspace}/${name}`;
        files[name] = existsSync(p) ? await readFile(p, "utf-8") : null;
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
      name: agent.name,
      framework: agent.framework,
      channels: agent.channels,
      files,
      skills,
      scripts,
      workspace: agent.workspace,
      description: agent.description,
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
