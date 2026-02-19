import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { readFile, readdir } from "fs/promises";
import { promisify } from "util";
import { getZoWorkspace, getAgents } from "@/lib/agents";
import { join } from "path";

const execAsync = promisify(exec);
const DATA_DIR = process.env.DATA_DIR || join(process.cwd(), "data");

const ACTIONS: Record<string, () => Promise<string>> = {
  "system-status": async () => {
    const [uptime, mem, load] = await Promise.all([
      execAsync("uptime -p").then(r => r.stdout.trim()),
      execAsync("free -h | head -2").then(r => r.stdout.trim()),
      execAsync("cat /proc/loadavg").then(r => r.stdout.trim()),
    ]);
    const services = await execAsync(
      "ps aux | grep -E 'next|node' | grep -v grep | awk '{print $11}' | head -5"
    ).then(r => r.stdout.trim());
    return `Uptime: ${uptime}\n\nMemory:\n${mem}\n\nLoad: ${load}\n\nRunning processes:\n${services}`;
  },

  "github-activity": async () => {
    const username = process.env.GITHUB_USERNAME;
    if (!username) return "GITHUB_USERNAME not configured.";
    try {
      const res = await fetch(`https://api.github.com/users/${username}/events?per_page=10`);
      const events = await res.json();
      const summary = events
        .slice(0, 8)
        .map((e: any) => {
          const repo = e.repo?.name || "unknown";
          const type = e.type?.replace("Event", "") || "?";
          const date = new Date(e.created_at).toLocaleDateString();
          return `- ${type} on ${repo} (${date})`;
        })
        .join("\n");
      return `Recent GitHub activity for ${username}:\n${summary}`;
    } catch {
      return "Couldn't fetch GitHub activity right now.";
    }
  },

  "list-projects": async () => {
    const workspace = getZoWorkspace();
    try {
      const dirs = await readdir(`${workspace}/Projects`);
      return `Active projects:\n${dirs.filter(d => !d.startsWith(".")).map(d => `- ${d}`).join("\n")}`;
    } catch {
      return "Couldn't list projects.";
    }
  },

  "list-skills": async () => {
    const workspace = getZoWorkspace();
    try {
      const skills = await readdir(`${workspace}/Skills`);
      return `Available skills:\n${skills.map(s => `- ${s}`).join("\n")}`;
    } catch {
      return "No skills directory found.";
    }
  },

  "list-agents": async () => {
    const agents = getAgents();
    return `Configured agents:\n${agents.map(a => `- ${a.name} (${a.framework}) — ${a.description}`).join("\n")}`;
  },

  "pending-tasks": async () => {
    try {
      const tasks = await readFile(join(DATA_DIR, "tasks.json"), "utf-8");
      const parsed = JSON.parse(tasks);
      const pending = parsed.filter((t: any) => t.status === "pending");
      return `${pending.length} pending tasks.\n\n${pending
        .slice(0, 5)
        .map((t: any) => `- [${t.agent}] ${t.message.slice(0, 80)}...`)
        .join("\n")}`;
    } catch {
      return "No tasks in queue.";
    }
  },

  "disk-usage": async () => {
    const result = await execAsync("df -h / | tail -1");
    return `Disk usage:\n${result.stdout.trim()}`;
  },
};

export async function GET() {
  return NextResponse.json({
    actions: Object.keys(ACTIONS).map(id => ({ id, name: id.replace(/-/g, " ") })),
  });
}

export async function POST(req: NextRequest) {
  try {
    const { action } = await req.json();
    if (!action || !ACTIONS[action]) {
      return NextResponse.json({ error: `Unknown action. Available: ${Object.keys(ACTIONS).join(", ")}` }, { status: 400 });
    }
    const result = await ACTIONS[action]();
    return NextResponse.json({ action, result });
  } catch (error) {
    console.error("Action error:", error);
    return NextResponse.json({ error: "Action failed" }, { status: 500 });
  }
}
