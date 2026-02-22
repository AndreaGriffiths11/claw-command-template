"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { TabBar } from "@/components/tab-bar";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { useFetch } from "@/lib/hooks";
import {
  Sparkles, Moon, Wrench, FileText, Terminal, Mail,
  MessageCircle, Globe, CheckCircle, XCircle,
} from "lucide-react";

function getAgentIcon(icon: string) {
  switch (icon) {
    case "sparkles": return <Sparkles className="w-8 h-8 text-accent-amber" />;
    case "moon": return <Moon className="w-8 h-8 text-accent-lavender" />;
    case "crab": return <span className="text-2xl">🦀</span>;
    default: return <Terminal className="w-8 h-8 text-accent-green" />;
  }
}

const AGENT_COLOR_CLASSES: Record<string, { bg: string; border: string }> = {
  amber: { bg: "bg-accent-amber/[0.1]", border: "border-accent-amber/20" },
  lavender: { bg: "bg-accent-lavender/[0.1]", border: "border-accent-lavender/20" },
  rose: { bg: "bg-accent-rose/[0.1]", border: "border-accent-rose/20" },
  green: { bg: "bg-accent-green/[0.1]", border: "border-accent-green/20" },
  blue: { bg: "bg-accent-blue/[0.1]", border: "border-accent-blue/20" },
  cyan: { bg: "bg-accent-cyan/[0.1]", border: "border-accent-cyan/20" },
  orange: { bg: "bg-accent-orange/[0.1]", border: "border-accent-orange/20" },
};

function getAgentColorClasses(color: string) {
  return AGENT_COLOR_CLASSES[color] || AGENT_COLOR_CLASSES.green;
}

function AgentTab({ agentId }: { agentId: string }) {
  const { data: profile, loading: profileLoading } = useFetch<any>(`/api/agent-profile?agent=${agentId}`);
  const { data: status } = useFetch<any>(`/api/agent-status?agent=${agentId}`);

  if (profileLoading) return <div className="text-text-dim text-sm animate-pulse py-12 text-center">Loading profile...</div>;

  const agentColors = getAgentColorClasses(status?.color || "green");

  return (
    <motion.div className="space-y-6" variants={staggerContainer} initial="hidden" animate="show">
      <motion.div variants={staggerItem} className="flex items-center gap-4 mb-6">
        <div className={`w-16 h-16 rounded-2xl ${agentColors.bg} border ${agentColors.border} flex items-center justify-center`}>
          {getAgentIcon(status?.icon || "terminal")}
        </div>
        <div>
          <h2 className="text-lg font-semibold text-text">{profile?.name || agentId} <span className="text-text-dim font-normal text-sm">({profile?.framework})</span></h2>
          <p className="text-xs text-text-muted">{profile?.description}</p>
        </div>
      </motion.div>

      {profile?.channels?.length > 0 && (
        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader><CardTitle>Channels</CardTitle></CardHeader>
            <div className="flex flex-wrap gap-2">
              {profile.channels.map((c: string) => (
                <Badge key={c} variant="blue">
                  {c.includes("SMS") || c.includes("Telegram") ? <MessageCircle className="w-3 h-3" /> : c.includes("Email") ? <Mail className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                  {c}
                </Badge>
              ))}
            </div>
          </Card>
        </motion.div>
      )}

      {profile?.integrations?.length > 0 && (
        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader><CardTitle>Integrations</CardTitle></CardHeader>
            <div className="flex flex-wrap gap-2">
              {profile.integrations.map((i: string) => (
                <Badge key={i} variant="green">{i}</Badge>
              ))}
            </div>
          </Card>
        </motion.div>
      )}

      {profile?.skills?.length > 0 && (
        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader><CardTitle>Skills ({profile.skills.length})</CardTitle></CardHeader>
            <div className="space-y-2">
              {profile.skills.map((s: any) => (
                <div key={typeof s === "string" ? s : s.name} className="flex items-start gap-2 py-1">
                  <Wrench className="w-3.5 h-3.5 text-accent-green mt-0.5 shrink-0" />
                  <div>
                    <span className="text-xs text-text">{typeof s === "string" ? s : s.name}</span>
                    {s.description && <p className="text-[10px] text-text-dim">{s.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      )}

      {profile?.scripts?.length > 0 && (
        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader><CardTitle>Scripts ({profile.scripts.length})</CardTitle></CardHeader>
            <div className="flex flex-wrap gap-2">
              {profile.scripts.map((s: string) => (
                <Badge key={s} variant="blue"><Terminal className="w-3 h-3" />{s}</Badge>
              ))}
            </div>
          </Card>
        </motion.div>
      )}

      {profile?.files && Object.keys(profile.files).length > 0 && (
        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader><CardTitle>Core Files</CardTitle></CardHeader>
            <div className="space-y-1">
              {Object.entries(profile.files).map(([name, content]) => (
                <div key={name} className="flex items-center gap-2 py-0.5">
                  <FileText className="w-3 h-3 text-text-dim shrink-0" />
                  <span className="text-xs text-text">{name}</span>
                  {content ? <CheckCircle className="w-3 h-3 text-accent-green ml-auto shrink-0" /> : <XCircle className="w-3 h-3 text-text-dim ml-auto shrink-0" />}
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      )}

      {profile?.projects?.length > 0 && (
        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader><CardTitle>Projects ({profile.projects.length})</CardTitle></CardHeader>
            <div className="flex flex-wrap gap-1.5">
              {profile.projects.map((p: string) => (
                <Badge key={p} variant="default">{p}</Badge>
              ))}
            </div>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}

function CompareTab({ agents }: { agents: any[] }) {
  return (
    <motion.div className="space-y-6" variants={staggerContainer} initial="hidden" animate="show">
      <motion.div variants={staggerItem}>
        <Card>
          <CardHeader><CardTitle>Configured Agents</CardTitle></CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="text-left py-2 text-text-muted font-medium">Agent</th>
                  <th className="text-left py-2 text-text-muted font-medium">Framework</th>
                  <th className="text-center py-2 text-text-muted font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {agents.map((a) => (
                  <tr key={a.id} className="border-b border-white/[0.04]">
                    <td className="py-1.5 text-text flex items-center gap-1.5">
                      {getAgentIcon(a.icon)} {a.name}
                    </td>
                    <td className="py-1.5 text-text-muted">{a.framework}</td>
                    <td className="text-center">
                      {a.status === "active" ? <CheckCircle className="w-3.5 h-3.5 text-accent-green inline" /> : <XCircle className="w-3.5 h-3.5 text-text-dim inline" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </motion.div>
    </motion.div>
  );
}

export default function AgentsPage() {
  const { data } = useFetch<any>("/api/agent-status");
  const agents = data?.agents || [];
  const [tab, setTab] = useState("");

  const tabs = [
    ...agents.map((a: any) => ({ id: a.id, label: a.name })),
    { id: "compare", label: "Compare" },
  ];

  useEffect(() => {
    if (agents.length > 0 && !tab) {
      const params = new URLSearchParams(window.location.search);
      const t = params.get("tab");
      setTab(t && tabs.some((tab: any) => tab.id === t) ? t : agents[0].id);
    }
  }, [agents]);

  const handleTabChange = (id: string) => {
    setTab(id);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", id);
    window.history.replaceState({}, "", url.toString());
  };

  if (!tab) return <div className="text-text-dim text-sm animate-pulse py-12 text-center">Loading agents...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Agents</h1>
        <TabBar tabs={tabs} activeTab={tab} onTabChange={handleTabChange} layoutId="agents-tab" />
      </div>
      {tab === "compare" ? <CompareTab agents={agents} /> : <AgentTab agentId={tab} />}
    </div>
  );
}
