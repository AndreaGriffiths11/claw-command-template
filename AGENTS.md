# Claw Command Template

A multi-agent dashboard built with Next.js 16, TypeScript 5, and Tailwind CSS 4. It monitors, chats with, and manages AI agents from a single web UI. Agents connect via CLI commands or HTTP APIs.

You are helping the user set up and customize this project. Follow the instructions below.

## Setup

```bash
npm install
node scripts/setup.js --auto
npm run build && npm start
```

The setup script auto-detects installed agents (OpenClaw, ZeroClaw, Zo API) and generates `.env.local`. Use `--json` for machine-readable output. If no agents are detected, it creates `.env.local` with auth placeholders to fill in manually.

Manual alternative: `cp .env.example .env.local` and edit directly.

## Build and Validate

```bash
npm run build    # production build — this is the primary validation step
npm run dev      # dev server with hot reload
npm run lint     # ESLint
```

There is no test suite. A clean `npm run build` with zero TypeScript errors confirms correctness.

## Authentication (required)

GitHub OAuth with username allowlist. Four env vars must be set before the app will work:

- `SESSION_SECRET` — random hex string, generate with `openssl rand -hex 32`
- `GITHUB_CLIENT_ID` — from a GitHub OAuth App
- `GITHUB_CLIENT_SECRET` — from the same app
- `GITHUB_ALLOWED_USERS` — comma-separated GitHub usernames

OAuth callback URL: `https://YOUR_DOMAIN/api/auth/callback`

Auth is enforced by middleware (`src/middleware.ts`). Every route except `/login`, `/api/auth/*`, and `/api/health` requires a valid session cookie.

## Configuring Agents

Up to 5 CLI agents plus one primary API agent. Each CLI agent needs an `AGENT_N_` prefixed set of env vars (N = 1 through 5).

Required per agent:

| Variable | Purpose |
|----------|---------|
| `AGENT_N_CLI` | Shell command to invoke the agent. `{message}` is replaced with user input |
| `AGENT_N_PARSER` | How to read stdout: `openclaw-json`, `zeroclaw-stdout`, `custom` |

Optional per agent: `AGENT_N_ID`, `AGENT_N_NAME`, `AGENT_N_HEALTH_URL`, `AGENT_N_WORKSPACE`, `AGENT_N_KILL_CMD`, `AGENT_N_START_CMD`, `AGENT_N_ICON`, `AGENT_N_COLOR`, `AGENT_N_FRAMEWORK`, `AGENT_N_PERSONALITY_FILES`, `AGENT_N_MEMORY_DIR`, `AGENT_N_SKILLS_DIR`, `AGENT_N_SCRIPTS_DIR`.

For full control, set `AGENTS_CONFIG` to a JSON array matching the `AgentConfig` interface in `src/lib/agents.ts`. This overrides all `AGENT_N_*` vars.

See `.env.example` for every available variable with descriptions.

### Parsers

| Parser | Stdout format | Behavior |
|--------|---------------|----------|
| `openclaw-json` | JSON object | Extracts `result.payloads[0].text` |
| `zeroclaw-stdout` | Text with ANSI codes | Strips escape sequences and log lines |
| `zo-api` | N/A (HTTP) | POSTs to the Zo API endpoint |
| `custom` | Plain text | Returns stdout as-is. Safe default for any agent |

Add new parsers in `src/lib/agents.ts` → `parseCliResponse()`.

## Architecture

The core file is `src/lib/agents.ts`. It handles agent config parsing, CLI execution, response parsing, and health checks.

```
src/
  app/
    api/
      chat/route.ts            # sends user messages to agents via CLI or API
      agent-status/route.ts    # health-checks all configured agents
      agent-profile/route.ts   # reads agent metadata, personality files, skills
      restart-agents/route.ts  # kills and restarts agent processes
      auth/                    # GitHub OAuth (login, callback, logout)
      system-health/route.ts   # CPU, memory, uptime from /proc
      workspace/route.ts       # file browser for agent workspaces
      tasks/route.ts           # task queue CRUD
    chat/page.tsx              # multi-agent chat with voice input
    agents/page.tsx            # agent profile cards and comparison
    ops/page.tsx               # operations dashboard
    login/page.tsx             # OAuth login page
  middleware.ts                # auth gate — redirects unauthenticated requests
  lib/
    agents.ts                  # CORE: config, CLI exec, parsing, health
    auth.ts                    # HMAC session signing and verification
    motion.ts                  # Framer Motion spring presets
    constants.ts               # app-wide constants
    utils.ts                   # shared utilities
```

## Code Conventions

- Next.js App Router. API routes use `route.ts`. Pages use `page.tsx`. No `pages/` directory.
- Server components by default. Only add `"use client"` when the component needs browser APIs or interactivity.
- Tailwind CSS utility classes. Dark theme with warm accent colors. Rounded corners (16-20px). Glass morphism with backdrop blur.
- Framer Motion for animations. Add `as const` to `type: "spring"` in transition objects for TypeScript compatibility.
- The aesthetic is warm and cozy (Animal Crossing), not cyberpunk. Avoid neon, sharp edges, or cold palettes.
- Icons: `sparkles`, `moon`, `bot`, `terminal`, `brain`, `zap`, `cpu`, `cog` (Lucide React).
- Colors: `amber`, `lavender`, `rose`, `green`, `blue`, `cyan`, `orange`.

## Security Rules

- All agent gateways must bind to `127.0.0.1`. Never expose agent ports to the public internet.
- The dashboard is the only public entry point. Agents sit behind it.
- Do not register agents as public services (e.g. via reverse proxy or `zo service register`). Only register the dashboard itself.
- Never commit `.env.local`. It contains OAuth secrets.
- `GITHUB_ALLOWED_USERS` is the access gate. Do not remove or bypass it.
- User messages are interpolated into CLI commands via `{message}`. The `askAgent()` function escapes single quotes, but treat all user input as untrusted.
- Do not create API routes that skip auth. Middleware enforces this, but API routes should also call `isAuthenticated()` from `src/lib/auth.ts` as defense in depth.

## Deployment

This dashboard must run on the same machine as the agents it manages (it executes local CLI commands). Static hosting will not work.

```bash
npm run build && npm start -- -p 3200
```

Put behind a reverse proxy (nginx, Caddy) for HTTPS. Set `APP_URL` in `.env.local` to the public URL.
