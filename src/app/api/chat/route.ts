import { NextRequest, NextResponse } from "next/server";
import { readFile, writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { getAgent, getAgents, askAgent, askZoApi } from "@/lib/agents";
import { getConfig } from "@/lib/config";
import { MAX_MESSAGE_LENGTH } from "@/lib/constants";

// Rate limiter: track requests per user (simple in-memory, per-process)
const requestLog = new Map<string, number[]>();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX = 30; // 30 requests per minute
const RATE_LIMIT_MAX_KEYS = 10000;

function checkRateLimit(clientId: string): boolean {
  const now = Date.now();
  let requests = requestLog.get(clientId) || [];
  requests = requests.filter((t) => now - t < RATE_LIMIT_WINDOW);
  if (requests.length >= RATE_LIMIT_MAX) {
    return false;
  }
  requests.push(now);
  requestLog.set(clientId, requests);

  // Prune stale entries to prevent memory leak
  if (requestLog.size > RATE_LIMIT_MAX_KEYS) {
    for (const [key, timestamps] of requestLog) {
      const filtered = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW);
      if (filtered.length === 0) requestLog.delete(key);
    }
  }

  return true;
}

function buildPrompt(userMessage: string, history: string): string {
  const config = getConfig();
  return `${config.chatSystemPrompt}\n\nPrevious chat context:\n${history}\n\nUser's message: ${userMessage}`;
}

function formatHistory(messages: { role: string; content: string; agent?: string }[]): string {
  const recent = messages.filter((m) => m.role !== "system").slice(-6);
  if (recent.length === 0) return "(no previous messages)";
  return recent
    .map((m) => {
      const prefix = m.role === "user" ? "User" : (m.agent || "Agent");
      return `${prefix}: ${m.content}`;
    })
    .join("\n");
}

async function logTask(agent: string, message: string, aiReply: string) {
  try {
    const config = getConfig();
    const dataDir = config.dataDir;
    const tasksFile = join(process.cwd(), dataDir, "tasks.json");
    await mkdir(dataDir, { recursive: true });

    let tasks = [];
    try {
      const data = await readFile(tasksFile, "utf-8");
      tasks = JSON.parse(data);
    } catch {}

    tasks.push({
      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      agent,
      message,
      status: "pending",
      createdAt: new Date().toISOString(),
      source: "chat",
      aiReply,
    });

    // Prevent infinite growth: keep only last 1000 tasks
    if (tasks.length > 1000) {
      tasks = tasks.slice(-1000);
    }

    await writeFile(tasksFile, JSON.stringify(tasks, null, 2));
  } catch (err) {
    console.error("Failed to log task:", err);
  }
}

export async function POST(req: NextRequest) {
  try {
    // Rate limiting
    const clientId = req.headers.get("x-forwarded-for") || req.headers.get("user-agent") || "unknown";
    if (!checkRateLimit(clientId)) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Max 30 requests per minute." },
        { status: 429 }
      );
    }

    const { messages, agent: agentId } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: "messages required" }, { status: 400 });
    }

    const lastUserMsg = [...messages].reverse().find((m: { role: string }) => m.role === "user");
    if (!lastUserMsg) {
      return NextResponse.json({ error: "no user message" }, { status: 400 });
    }

    if (typeof lastUserMsg.content !== "string" || lastUserMsg.content.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `Message too long. Maximum ${MAX_MESSAGE_LENGTH} characters.` },
        { status: 400 }
      );
    }

    if (!agentId || typeof agentId !== "string") {
      return NextResponse.json({ error: "agent required" }, { status: 400 });
    }

    const history = formatHistory(messages.slice(0, -1));

    if (agentId === "all") {
      const agents = getAgents();
      const results = await Promise.all(
        agents.map(async (a) => {
          try {
            if (a.cliResponseParser === "zo-api") {
              return { id: a.id, reply: await askZoApi(buildPrompt(lastUserMsg.content, history)) };
            }
            return { id: a.id, reply: await askAgent(a, lastUserMsg.content) };
          } catch (err) {
            console.error(`Agent ${a.id} error:`, err);
            return { id: a.id, reply: `${a.name} unavailable` };
          }
        })
      );

      for (const r of results) {
        await logTask(r.id, lastUserMsg.content, r.reply);
      }

      const primary = results[0];
      return NextResponse.json({
        reply: primary?.reply || "No response",
        agentReplies: Object.fromEntries(results.map(r => [r.id, r.reply])),
        agent: "all",
      });
    }

    const agentConfig = getAgent(agentId);
    let reply: string;

    if (!agentConfig) {
      return NextResponse.json({ error: `Unknown agent: ${agentId}` }, { status: 400 });
    }

    try {
      if (agentConfig.cliResponseParser === "zo-api") {
        reply = await askZoApi(buildPrompt(lastUserMsg.content, history));
      } else {
        reply = await askAgent(agentConfig, lastUserMsg.content);
      }
    } catch (agentErr) {
      console.error(`Agent ${agentId} error:`, agentErr);
      return NextResponse.json(
        { error: `Agent ${agentConfig.name} failed to respond` },
        { status: 503 }
      );
    }

    await logTask(agentId, lastUserMsg.content, reply);
    return NextResponse.json({ reply, agent: agentId });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
