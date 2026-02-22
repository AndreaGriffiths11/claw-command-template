# 🦞 Claw Command Center

Dashboard for running multiple AI agents without SSH-ing into every machine. One UI, multiple agents — local or distributed.

Built with Next.js 16. Warm aesthetic. Not another cyberpunk terminal (if neon dystopian dreams are your jam fork away!)

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Tailwind](https://img.shields.io/badge/Tailwind-4-38bdf8) ![PWA](https://img.shields.io/badge/PWA-Ready-green) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## What it does

- Real-time status for all your agents in one view
- Chat with any agent (or all at once)
- Restart agents from the browser — no more `pkill` over SSH
- File browser across agent workspaces
- System health monitoring (CPU, memory, uptime)
- PWA support — install on your phone's home screen

Works with [OpenClaw](https://openclaw.ai), [ZeroClaw](https://github.com/nicholasgasior/zeroclaw), [LangChain](https://www.langchain.com/), or anything that prints to stdout.

## Quick start

### Automated setup

Fork, clone, run:

```bash
git clone https://github.com/<your-username>/claw-command-template.git
cd claw-command-template
npm install
node scripts/setup.js
npm run dev
```

The setup script finds:
- OpenClaw configs, binaries, health endpoints
- ZeroClaw binaries, configs, health endpoints
- Zo API tokens
- GitHub CLI username (for `GITHUB_ALLOWED_USERS`)

**Run the detector once, then edit `.env.local` directly.** After the first run,
adjust `AGENT_*` CLI paths, health URLs, names, icons, and colors by hand — those
edits are permanent. You can re-run `setup.js` safely at any time: it only *adds*
keys that are missing from your file. It never overwrites values you've set.

```
Setup flags:

  (no flags)    Interactive — prompts before writing anything
  --dry-run     Preview what would be added/written without touching files
  --auto, -y    Non-interactive — append missing keys silently
  --force       Regenerate the entire .env.local from scratch (destructive)
  --json        Output raw detection results as JSON and exit
```

**Workflow:**

1. First run — generates a complete `.env.local` with all detected agents
2. Fill in `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` manually
3. Edit any `AGENT_*` entry you want to customise (name, CLI path, icon, etc.)
4. If you add a new agent later, re-run `setup.js` — only the new keys are appended

> **Before re-running:** use `--dry-run` to see exactly what would change:
> ```bash
> node scripts/setup.js --dry-run
> ```

### Manual setup

```bash
git clone https://github.com/<your-username>/claw-command-template.git
cd claw-command-template
npm install
cp .env.example .env.local
# Edit .env.local
npm run dev
```

## Authentication

GitHub OAuth. Set `GITHUB_ALLOWED_USERS` to comma-separated GitHub usernames.

1. Create OAuth app at https://github.com/settings/developers
2. Callback URL: `https://YOUR_DOMAIN/api/auth/callback`
3. Add client ID/secret to `.env.local`

Skip this and nobody can log in. That's the point.

## Architecture

**One dashboard. Agents anywhere.**

The dashboard runs on a single central server. Agents (AGENT_1, AGENT_2, AGENT_3, etc.) can run anywhere:

- **localhost** — Same machine as the dashboard
- **Home server** — Behind Tailscale, WireGuard, or ZeroTier
- **Cloud providers** — Modal, Railway, AWS, GCP, etc.
- **Edge devices** — Raspberry Pi, NUC, whatever


The dashboard proxies all requests. Agents never need public IPs — just a route from the dashboard server.

## Security

**Agents stay on localhost. The dashboard is the only public entry point.**

AI agents bind to `127.0.0.1`, not `0.0.0.0`. The dashboard proxies requests:

- External users → GitHub OAuth → Dashboard → Local CLI/HTTP → Agents
- Agents are never directly exposed

⚠️ **Don't register agents as public services.** Only the dashboard gets a public URL.

## Multi-server setup

### Single server

All agents on one machine. Simple, fast, limited by one box's resources.

### Distributed with VPN

Dashboard on one machine, agents on others. Use Tailscale so remote agents look local.

**Example: Windows server with homeclaw**

Dashboard on Linux (Zo Computer). Windows server at home runs OpenClaw. Both on Tailscale:

```
Linux Server ←──Tailscale──→ Windows Server
  Dashboard                  homeclaw agent
```

**Config:**
1. Install Tailscale on both, same tailnet
2. Windows OpenClaw binds to Tailscale IP:
   ```json
   { "gateway": { "bind": "100.x.x.x", "port": 19001 } }
   ```
3. Dashboard uses Tailscale IP in env vars:
   ```bash
   AGENT_1_HEALTH_URL=http://100.x.x.x:19001/
   ```

**Works with:** Tailscale, WireGuard, ZeroTier. Anything with stable private IPs between machines.

**Doesn't work:** Exposing agent ports publicly without a VPN. Use a tunnel.

## Configuring agents

**Primary agent** (HTTP API): Set `ZO_API_URL` and `ZO_CLIENT_IDENTITY_TOKEN`.

**CLI agents** (unlimited, prefixed `AGENT_1_`, `AGENT_2_`, etc.): Each agent gets its own set of env vars. Modify the loop in `src/lib/agents.ts` to support more than 2 if needed. (Default template ships with 2 as a minimal example, but production deployments often run 4+ agents.)

### Environment variables

```bash
AGENT_1_ID=scout
AGENT_1_NAME=Scout
AGENT_1_CLI=openclaw agent --agent main -m '{message}' --json
AGENT_1_PARSER=openclaw-json
AGENT_1_HEALTH_URL=http://127.0.0.1:19001/
AGENT_1_ICON=moon
AGENT_1_COLOR=lavender
```

### JSON config

`AGENTS_CONFIG` overrides env vars:

```json
AGENTS_CONFIG='[{
  "id": "my-agent",
  "name": "My Agent",
  "cliCommand": "myagent chat -m \"{message}\" --json",
  "healthUrl": "http://127.0.0.1:19001/"
}]'
```

### Response parsers

| Parser | Use when |
|--------|----------|
| `openclaw-json` | Agent returns `result.payloads[0].text` JSON |
| `zeroclaw-stdout` | Plain text with ANSI codes |
| `zo-api` | Zo HTTP API |
| `custom` | Raw stdout |

### Icons and colors

**Icons:** sparkles · moon · bot · terminal · brain · zap · cpu · cog

**Colors:** amber · lavender · rose · green · blue · cyan · orange

## Deployment

Needs Node.js and agent access. Won't work on static hosts (GitHub Pages, Netlify).

### On your server

```bash
npm run build
npm start -- -p 3200
```

Put behind nginx/Caddy for HTTPS. Set `APP_URL` to your public URL.

### On Zo Computer

```bash
npm run build
zo service register --label claw-command --port 3200 --entrypoint "npm start -- -p 3200"
```

⚠️ Only register the dashboard. Never register agents as services.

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

Mount agent binaries/workspaces or use host network mode.

## Tech stack

- Next.js 16, React 19
- Tailwind CSS 4, Framer Motion
- GitHub OAuth + HMAC sessions
- Lucide icons
- PWA with service worker

## Project structure

```
src/
├── app/api/         # Agent status, chat, auth, restart, health
├── app/agents/      # Agent profile cards
├── app/chat/        # Multi-agent chat UI
├── app/ops/         # Operations dashboard
├── app/workspace/   # File browser
├── components/      # Shared UI
└── lib/agents.ts    # Agent config (start here)
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
