# 🦞⚡️Claw Command Template

A dashboard for people running multiple AI agents on one server. Instead of SSH-ing in and checking each one, you get a single UI that talks to all of them.

Built with Next.js 16. Warm, cozy aesthetic. Not another cyberpunk terminal.

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Tailwind](https://img.shields.io/badge/Tailwind-4-38bdf8) ![PWA](https://img.shields.io/badge/PWA-Ready-green) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<!-- Add a screenshot: ![Dashboard](docs/screenshot.png) -->

## What you get

- Real-time status for all your agents in one view
- Chat interface that routes messages to any agent (or all of them at once)
- Restart controls from the browser. No more `pkill` over SSH.
- File browser across agent workspaces
- System health monitoring (CPU, memory, uptime)
- PWA support: install it on your phone's home screen

Works with [OpenClaw](https://openclaw.ai), [ZeroClaw](https://github.com/nicholasgasior/zeroclaw), [LangChain](https://www.langchain.com/), or anything that prints to stdout.

## Quick start

### Automated setup (recommended)

Fork this repo, then run the setup script. It scans your system for installed agents and generates `.env.local` with everything pre-filled:

```bash
git clone https://github.com/<your-username>/claw-command-template.git
cd claw-command-template
npm install
node scripts/setup.js
npm run dev
```

The script looks for:
- **OpenClaw**: config files, binaries, workspace, gateway health
- **ZeroClaw**: binary, config, workspace, gateway health
- **Zo API**: environment tokens and filesystem markers
- **GitHub CLI**: grabs your authenticated username for `GITHUB_ALLOWED_USERS`

Flags: `--auto` skips prompts. `--json` outputs detection results for scripting.

### Manual setup

```bash
git clone https://github.com/<your-username>/claw-command-template.git
cd claw-command-template
npm install
cp .env.example .env.local
# Edit .env.local with your agent config
npm run dev
```

## Authentication

The dashboard uses GitHub OAuth so only you (and anyone you trust) can access it. Set `GITHUB_ALLOWED_USERS` to a comma-separated list of GitHub usernames.

1. Create a GitHub OAuth App at https://github.com/settings/developers
2. Set the callback URL to `https://YOUR_DOMAIN/api/auth/callback`
3. Add the client ID and secret to `.env.local`

If you skip this step, nobody can log in. That's intentional.

## Security

**Agents stay on localhost. The dashboard is the only public entry point.**

Your AI agents (OpenClaw, ZeroClaw, etc.) should bind to `127.0.0.1` (localhost only), not `0.0.0.0`. The dashboard acts as a secure gateway:

- External users → GitHub OAuth → Dashboard → Local CLI/HTTP → Agents
- Agents are **never** directly exposed to the internet
- Health checks use `http://127.0.0.1:PORT/` (localhost only)

**⚠️ Warning: Do NOT register your agents as public services.** Using `zo service register` or reverse proxies that expose agent ports bypasses the dashboard's authentication. Only the dashboard should have a public URL.

## Configuring agents

The dashboard supports two types of agents:

- **A primary agent** that responds via HTTP API (like Zo). Set with `ZO_API_URL` and `ZO_CLIENT_IDENTITY_TOKEN`.
- **Up to 5 CLI agents** that respond via command line. Each one gets its own set of env vars.

### Option 1: Environment variables

For CLI agents, prefix each variable with `AGENT_1_`, `AGENT_2_`, etc:

```bash
AGENT_1_ID=scout
AGENT_1_NAME=Scout
AGENT_1_CLI=openclaw agent --agent main -m '{message}' --json
AGENT_1_PARSER=openclaw-json
AGENT_1_HEALTH_URL=http://127.0.0.1:19001/
AGENT_1_ICON=moon
AGENT_1_COLOR=lavender
```

Each agent can have a name, icon, color, health URL, restart commands, workspace path, and a response parser. See `.env.example` for every option.

### Option 2: JSON config

For full control, set `AGENTS_CONFIG` to a JSON array. This overrides the `AGENT_N_*` env vars:

```json
AGENTS_CONFIG='[
  {
    "id": "my-agent",
    "name": "My Agent",
    "framework": "OpenClaw",
    "workspace": "/path/to/workspace",
    "cliCommand": "myagent chat -m \"{message}\" --json",
    "cliResponseParser": "openclaw-json",
    "healthUrl": "http://127.0.0.1:19001/",
    "killCommand": "pkill -9 myagent",
    "startCommand": "nohup myagent start &",
    "channels": ["Web Chat"],
    "icon": "bot",
    "color": "green"
  }
]'
```

### Response parsers

When the dashboard sends a message to a CLI agent, it needs to know how to read the response. That's what parsers do:

| Parser | What it does |
|--------|-------------|
| `openclaw-json` | Parses `result.payloads[0].text` from JSON stdout |
| `zeroclaw-stdout` | Strips ANSI codes from plain text stdout |
| `zo-api` | Calls the Zo HTTP API at `/zo/ask` |
| `custom` | Returns raw stdout as-is (good default for most agents) |

### Adding your own framework

1. Add a parser case in `src/lib/agents.ts` inside `parseCliResponse()`
2. Set `AGENT_1_PARSER=your-parser` in env
3. Or use `custom` if your agent outputs plain text. No parser needed.

### Icons and colors

Each agent gets an icon and accent color in the UI.

**Icons:** `sparkles` · `moon` · `bot` · `terminal` · `brain` · `zap` · `cpu` · `cog`

**Colors:** `amber` · `lavender` · `rose` · `green` · `blue` · `cyan` · `orange`

## Tech stack

- **Next.js 16** with App Router and React 19
- **Tailwind CSS 4** + Framer Motion for animations
- **GitHub OAuth** with HMAC session cookies
- **Lucide React** for icons
- **PWA** with service worker and web manifest

## Deployment

**Dashboard is central. Agents are distributed.**

The dashboard runs on one central server (needs Node.js and the dashboard codebase). Agents can be anywhere:

- **Localhost** — agents on the same machine as the dashboard
- **Home server** — agents behind Tailscale, dashboard reaches them via private IPs
- **Cloud** — agents on Modal, RunPod, or any VPS with a health endpoint
- **Mixed** — some agents local, some remote, all unified in one UI

The dashboard routes messages to agents via CLI commands (for local agents) or HTTP APIs (for remote agents). Configure each agent's location independently—there's no requirement that agents run on the same machine as the dashboard.

Static hosting (GitHub Pages, Netlify, etc.) won't work because the dashboard needs to execute CLI commands and maintain server-side sessions.

### On your server (recommended)

```bash
npm run build
npm start -- -p 3200
```

Put it behind a reverse proxy (nginx, Caddy) for HTTPS + custom domain. Set `APP_URL` in `.env.local` to your public URL.

### On Zo Computer

Register **only the dashboard** as a service. Keep agents on localhost:

```bash
npm run build
# Register ONLY the dashboard, NOT your agents
zo service register --label claw-command --port 3200 --entrypoint "npm start -- -p 3200"
```

⚠️ **Never run `zo service register` for OpenClaw/ZeroClaw directly.** This creates public URLs that bypass authentication. The dashboard is your secure gateway.

Or use the Zo dashboard at [Hosting > Services](/?t=sites&s=services).

### On any VPS

Works on any Linux box with Node.js 20+. Use systemd, PM2, or supervisor to keep it running:

```bash
pm2 start npm --name claw -- start -- -p 3200
```

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3200
CMD ["npm", "start", "--", "-p", "3200"]
```

> **Important:** The dashboard executes CLI commands to talk to agents. Mount agent binaries and workspaces into the container, or run in host network mode.

## Design

Warm dark theme with soft accent colors. Rounded corners, glass morphism cards, gentle spring animations. Mobile-first down to 320px.

The vibe is Animal Crossing mission control: cozy, not cold.

## Project structure

```
src/
├── app/
│   ├── api/
│   │   ├── agent-status/      # Agent health + capabilities
│   │   ├── agent-profile/     # Agent config lookup
│   │   ├── auth/              # GitHub OAuth (login/callback/logout)
│   │   ├── chat/              # Routes messages to agents
│   │   ├── restart-agents/    # Start/stop agent processes
│   │   ├── github-activity/   # GitHub API integration
│   │   ├── system-health/     # CPU, memory, uptime
│   │   ├── tasks/             # Task queue CRUD
│   │   ├── actions/           # System commands
│   │   ├── workspace/         # File browser API
│   │   ├── calendar/          # Scheduled tasks
│   │   └── health/            # Simple health check
│   ├── agents/                # Agent profile cards
│   ├── chat/                  # Multi-agent chat UI
│   ├── ops/                   # Operations dashboard
│   ├── workspace/             # File browser
│   ├── login/                 # OAuth login page
│   └── layout.tsx             # Root layout + PWA meta
├── components/                # Shared UI components
└── lib/
    ├── agents.ts              # Agent config system (start here)
    ├── auth.ts                # Session management
    ├── constants.ts           # App constants
    ├── motion.ts              # Animation presets
    └── utils.ts               # Utilities
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT