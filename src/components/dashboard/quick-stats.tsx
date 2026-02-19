"use client";

import { Card } from "@/components/ui/card";
import { Brain, Wrench, FolderOpen, Bot } from "lucide-react";

interface QuickStatsProps {
  agents: any[];
}

const stats = [
  { key: "agents", label: "Agents Online", icon: Bot, color: "text-accent-green" },
  { key: "memoryFiles", label: "Memory Files", icon: Brain, color: "text-accent-lavender" },
  { key: "skills", label: "Skills", icon: Wrench, color: "text-accent-amber" },
  { key: "projects", label: "Projects", icon: FolderOpen, color: "text-accent-blue" },
];

export function QuickStats({ agents }: QuickStatsProps) {
  const totalAgents = agents.length;
  const agentsOnline = agents.filter(a => a?.status === "active").length;

  const memoryFiles = agents.reduce((sum, a) => sum + (a?.memoryFileCount || 0), 0);
  const skills = agents.reduce((sum, a) => sum + (a?.skillCount || 0) + (a?.skills?.length || 0), 0);
  const projects = agents.reduce((sum, a) => sum + (a?.projectCount || 0), 0);

  const values: Record<string, number | string> = {
    agents: agentsOnline,
    memoryFiles,
    skills,
    projects,
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {stats.map((s) => {
        const Icon = s.icon;
        return (
          <Card key={s.key} className="text-center py-3 px-2">
            <Icon className={`w-4 h-4 mx-auto mb-1.5 ${s.color}`} />
            <div className="text-xl font-bold text-text">
              {s.key === "agents" ? `${values[s.key]}/${totalAgents}` : values[s.key]}
            </div>
            <div className="text-[10px] text-text-dim mt-0.5">{s.label}</div>
          </Card>
        );
      })}
    </div>
  );
}
