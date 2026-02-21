/**
 * Centralized configuration — loads and validates env vars at startup
 */

export interface AppConfig {
  dataDir: string;
  sessionSecret: string;
  chatSystemPrompt: string;
  githubClientId: string;
  githubClientSecret: string;
  githubAllowedUsers: string[];
  githubUsername: string;
  appUrl: string | null;
  zoWorkspace: string;
  zoApiUrl: string | null;
  zoClientIdentityToken: string | null;
  contentDirs: Array<{ path: string; type: string }>;
}

function loadConfig(): AppConfig {
  const errors: string[] = [];

  // Required at runtime
  const sessionSecret = process.env.SESSION_SECRET || "";
  if (!sessionSecret) {
    errors.push("SESSION_SECRET is required but not set");
  }

  const githubClientId = process.env.GITHUB_CLIENT_ID || "";
  if (!githubClientId) {
    errors.push("GITHUB_CLIENT_ID is required but not set");
  }

  const githubClientSecret = process.env.GITHUB_CLIENT_SECRET || "";
  if (!githubClientSecret) {
    errors.push("GITHUB_CLIENT_SECRET is required but not set");
  }

  const githubAllowedUsersRaw = process.env.GITHUB_ALLOWED_USERS || "";
  const githubAllowedUsers = githubAllowedUsersRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (githubAllowedUsers.length === 0) {
    errors.push("GITHUB_ALLOWED_USERS is required but empty or not set");
  }

  if (errors.length > 0) {
    console.error("Configuration errors:");
    errors.forEach((e) => console.error(`  - ${e}`));
    throw new Error("Invalid configuration. See errors above.");
  }

  // Optional or with defaults
  const dataDir = process.env.DATA_DIR || "data";
  const chatSystemPrompt =
    process.env.CHAT_SYSTEM_PROMPT ||
    "This message is coming from the user through the command center chat. Respond concisely and helpfully. Keep responses short and conversational.";
  const githubUsername = process.env.GITHUB_USERNAME || "";
  const appUrl = process.env.APP_URL || null;
  const zoWorkspace = process.env.ZO_WORKSPACE || "/home/workspace";
  const zoApiUrl = process.env.ZO_API_URL || null;
  const zoClientIdentityToken = process.env.ZO_CLIENT_IDENTITY_TOKEN || null;

  let contentDirs: Array<{ path: string; type: string }> = [];
  if (process.env.CONTENT_DIRS) {
    try {
      contentDirs = JSON.parse(process.env.CONTENT_DIRS);
    } catch (err) {
      console.warn("Failed to parse CONTENT_DIRS:", err);
    }
  }

  return {
    dataDir,
    sessionSecret,
    chatSystemPrompt,
    githubClientId,
    githubClientSecret,
    githubAllowedUsers,
    githubUsername,
    appUrl,
    zoWorkspace,
    zoApiUrl,
    zoClientIdentityToken,
    contentDirs,
  };
}

let _config: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (!_config) {
    _config = loadConfig();
  }
  return _config;
}
