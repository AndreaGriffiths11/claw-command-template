import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { existsSync } from "fs";

const SMS_LOG = process.env.SMS_LOG_PATH || "/tmp/zo-sms-log.json";
const RESTART_LOG = process.env.RESTART_LOG_PATH || "/tmp/agent-restart.log";

export async function GET() {
  try {
    let smsMessages: any[] = [];
    if (existsSync(SMS_LOG)) {
      try {
        const raw = await readFile(SMS_LOG, "utf-8");
        smsMessages = JSON.parse(raw);
      } catch {}
    }

    let restartEvents: any[] = [];
    if (existsSync(RESTART_LOG)) {
      try {
        const raw = await readFile(RESTART_LOG, "utf-8");
        const lines = raw.trim().split("\n").slice(-10);
        restartEvents = lines.map((line, i) => ({
          id: `restart-${i}`,
          channel: "System",
          from: "Health Check",
          preview: line.length > 80 ? line.slice(0, 80) + "..." : line,
          time: "recent",
          direction: "out",
        }));
      } catch {}
    }

    return NextResponse.json({
      messages: [...smsMessages, ...restartEvents].slice(0, 20),
      hasMore: false,
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
