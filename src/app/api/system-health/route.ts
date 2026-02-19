import { NextResponse } from "next/server";
import { readFile } from "fs/promises";

export async function GET() {
  try {
    const uptime = parseFloat(await readFile("/proc/uptime", "utf-8").then((s) => s.split(" ")[0]));
    const memInfo = await readFile("/proc/meminfo", "utf-8");

    const memTotal = parseInt(memInfo.match(/MemTotal:\s+(\d+)/)?.[1] || "0") / 1024;
    const memAvail = parseInt(memInfo.match(/MemAvailable:\s+(\d+)/)?.[1] || "0") / 1024;
    const memUsed = memTotal - memAvail;
    const memPercent = memTotal > 0 ? Math.round((memUsed / memTotal) * 100) : 0;

    const loadAvg = await readFile("/proc/loadavg", "utf-8");
    const [load1, load5, load15] = loadAvg.split(" ").slice(0, 3).map(Number);

    const days = Math.floor(uptime / 86400);
    const hours = Math.floor((uptime % 86400) / 3600);

    return NextResponse.json({
      uptime: { seconds: uptime, formatted: `${days}d ${hours}h` },
      memory: {
        totalMB: Math.round(memTotal),
        usedMB: Math.round(memUsed),
        availableMB: Math.round(memAvail),
        percent: memPercent,
      },
      load: { "1m": load1, "5m": load5, "15m": load15 },
      status: memPercent > 90 ? "warn" : "good",
    });
  } catch (e) {
    return NextResponse.json({ status: "error", error: String(e) }, { status: 500 });
  }
}
