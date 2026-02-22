import { NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export async function GET() {
  try {
    // Get events for this week using the Zo scheduled agents list as a source
    // Also read any ical/calendar data if available

    // Get the start and end of current week
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay() + 1); // Monday
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6); // Sunday
    endOfWeek.setHours(23, 59, 59, 999);

    // Try to get scheduled agents as calendar-like events
    let scheduledEvents: any[] = [];
    try {
      // Read crontab or any scheduled tasks
      const { stdout } = await execAsync("crontab -l").catch(() => ({ stdout: "" }));
      if (stdout.trim()) {
        const lines = stdout.trim().split("\n").filter((l: string) => !l.startsWith("#") && l.trim());
        scheduledEvents = lines.map((line: string, i: number) => {
          const parts = line.trim().split(/\s+/);
          const cmd = parts.slice(5).join(" ");
          return {
            id: `cron-${i}`,
            title: cmd.length > 40 ? cmd.slice(0, 40) + "..." : cmd,
            type: "scheduled",
            recurring: true,
          };
        });
      }
    } catch {}

    return NextResponse.json({
      weekStart: startOfWeek.toISOString(),
      weekEnd: endOfWeek.toISOString(),
      events: scheduledEvents,
      source: "system",
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
