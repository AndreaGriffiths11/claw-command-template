🦞⚡️# Claw Command Template

A dashboard for people running multiple AI agents on one server. Instead of SSH-ing in and checking each one, you get a single UI that talks to all of them.

Built with Next.js 16. Warm, cozy aesthetic. Not another cyberpunk terminal.

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Tailwind](https://img.shields.io/badge/Tailwind-4-38bdf8) ![PWA](https://img.shields.io/badge/PWA-Ready-green) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## What you get

- Real-time status for all your agents in one view
- Chat interface that routes messages to any agent
- Restart controls from the browser (no more `pkill` over SSH)
- Content pipeline tracker
- File browser across agent workspaces
- System health monitoring (CPU, memory, uptime)
- PWA support for your phone's home screen

Works with [OpenClaw](https://openclaw.ai), [ZeroClaw](https://github.com/nicholasgasior/zeroclaw), [LangChain](https://www.langchain.com/), or anything that prints to stdout.

## Quick start

### Automated setup (recommended)

Fork this repo, then run the setup script. It scans your system for installed agents and generates `.env.local`:

```bash
git clone https://github.com/<your-username>/claw-command-template.git
cd claw-command-template
npm install
node scripts/setup.js
npm run dev
```

The script looks for:
- **OpenClaw** config files, binaries, workspace, and gateway health
- **ZeroClaw** binary, config, workspace, and gateway health
- **Zo API** environment tokens and filesystem markers
- **GitHub CLI** for auto-populating `GITHUB_ALLOWED_USERS`

Flags: `--auto` skips prompts. `--json` outputs results for scripting.

### Manual setup

```bash
git clone https://github.com/<your-username>/claw-command-template.git
cd claw-command-template
npm install
cp .env.example .env.local
# Edit .env.local with your config
npm run dev
```

## Authentication

GitHub OAuth locks the dashboard down. Only usernames in `GITHUB_ALLOWED_USERS` can sign in.

1. Create a GitHub OAuth App at https://github.com/settings/developers
2. Set the callback URL to `https://YOUR_DOMAIN/api/auth/callback`
3. Add the client ID and secret to `.env.local`

## Configuring agents

### Option 1: Environment variables

Define a primary API agent and up to 5 CLI agents:

- **Primary agent** (API-based): `ZO_API_URL`, `ZO_CLIENT_IDENTITY_TOKEN`
- **Agent 1 through 5** (CLI-based): `AGENT_N_CLI`, `AGENT_N_WORKSPACE`, etc.

Each agent gets a name, icon, color, health URL, restart commands, and a response parser. See `.env.example` for every option.

### Option 2: JSON config

For full control, set `AGENTS_CONFIG` to a JSON array:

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

| Parser | What it does |
|--------|-------------|
| `openclaw-json` | Parses `result.payloads[0].text` from JSON stdout |
| `zeroclaw-stdout` | Strips ANSI codes from stdout |
| `zo-api` | Calls Zo's `/zo/ask` HTTP API |
| `custom` | Returns raw stdout as-is |

### Adding your own agent framework

1. Add a parser case in `src/lib/agents.ts` inside `parseCliResponse()`
2. Set `AGENT_N_PARSER=your-parser` in env
3. Or use `custom` if your agent prints plain text

### Icons and colors

Each agent gets an icon and color in the dashboard.

**Icons:** `sparkles` `moon` `bot` `terminal` `brain` `zap` `cpu` `cog`

**Colors:** `amber` `lavender` `rose` `green` `blue` `cyan` `orange`

## Tech stack

- **Framework:** Next.js 16 (App Router)
- **Styling:** Tailwind CSS 4 + Framer Motion
- **Auth:** GitHub OAuth with HMAC session cookies
- **Icons:** Lucide React
- **PWA:** Service worker + web manifest

## Design

Warm dark theme. Soft colors. Rounded, tactile UI elements. Gentle spring animations. Glass morphism cards. Mobile-first down to 320px. Think Animal Crossing mission control.

## Project structure

```
src/
├── app/
│   ├── api/
│   │   ├── agent-status/    # Health + capabilities
│   │   ├── agent-profile/   # Config lookup
│   │   ├── auth/            # GitHub OAuth
│   │   ├── chat/            # Multi-agent routing
│   │   ├── restart-agents/  # Process management
│   │   ├── github-activity/ # GitHub API
│   │   ├── system-health/   # CPU, memory, uptime
│   │   ├── tasks/           # Task queue
│   │   ├── actions/         # System commands
│   │   ├── content-pipeline/# Content stages
│   │   ├── workspace/       # File browser
│   │   ├── comms/           # Logs + messages
│   │   ├── calendar/        # Scheduled tasks
│   │   └── health/          # Health check
│   ├── agents/              # Agent profiles
│   ├── chat/                # Chat UI
│   ├── ops/                 # Operations
│   ├── content/             # Content pipeline
│   ├── comms/               # Communications
│   ├── workspace/           # File browser
│   ├── login/               # OAuth login
│   └── layout.tsx           # Root layout + PWA
├── components/              # UI components
└── lib/
    ├── agents.ts            # Agent config (the core)
    ├── auth.ts              # Sessions
    ├── constants.ts         # Constants
    ├── motion.ts            # Animation configs
    └── utils.ts             # Utilities
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
