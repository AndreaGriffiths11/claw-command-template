"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { getIconComponent, getColorClasses } from "@/components/dashboard/agent-status-card";
import { Folder, FileText, ChevronRight, Terminal } from "lucide-react";

function useFetch<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const fetchData = useCallback(() => {
    fetch(url).then((r) => r.json()).then((d) => { setData(d); setLoading(false); }).catch(() => setLoading(false));
  }, [url]);
  useEffect(() => { fetchData(); }, [fetchData]);
  return { data, loading, refetch: fetchData };
}

interface FileEntry {
  name: string;
  path: string;
  type: "file" | "dir";
  size?: number;
  modified?: string;
  children?: FileEntry[];
}

interface AgentInfo {
  id: string;
  name: string;
  icon: string;
  color: string;
  workspace?: string;
}

function FileTree({ entries, onSelect, depth = 0 }: { entries: FileEntry[]; onSelect: (path: string) => void; depth?: number }) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  return (
    <div className="space-y-0.5">
      {entries.map((entry) => (
        <div key={entry.path}>
          <button
            onClick={() => {
              if (entry.type === "dir") {
                setExpanded((prev) => {
                  const next = new Set(prev);
                  next.has(entry.path) ? next.delete(entry.path) : next.add(entry.path);
                  return next;
                });
              } else {
                onSelect(entry.path);
              }
            }}
            className="w-full flex items-center gap-1.5 px-2 py-1 rounded-lg text-left hover:bg-white/[0.04] transition-colors"
            style={{ paddingLeft: `${depth * 16 + 8}px` }}
          >
            {entry.type === "dir" ? (
              <>
                <ChevronRight className={`w-3 h-3 text-text-dim transition-transform ${expanded.has(entry.path) ? "rotate-90" : ""}`} />
                <Folder className="w-3.5 h-3.5 text-accent-amber shrink-0" />
              </>
            ) : (
              <>
                <span className="w-3" />
                <FileText className="w-3.5 h-3.5 text-text-dim shrink-0" />
              </>
            )}
            <span className="text-xs text-text truncate">{entry.name}</span>
            {entry.size !== undefined && (
              <span className="text-[9px] text-text-dim ml-auto shrink-0">
                {entry.size < 1024 ? `${entry.size}B` : `${(entry.size / 1024).toFixed(1)}KB`}
              </span>
            )}
          </button>
          {entry.type === "dir" && expanded.has(entry.path) && entry.children && (
            <FileTree entries={entry.children} onSelect={onSelect} depth={depth + 1} />
          )}
        </div>
      ))}
    </div>
  );
}

export default function WorkspacePage() {
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [activeAgent, setActiveAgent] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string | null>(null);
  const { data, loading } = useFetch<any>(`/api/workspace?agent=${activeAgent}`);

  useEffect(() => {
    fetch("/api/agent-status")
      .then((r) => r.json())
      .then((d) => {
        const list = (d.agents || []).map((a: any) => ({
          id: a.id,
          name: a.name,
          icon: a.icon || "bot",
          color: a.color || "green",
        }));
        setAgents(list);
        if (list.length > 0 && !activeAgent) setActiveAgent(list[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setSelectedFile(null);
    setFileContent(null);
  }, [activeAgent]);

  const handleFileSelect = (path: string) => {
    setSelectedFile(path);
    fetch(`/api/workspace?agent=${activeAgent}&file=${encodeURIComponent(path)}`)
      .then((r) => r.json())
      .then((d) => setFileContent(d.content || d.error || "Unable to read file"))
      .catch(() => setFileContent("Error reading file"));
  };

  const currentAgent = agents.find((a) => a.id === activeAgent);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Workspace</h1>
        <div className="flex items-center gap-2">
          {agents.map((agent) => {
            const Icon = getIconComponent(agent.icon);
            const colors = getColorClasses(agent.color);
            return (
              <button
                key={agent.id}
                onClick={() => setActiveAgent(agent.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  activeAgent === agent.id
                    ? `${colors.bg} ${colors.text} border border-${agent.color === "amber" ? "accent-amber" : agent.color === "lavender" ? "accent-lavender" : agent.color === "rose" ? "accent-rose" : "accent-green"}/20`
                    : "text-text-muted hover:text-text"
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {agent.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1 max-h-[70vh] overflow-y-auto">
          <CardHeader>
            <CardTitle>{data?.workspacePath || activeAgent}</CardTitle>
          </CardHeader>
          {loading ? (
            <div className="text-text-dim text-sm animate-pulse py-8 text-center">Loading...</div>
          ) : (
            <FileTree entries={data?.tree || []} onSelect={handleFileSelect} />
          )}
        </Card>

        <Card className="lg:col-span-2 max-h-[70vh] overflow-y-auto">
          <CardHeader>
            <CardTitle>{selectedFile ? selectedFile.split("/").pop() : "Select a file"}</CardTitle>
          </CardHeader>
          {fileContent ? (
            <pre className="text-xs text-text-muted leading-relaxed whitespace-pre-wrap font-mono">{fileContent}</pre>
          ) : (
            <div className="text-center py-16">
              <FileText className="w-8 h-8 text-text-dim mx-auto mb-2" />
              <p className="text-xs text-text-dim">Click a file to view its contents</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
