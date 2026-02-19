"use client";

import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusDot } from "@/components/ui/status-dot";
import { Server } from "lucide-react";

interface SystemHealthCardProps {
  data: any;
  loading?: boolean;
}

export function SystemHealthCard({ data, loading }: SystemHealthCardProps) {
  if (loading) {
    return (
      <Card className="animate-pulse">
        <div className="h-28" />
      </Card>
    );
  }

  const memPercent = data?.memory?.percent || 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-accent-blue" />
          <CardTitle>System Health</CardTitle>
        </div>
        <StatusDot status={data?.status === "good" ? "good" : "warn"} />
      </CardHeader>

      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] text-text-muted">Memory</span>
            <span className="text-[11px] text-text-dim">{data?.memory?.usedMB || 0}MB / {data?.memory?.totalMB || 0}MB</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${memPercent}%`,
                backgroundColor: memPercent > 80 ? "var(--color-status-warn)" : "var(--color-accent-green)",
              }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[11px] text-text-muted">Uptime</span>
          <span className="text-xs text-text">{data?.uptime?.formatted || "—"}</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[11px] text-text-muted">Load</span>
          <span className="text-xs text-text">{data?.load?.["1m"]?.toFixed(2) || "—"}</span>
        </div>
      </div>
    </Card>
  );
}
