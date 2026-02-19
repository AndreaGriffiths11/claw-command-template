"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { REFRESH_INTERVAL } from "@/lib/constants";
import { AgentStatusCard } from "@/components/dashboard/agent-status-card";
import { SystemHealthCard } from "@/components/dashboard/system-health-card";
import { GitHubCard } from "@/components/dashboard/github-card";
import { QuickStats } from "@/components/dashboard/quick-stats";

function useFetch<T>(url: string, interval = REFRESH_INTERVAL) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(() => {
    fetch(url)
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [url]);

  useEffect(() => {
    fetchData();
    const id = setInterval(fetchData, interval);
    return () => clearInterval(id);
  }, [fetchData, interval]);

  return { data, loading };
}

export default function Home() {
  const agents = useFetch<any>("/api/agent-status");
  const health = useFetch<any>("/api/system-health");
  const github = useFetch<any>("/api/github-activity", 60_000);

  const agentList = agents.data?.agents || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-text">Mission Control</h1>
          <p className="text-xs text-text-dim mt-0.5">Agent status overview</p>
        </div>
      </div>

      <QuickStats agents={agentList} />

      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        variants={staggerContainer}
        initial="hidden"
        animate="show"
      >
        {agentList.map((agent: any) => (
          <motion.div key={agent.id} variants={staggerItem}>
            <AgentStatusCard
              agent={agent.id}
              data={agent}
              loading={agents.loading}
              config={{ icon: agent.icon, color: agent.color, name: agent.name }}
            />
          </motion.div>
        ))}
        <motion.div variants={staggerItem}>
          <SystemHealthCard data={health.data} loading={health.loading} />
        </motion.div>
        <motion.div variants={staggerItem} className="col-span-full">
          <GitHubCard data={github.data} loading={github.loading} />
        </motion.div>
      </motion.div>
    </div>
  );
}
