import { NextRequest, NextResponse } from "next/server";
import { readFile, writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { getAgent, getAgents, askAgent, askZoApi } from "@/lib/agents";

const DATA_DIR = process.env.DATA_DIR || join(process.cwd(), "data");
const TASKS_FILE = join(DATA_DIR, "tasks.json");

const SYSTEM_PROMPT_TEMPLATE = process.env.CHAT_SYSTEM_PROMPT ||
  "This message is coming from the user through the command center chat. Respond concisely and helpfully. Keep responses short and conversational.";

function buildPrompt(userMessage: string, history: string): string {
  return `${SYSTEM_PROMPT_TEMPLATE}\n\nPrevious chat context:\n${history}\n\nUser's message: ${userMessage}`;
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
    await mkdir(DATA_DIR, { recursive: true });
    let tasks = [];
    try {
      const data = await readFile(TASKS_FILE, "utf-8");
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

    await writeFile(TASKS_FILE, JSON.stringify(tasks, null, 2));
  } catch (err) {
    console.error("Failed to log task:", err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { messages, agent: agentId } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: "messages required" }, { status: 400 });
    }

    const lastUserMsg = [...messages].reverse().find((m: { role: string }) => m.role === "user");
    if (!lastUserMsg) {
      return NextResponse.json({ error: "no user message" }, { status: 400 });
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
          } catch {
            return { id: a.id, reply: `${a.name} unavailable` };
          }
        })
      );

      for (const r of results) {
        await logTask(r.id, lastUserMsg.content, r.reply);
      }

      const primary = results[0];
      const others = results.slice(1);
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

    if (agentConfig.cliResponseParser === "zo-api") {
      reply = await askZoApi(buildPrompt(lastUserMsg.content, history));
    } else {
      reply = await askAgent(agentConfig, lastUserMsg.content);
    }

    await logTask(agentId, lastUserMsg.content, reply);
    return NextResponse.json({ reply, agent: agentId });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
