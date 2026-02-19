"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Home, Activity, Bot, MessageCircle, PenTool, Mail,
  FolderGit2, HardDrive, Moon, Sparkles,
} from "lucide-react";

const icons: Record<string, React.ComponentType<{ className?: string }>> = {
  home: Home, activity: Activity, bot: Bot,
  "message-circle": MessageCircle, "pen-tool": PenTool,
  mail: Mail, "folder-git-2": FolderGit2, "hard-drive": HardDrive,
};

const NAV_ITEMS = [
  { label: "Home", href: "/", icon: "home" },
  { label: "Ops", href: "/ops", icon: "activity" },
  { label: "Agents", href: "/agents", icon: "bot" },
  { label: "Chat", href: "/chat", icon: "message-circle" },
  { label: "Content", href: "/content", icon: "pen-tool" },
  { label: "Comms", href: "/comms", icon: "mail" },
  { label: "Workspace", href: "/workspace", icon: "hard-drive" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#141425]/80 backdrop-blur-xl">
      <div className="mx-auto flex items-center px-3 h-12">
        <Link href="/" className="flex items-center gap-1.5 mr-4 shrink-0">
          <Sparkles className="w-4 h-4 text-accent-amber" />
          <span className="hidden md:inline text-xs font-semibold text-text tracking-wide">
            Claw Command
          </span>
          <span className="hidden md:inline text-[10px] text-text-dim ml-1">
            <Moon className="w-3 h-3 inline -mt-0.5" />
          </span>
        </Link>

        <div className="flex flex-1 items-center gap-0.5 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = icons[item.icon];
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1 px-2 py-1.5 rounded-lg text-[clamp(0.45rem,0.75vw,0.6875rem)] font-medium transition-colors whitespace-nowrap",
                  isActive
                    ? "text-accent-green bg-accent-green/[0.08]"
                    : "text-text-muted hover:text-text hover:bg-white/[0.04]"
                )}
              >
                {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-2 ml-2 shrink-0">
          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-accent-green/[0.08] border border-accent-green/20">
            <div className="w-1.5 h-1.5 rounded-full bg-accent-green animate-pulse" />
            <span className="text-[9px] font-medium text-accent-green tracking-wider">LIVE</span>
          </div>
        </div>
      </div>
    </nav>
  );
}
