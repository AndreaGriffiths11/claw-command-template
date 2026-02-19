"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { TabBar } from "@/components/tab-bar";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusDot } from "@/components/ui/status-dot";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { getIconComponent, getColorClasses } from "@/components/dashboard/agent-status-card";
import { CheckCircle, Clock, Inbox, Users, Terminal } from "lucide-react";

const TABS = [
  { id: "inbox", label: "Inbox" },
  { id: "overview", label: "Overview" },
  { id: "calendar", label: "Calendar" },
];

function useFetch<T>(url: string, interval?: number) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const fetchData = useCallback(() => {
    fetch(url).then((r) => r.json()).then((d) => { setData(d); setLoading(false); }).catch(() => setLoading(false));
  }, [url]);
  useEffect(() => {
    fetchData();
    if (interval) {
      const id = setInterval(fetchData, interval);
      return () => clearInterval(id);
    }
  }, [fetchData, interval]);
  return { data, loading, refetch: fetchData };
}

interface Task {
  id: string;
  agent: string;
  message: string;
  status: string;
  createdAt: string;
  completedAt?: string;
  response?: string;
  aiReply?: string;
  source: string;
}

function InboxTab() {
  const { data, loading, refetch } = useFetch<{ tasks: Task[] }>("/api/tasks", 5000);
  const agents = useFetch<any>("/api/agent-status");
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all");

  const agentList = agents.data?.agents || [];
  const tasks = data?.tasks || [];
  const filtered = filter === "all" ? tasks : tasks.filter((t) => t.status === filter);
  const pendingCount = tasks.filter((t) => t.status === "pending").length;

  const markComplete = async (id: string) => {
    await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "completed" }),
    });
    refetch();
  };

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const agentIcon = (agentId: string) => {
    if (agentId === "all") return <Users className="w-4 h-4 text-accent-green" />;
    const agent = agentList.find((a: any) => a.id === agentId);
    if (!agent) return <Terminal className="w-4 h-4 text-text-dim" />;
    const Icon = getIconComponent(agent.icon || "bot");
    const colors = getColorClasses(agent.color || "green");
    return <Icon className={`w-4 h-4 ${colors.text}`} />;
  };

  const agentBadge = (agentId: string) => {
    if (agentId === "all") return <Badge variant="green">All</Badge>;
    const agent = agentList.find((a: any) => a.id === agentId);
    if (!agent) return <Badge variant="default">{agentId}</Badge>;
    const colors = getColorClasses(agent.color || "green");
    return <Badge variant={colors.badge as any}>{agent.name}</Badge>;
  };

  if (loading) {
    return <Card><p className="text-xs text-text-dim text-center py-8">Loading tasks...</p></Card>;
  }

  return (
    <motion.div className="space-y-4" variants={staggerContainer} initial="hidden" animate="show">
      <motion.div variants={staggerItem} className="flex items-center gap-2">
        <button onClick={() => setFilter("all")} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === "all" ? "bg-white/[0.06] text-text" : "text-text-muted hover:text-text"}`}>
          All ({tasks.length})
        </button>
        <button onClick={() => setFilter("pending")} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${filter === "pending" ? "bg-accent-amber/[0.1] text-accent-amber" : "text-text-muted hover:text-text"}`}>
          <Clock className="w-3 h-3" /> Pending ({pendingCount})
        </button>
        <button onClick={() => setFilter("completed")} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${filter === "completed" ? "bg-accent-green/[0.1] text-accent-green" : "text-text-muted hover:text-text"}`}>
          <CheckCircle className="w-3 h-3" /> Done
        </button>
      </motion.div>

      {filtered.length === 0 ? (
        <motion.div variants={staggerItem}>
          <Card>
            <div className="text-center py-8">
              <Inbox className="w-8 h-8 text-text-dim mx-auto mb-2" />
              <p className="text-xs text-text-dim">
                {filter === "all" ? "No tasks yet. Send a message in Chat to create one." : `No ${filter} tasks.`}
              </p>
            </div>
          </Card>
        </motion.div>
      ) : (
        filtered.map((task) => (
          <motion.div key={task.id} variants={staggerItem}>
            <Card className={task.status === "completed" ? "opacity-60" : ""}>
              <div className="flex items-start gap-3">
                <div className="shrink-0 mt-0.5">{agentIcon(task.agent)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] text-text-dim">{timeAgo(task.createdAt)}</span>
                    {agentBadge(task.agent)}
                    <Badge variant={task.status === "pending" ? "amber" : "green"}>{task.status}</Badge>
                  </div>
                  <p className="text-xs text-text mb-1">{task.message}</p>
                  {task.aiReply && (
                    <p className="text-[11px] text-text-muted mt-1 pl-2 border-l-2 border-white/[0.06]">
                      {task.aiReply.length > 150 ? task.aiReply.slice(0, 150) + "..." : task.aiReply}
                    </p>
                  )}
                  {task.response && <p className="text-[11px] text-accent-green mt-1">{task.response}</p>}
                </div>
                {task.status === "pending" && (
                  <button onClick={() => markComplete(task.id)} className="shrink-0 p-1.5 rounded-lg hover:bg-accent-green/[0.1] transition-colors" title="Mark complete">
                    <CheckCircle className="w-4 h-4 text-text-dim hover:text-accent-green" />
                  </button>
                )}
              </div>
            </Card>
          </motion.div>
        ))
      )}
    </motion.div>
  );
}

function OverviewTab() {
  const health = useFetch<Record<string, any>>("/api/system-health");
  const agentData = useFetch<any>("/api/restart-agents", 15000);

  const agentStatuses = agentData.data?.agents || [];

  return (
    <motion.div className="space-y-4" variants={staggerContainer} initial="hidden" animate="show">
      <motion.div variants={staggerItem}>
        <Card>
          <CardHeader>
            <CardTitle>System Status</CardTitle>
            <StatusDot status={health.data?.status === "good" ? "good" : "warn"} />
          </CardHeader>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted">Uptime</span>
              <span className="text-xs text-text">{health.data?.uptime?.formatted || "\u2014"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted">Memory Usage</span>
              <span className="text-xs text-text">{health.data?.memory?.percent || 0}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted">Load Average (1m)</span>
              <span className="text-xs text-text">{health.data?.load?.["1m"]?.toFixed(2) || "\u2014"}</span>
            </div>
          </div>
        </Card>
      </motion.div>

      <motion.div variants={staggerItem}>
        <Card>
          <CardHeader><CardTitle>Agent Status</CardTitle></CardHeader>
          <div className="space-y-2">
            {agentStatuses.map((a: any) => (
              <div key={a.id} className="flex items-center justify-between py-1">
                <div className="flex items-center gap-2">
                  <StatusDot status={a.status === "online" ? "good" : "bad"} />
                  <span className="text-xs text-text">{a.name}</span>
                </div>
                <Badge variant={a.status === "online" ? "green" : "rose"}>{a.status}</Badge>
              </div>
            ))}
            {agentStatuses.length === 0 && (
              <p className="text-xs text-text-dim">No agents with health endpoints configured.</p>
            )}
          </div>
        </Card>
      </motion.div>
    </motion.div>
  );
}

function CalendarTab() {
  const { data } = useFetch<any>("/api/calendar");
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - ((now.getDay() + 6) % 7));

  const weekDates = days.map((_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });

  const isToday = (date: Date) => {
    const today = new Date();
    return date.getDate() === today.getDate() && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
  };

  const scheduledEvents = data?.events || [];

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-4">
      <motion.div variants={staggerItem}>
        <Card>
          <CardHeader><CardTitle>This Week</CardTitle></CardHeader>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d, i) => (
              <div key={d} className="text-center">
                <div className={`text-[10px] mb-1 ${isToday(weekDates[i]) ? "text-accent-amber font-bold" : "text-text-dim"}`}>{d}</div>
                <div className={`text-[10px] mb-2 ${isToday(weekDates[i]) ? "text-accent-amber" : "text-text-dim"}`}>{weekDates[i].getDate()}</div>
                <div className={`min-h-[80px] rounded-lg border p-1 ${isToday(weekDates[i]) ? "bg-accent-amber/[0.04] border-accent-amber/20" : "bg-white/[0.02] border-white/[0.04]"}`}>
                  {scheduledEvents.length > 0 && i < 5 && (
                    <div className="text-[9px] bg-accent-blue/[0.1] text-accent-blue rounded px-1 py-0.5 mb-1 truncate">{scheduledEvents.length} tasks</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </motion.div>

      {scheduledEvents.length > 0 && (
        <motion.div variants={staggerItem}>
          <Card>
            <CardHeader><CardTitle>Scheduled Tasks</CardTitle></CardHeader>
            <div className="space-y-2">
              {scheduledEvents.slice(0, 8).map((event: any) => (
                <div key={event.id} className="flex items-center gap-2 py-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-accent-blue shrink-0" />
                  <span className="text-[11px] text-text truncate">{event.title}</span>
                  {event.recurring && <Badge variant="blue">recurring</Badge>}
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}

export default function OpsPage() {
  const [tab, setTab] = useState("inbox");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (t && TABS.some((tab) => tab.id === t)) setTab(t);
  }, []);

  const handleTabChange = (id: string) => {
    setTab(id);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", id);
    window.history.replaceState({}, "", url.toString());
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Operations</h1>
        <TabBar tabs={TABS} activeTab={tab} onTabChange={handleTabChange} layoutId="ops-tab" />
      </div>
      {tab === "inbox" && <InboxTab />}
      {tab === "overview" && <OverviewTab />}
      {tab === "calendar" && <CalendarTab />}
    </div>
  );
}
