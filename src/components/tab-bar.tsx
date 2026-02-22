"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface TabBarProps {
  tabs: { id: string; label: string }[];
  activeTab: string;
  onTabChange: (id: string) => void;
  layoutId?: string;
}

export function TabBar({ tabs, activeTab, onTabChange, layoutId = "tab" }: TabBarProps) {
  return (
    <div className="flex gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.06]">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={cn(
            "relative px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
            activeTab === tab.id ? "text-text" : "text-text-muted hover:text-text"
          )}
        >
          {activeTab === tab.id && (
            <motion.div
              layoutId={layoutId}
              className="absolute inset-0 bg-white/[0.06] rounded-lg border border-white/[0.08]"
              transition={{ type: "spring", damping: 20, stiffness: 200 }}
            />
          )}
          <span className="relative z-10">{tab.label}</span>
        </button>
      ))}
    </div>
  );
}
