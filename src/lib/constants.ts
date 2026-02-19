export const ZO_WORKSPACE = process.env.ZO_WORKSPACE || "/home/workspace";

export const NAV_ITEMS = [
  { label: "Home", href: "/", icon: "home" },
  { label: "Ops", href: "/ops", icon: "activity" },
  { label: "Agents", href: "/agents", icon: "bot" },
  { label: "Chat", href: "/chat", icon: "message-circle" },
  { label: "Content", href: "/content", icon: "pen-tool" },
  { label: "Comms", href: "/comms", icon: "mail" },
  { label: "Projects", href: "/projects", icon: "folder-git-2" },
  { label: "Workspace", href: "/workspace", icon: "hard-drive" },
] as const;

export const REFRESH_INTERVAL = 15_000;

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Claw Command Center";
