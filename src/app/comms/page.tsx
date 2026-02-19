"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { TabBar } from "@/components/tab-bar";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { MessageCircle, Mail, Server, RefreshCw, Inbox } from "lucide-react";

const TABS = [
  { id: "messages", label: "Messages" },
  { id: "activity", label: "Activity" },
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

function MessagesTab() {
  const { data, loading, refetch } = useFetch<any>("/api/comms", 30000);
  const messages = data?.messages || [];

  const channelIcon = (channel: string) => {
    if (channel === "SMS") return <MessageCircle className="w-3.5 h-3.5 text-accent-green" />;
    if (channel === "Email") return <Mail className="w-3.5 h-3.5 text-accent-blue" />;
    return <Server className="w-3.5 h-3.5 text-accent-amber" />;
  };

  const channelBg = (channel: string) => {
    if (channel === "SMS") return "bg-accent-green/[0.1]";
    if (channel === "Email") return "bg-accent-blue/[0.1]";
    return "bg-accent-amber/[0.1]";
  };

  if (loading && !data) {
    return <Card><p className="text-xs text-text-dim text-center py-8">Loading messages...</p></Card>;
  }

  if (messages.length === 0) {
    return (
      <Card>
        <div className="text-center py-8">
          <Inbox className="w-8 h-8 text-text-dim mx-auto mb-2" />
          <p className="text-xs text-text-dim">No recent messages</p>
          <p className="text-[10px] text-text-dim mt-1">SMS and system notifications will appear here</p>
        </div>
      </Card>
    );
  }

  return (
    <motion.div className="space-y-2" variants={staggerContainer} initial="hidden" animate="show">
      <div className="flex justify-end mb-2">
        <button onClick={refetch} className="p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors" title="Refresh">
          <RefreshCw className="w-3.5 h-3.5 text-text-muted" />
        </button>
      </div>
      {messages.map((msg: any, i: number) => (
        <motion.div key={msg.id || i} variants={staggerItem}>
          <Card className="hover:bg-white/[0.06] transition-colors">
            <div className="flex items-start gap-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${channelBg(msg.channel)}`}>
                {channelIcon(msg.channel)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs font-medium text-text">{msg.from}</span>
                  <span className="text-[10px] text-text-dim">{msg.time}</span>
                </div>
                <p className="text-[11px] text-text-muted truncate">{msg.preview}</p>
              </div>
              <Badge variant={msg.direction === "in" ? "green" : "default"}>
                {msg.direction === "in" ? "in" : "out"}
              </Badge>
            </div>
          </Card>
        </motion.div>
      ))}
    </motion.div>
  );
}

function ActivityTab() {
  const { data } = useFetch<any>("/api/restart-agents", 15000);
  const agentStatuses = data?.agents || [];

  return (
    <motion.div className="space-y-3" variants={staggerContainer} initial="hidden" animate="show">
      <motion.div variants={staggerItem}>
        <Card>
          <CardHeader><CardTitle>Agent Status</CardTitle></CardHeader>
          <div className="space-y-2">
            {agentStatuses.map((a: any) => (
              <div key={a.id} className="flex items-center justify-between py-1">
                <span className="text-xs text-text">{a.name}</span>
                <Badge variant={a.status === "online" ? "green" : "rose"}>
                  {a.status || "checking..."}
                </Badge>
              </div>
            ))}
            {agentStatuses.length === 0 && (
              <p className="text-xs text-text-dim">No agents with health endpoints configured.</p>
            )}
          </div>
          {data?.timestamp && (
            <p className="text-[10px] text-text-dim mt-2">
              Last checked: {new Date(data.timestamp).toLocaleTimeString()}
            </p>
          )}
        </Card>
      </motion.div>
    </motion.div>
  );
}

export default function CommsPage() {
  const [tab, setTab] = useState("messages");
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Comms</h1>
        <TabBar tabs={TABS} activeTab={tab} onTabChange={setTab} layoutId="comms-tab" />
      </div>
      {tab === "messages" && <MessagesTab />}
      {tab === "activity" && <ActivityTab />}
    </div>
  );
}
