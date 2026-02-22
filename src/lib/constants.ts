export const ZO_WORKSPACE = process.env.ZO_WORKSPACE || "/home/workspace";

export const NAV_ITEMS = [
  { label: "Home", href: "/", icon: "home" },
  { label: "Ops", href: "/ops", icon: "activity" },
  { label: "Agents", href: "/agents", icon: "bot" },
  { label: "Chat", href: "/chat", icon: "message-circle" },
  { label: "Content", href: "/content", icon: "pen-tool" },
  { label: "Workspace", href: "/workspace", icon: "hard-drive" },
] as const;

export const REFRESH_INTERVAL = 15_000;

export const GITHUB_REFRESH_INTERVAL = 60_000;

export const MAX_MESSAGE_LENGTH = parseInt(process.env.MAX_MESSAGE_LENGTH || "10000", 10);

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Claw Command Center";
