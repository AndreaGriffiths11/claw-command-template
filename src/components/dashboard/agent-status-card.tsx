"use client";

import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusDot } from "@/components/ui/status-dot";
import { Moon, Sparkles, Cog, Terminal, Bot, Brain, Zap, Cpu } from "lucide-react";

interface AgentStatusCardProps {
  agent: string;
  data: any;
  loading?: boolean;
  config?: { icon: string; color: string; name: string };
}

const ICON_COMPONENTS: Record<string, any> = {
  sparkles: Sparkles,
  moon: Moon,
  cog: Cog,
  terminal: Terminal,
  bot: Bot,
  brain: Brain,
  zap: Zap,
  cpu: Cpu,
};

const COLOR_CLASSES: Record<string, { text: string; bg: string; bgActive: string; border: string; badge: string }> = {
  amber: { text: "text-accent-amber", bg: "bg-accent-amber/[0.06]", bgActive: "bg-accent-amber/[0.08]", border: "border-accent-amber/20", badge: "amber" },
  lavender: { text: "text-accent-lavender", bg: "bg-accent-lavender/[0.06]", bgActive: "bg-accent-lavender/[0.08]", border: "border-accent-lavender/20", badge: "lavender" },
  rose: { text: "text-accent-rose", bg: "bg-accent-rose/[0.06]", bgActive: "bg-accent-rose/[0.08]", border: "border-accent-rose/20", badge: "rose" },
  green: { text: "text-accent-green", bg: "bg-accent-green/[0.06]", bgActive: "bg-accent-green/[0.08]", border: "border-accent-green/20", badge: "green" },
  blue: { text: "text-accent-blue", bg: "bg-accent-blue/[0.06]", bgActive: "bg-accent-blue/[0.08]", border: "border-accent-blue/20", badge: "blue" },
  cyan: { text: "text-accent-cyan", bg: "bg-accent-cyan/[0.06]", bgActive: "bg-accent-cyan/[0.08]", border: "border-accent-cyan/20", badge: "blue" },
  orange: { text: "text-accent-orange", bg: "bg-accent-orange/[0.06]", bgActive: "bg-accent-orange/[0.08]", border: "border-accent-orange/20", badge: "amber" },
};

export function getIconComponent(icon: string) {
  return ICON_COMPONENTS[icon] || Bot;
}

export function getColorClasses(color: string) {
  return COLOR_CLASSES[color] || COLOR_CLASSES.green;
}

export function AgentStatusCard({ agent, data, loading, config }: AgentStatusCardProps) {
  if (loading) {
    return (
      <Card className="animate-pulse">
        <div className="h-32 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full bg-white/[0.06]" />
        </div>
      </Card>
    );
  }

  const icon = config?.icon || data?.icon || "bot";
  const color = config?.color || data?.color || "green";
  const name = config?.name || data?.name || agent;

  const colors = getColorClasses(color);
  const Icon = getIconComponent(icon);
  const isOnline = data?.status === "active";

  return (
    <Card className={`${colors.bg} border-white/[0.06]`}>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${colors.text}`} />
          <CardTitle className={colors.text}>{name}</CardTitle>
        </div>
        <StatusDot status={isOnline ? "good" : data?.status === "error" ? "bad" : "idle"} />
      </CardHeader>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-text-muted">Status</span>
          <Badge variant={isOnline ? "green" : "default"}>
            {isOnline ? "Online" : data?.status || "unknown"}
          </Badge>
        </div>

        {data?.model && (
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-text-muted">Model</span>
            <span className="text-[10px] text-text-dim truncate max-w-[120px]">
              {data.model.split("/").pop() || data.model}
            </span>
          </div>
        )}

        {data?.framework && (
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-text-muted">Framework</span>
            <Badge variant={colors.badge as any}>{data.framework}</Badge>
          </div>
        )}

        {data?.skillCount !== undefined && (
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-text-muted">Skills</span>
            <Badge variant="green">{data.skillCount}</Badge>
          </div>
        )}

        {data?.memoryFileCount !== undefined && data.memoryFileCount > 0 && (
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-text-muted">Memory Files</span>
            <Badge variant={colors.badge as any}>{data.memoryFileCount}</Badge>
          </div>
        )}

        {data?.skills?.length > 0 && (
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-text-muted">Skills</span>
            <Badge variant="green">{data.skills.length}</Badge>
          </div>
        )}

        {data?.channels?.length > 0 && (
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-text-muted">Channels</span>
            <span className="text-[10px] text-text-dim">
              {data.channels.join(", ")}
            </span>
          </div>
        )}

        {data?.projectCount !== undefined && (
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-text-muted">Projects</span>
            <Badge variant="blue">{data.projectCount}</Badge>
          </div>
        )}

        {data?.workspaceFileCount !== undefined && (
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-text-muted">Workspace Files</span>
            <Badge variant={colors.badge as any}>{data.workspaceFileCount}</Badge>
          </div>
        )}
      </div>
    </Card>
  );
}
