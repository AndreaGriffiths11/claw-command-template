"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { PenTool, FileText, RefreshCw } from "lucide-react";

interface ContentItem {
  title: string;
  type: string;
  path: string;
  modified: string;
  stage: string;
  size: number;
}

interface PipelineData {
  total: number;
  columns: {
    idea: ContentItem[];
    draft: ContentItem[];
    review: ContentItem[];
    published: ContentItem[];
  };
}

const columnConfig = [
  { key: "idea" as const, name: "Idea", color: "text-text-dim" },
  { key: "draft" as const, name: "Draft", color: "text-accent-amber" },
  { key: "review" as const, name: "Review", color: "text-accent-blue" },
  { key: "published" as const, name: "Published", color: "text-accent-green" },
];

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

export default function ContentPage() {
  const [data, setData] = useState<PipelineData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(() => {
    setLoading(true);
    fetch("/api/content-pipeline")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-text">Content Pipeline</h1>
          <p className="text-xs text-text-dim mt-0.5">Main Branch newsletter + articles + talks</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className="p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-text-muted ${loading ? "animate-spin" : ""}`} />
          </button>
          <Badge variant="green">
            <PenTool className="w-3 h-3" />
            {data?.total || 0} items
          </Badge>
        </div>
      </div>

      {loading && !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {columnConfig.map((col) => (
            <Card key={col.key} className="animate-pulse">
              <div className="h-32" />
            </Card>
          ))}
        </div>
      ) : (
        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          variants={staggerContainer}
          initial="hidden"
          animate="show"
        >
          {columnConfig.map((col) => {
            const items = data?.columns?.[col.key] || [];
            return (
              <motion.div key={col.key} variants={staggerItem}>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className={`text-xs font-semibold uppercase tracking-wider ${col.color}`}>
                      {col.name}
                    </h3>
                    <span className="text-[10px] text-text-dim">{items.length}</span>
                  </div>
                  <div className="space-y-2">
                    {items.map((item) => (
                      <Card key={item.path} className="hover:bg-white/[0.06] transition-colors">
                        <div className="flex items-start gap-2">
                          <FileText className="w-3.5 h-3.5 text-text-dim shrink-0 mt-0.5" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-text font-medium mb-1 truncate">{item.title}</p>
                            <div className="flex items-center justify-between">
                              <Badge variant="default">{item.type}</Badge>
                              <span className="text-[10px] text-text-dim">{timeAgo(item.modified)}</span>
                            </div>
                            <span className="text-[9px] text-text-dim">{formatSize(item.size)}</span>
                          </div>
                        </div>
                      </Card>
                    ))}
                    {items.length === 0 && (
                      <div className="rounded-2xl border border-dashed border-white/[0.06] p-6 text-center">
                        <p className="text-[11px] text-text-dim">Nothing here yet</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}
