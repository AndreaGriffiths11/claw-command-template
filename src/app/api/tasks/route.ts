import { NextRequest, NextResponse } from "next/server";
import { readFile, writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { MAX_MESSAGE_LENGTH } from "@/lib/constants";

const DATA_DIR = process.env.DATA_DIR || join(process.cwd(), "data");
const TASKS_FILE = join(DATA_DIR, "tasks.json");

interface Task {
  id: string;
  agent: string;
  message: string;
  status: "pending" | "in_progress" | "completed";
  createdAt: string;
  completedAt?: string;
  response?: string;
  source: "chat" | "command";
}

async function readTasks(): Promise<Task[]> {
  try {
    const data = await readFile(TASKS_FILE, "utf-8");
    return JSON.parse(data);
  } catch {
    return [];
  }
}

async function writeTasks(tasks: Task[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(TASKS_FILE, JSON.stringify(tasks, null, 2));
}

export async function GET(req: NextRequest) {
  const status = req.nextUrl.searchParams.get("status");
  const tasks = await readTasks();
  const filtered = status ? tasks.filter(t => t.status === status) : tasks;
  return NextResponse.json({ tasks: filtered.reverse() });
}

export async function POST(req: NextRequest) {
  try {
    const { agent, message, source } = await req.json();
    if (!message?.trim()) {
      return NextResponse.json({ error: "message required" }, { status: 400 });
    }
    if (typeof message !== "string" || message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json({ error: `Message too long (max ${MAX_MESSAGE_LENGTH} characters)` }, { status: 400 });
    }

    const task: Task = {
      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      agent: agent || "default",
      message: message.trim(),
      status: "pending",
      createdAt: new Date().toISOString(),
      source: source || "chat",
    };

    const tasks = await readTasks();
    tasks.push(task);
    await writeTasks(tasks);
    return NextResponse.json({ task });
  } catch (error) {
    console.error("Task creation error:", error);
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { id, status, response } = await req.json();
    if (!id || typeof id !== "string") {
      return NextResponse.json({ error: "id required" }, { status: 400 });
    }
    const validStatuses = ["pending", "in_progress", "completed"] as const;
    if (status && !validStatuses.includes(status)) {
      return NextResponse.json({ error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` }, { status: 400 });
    }
    const tasks = await readTasks();
    const task = tasks.find(t => t.id === id);
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    task.status = status || task.status;
    if (response) task.response = response;
    if (status === "completed") task.completedAt = new Date().toISOString();

    await writeTasks(tasks);
    return NextResponse.json({ task });
  } catch (error) {
    console.error("Task update error:", error);
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 });
  }
}
