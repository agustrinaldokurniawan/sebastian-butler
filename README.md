# Sebastian Butler

An AI butler with dynamic MCP server management, multi-model support (DeepSeek, OpenAI, Ollama, etc.), a web chat UI with session management, Telegram bot integration, and PostgreSQL persistence via Prisma ORM.

## Features

- **Dynamic MCP Servers** — Add, remove, toggle MCP servers on the fly from the dashboard. Supports stdio (child process) and SSE (HTTP) transports.
- **Multi-Model LLM** — Switch between DeepSeek, OpenAI, Ollama, or any OpenAI-compatible API without restarting. Configure and switch models from the dashboard or directly from the chat UI.
- **Web Chat UI** — Clean, responsive chat interface with session history sidebar, markdown rendering, and model selector. Each session gets a unique URL (`/chat/:sessionId`).
- **Dashboard** — Full management UI for MCP servers and LLM models (password-protected).
- **CLI Chat** — Interactive terminal chat for quick testing.
- **Telegram Bot** — Chat with Sebastian via Telegram (optional).
- **PostgreSQL + Prisma ORM** — Persistent storage for MCP configs, model configs, chat sessions, and messages.
- **Docker Support** — Ready-to-deploy with Docker Compose and Neon/Vercel compatibility.

## Quick Start

### Prerequisites

- Node.js 20+
- Docker Desktop (for PostgreSQL via Docker) — or a local PostgreSQL instance
- A DeepSeek API key (or any OpenAI-compatible LLM)

### Setup

```bash
# 1. Navigate to project
cd /d/projects/sebastian-butler

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env: set DEEPSEEK_API_KEY, change DASHBOARD_PASSWORD, SESSION_SECRET

# 4. Start PostgreSQL (Docker)
docker run -d --name sebastian-pg \
  -e POSTGRES_USER=sebastian \
  -e POSTGRES_PASSWORD=sebastian \
  -e POSTGRES_DB=butler \
  -p 5432:5432 postgres:16-alpine

# 5. Run the app
npm run dev
# Chat UI:    http://localhost:3000
# Dashboard:  http://localhost:3000/dashboard
```

> **Note**: If you have a local PostgreSQL installation running on port 5432, use a different Docker port (e.g., `-p 5434:5432`) and update `DATABASE_URL` in `.env` accordingly.

### First-Time Setup

1. Open the dashboard at `/dashboard` and log in with the password from your `.env`
2. Add at least one LLM model (e.g., "DeepSeek Chat" if not auto-seeded)
3. Add MCP servers for tool access (optional)
4. Start chatting at `/chat`

## CLI Commands

While chatting in CLI mode:

| Command  | Description                  |
|----------|------------------------------|
| `/exit`  | Exit the CLI                 |
| `/new`   | Start a new chat session     |

## Dashboard

The dashboard provides two management tabs, accessible at `/dashboard`:

### MCP Servers Tab
- **Add** — Configure a new MCP server (command + args for stdio, URL for SSE)
- **Edit** — Update existing server settings
- **Delete** — Remove a server
- **Toggle** — Enable/disable without deleting

### Models Tab
- **Add** — Register a new LLM model (name, base URL, API key, model name)
- **Activate** — Click to instantly switch Sebastian to that model
- **Edit / Delete** — Manage model configurations

## Chat UI

- **Session sidebar** — View and switch between past conversations
- **New chat** — Starts a fresh conversation (no DB writes until you type)
- **Model selector** — Switch the active LLM model directly from the chat header
- **Session URLs** — Each chat session is bookmarkable at `/chat/:sessionId`
- **Markdown rendering** — Responses are rendered with syntax-highlighted code blocks

## MCP Server Configuration

MCP servers can be added via the dashboard. The configuration is stored in PostgreSQL.

Example MCP servers you can configure:

| Name | Transport | Command/URL |
|------|-----------|-------------|
| Filesystem | stdio | `npx -y @modelcontextprotocol/server-filesystem /path` |
| Web Scraper | sse | `http://localhost:3001/sse` |

## Database

The project uses PostgreSQL with Prisma ORM 7. The schema includes:

- `McpServer` — MCP server configurations
- `LlmModel` — LLM model configurations
- `ChatSession` — Chat sessions with auto-generated titles
- `ChatMessage` — Individual messages within sessions

### Maintenance

Old sessions and messages are automatically trimmed on startup:
- Max 100 sessions kept (oldest deleted with cascade)
- Max 200 messages per session (oldest pruned)

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start full app (CLI + Web + Telegram) |
| `npm run dev:cli` | Start CLI only |
| `npm run prisma:studio` | Open Prisma Studio (DB browser) |
| `npm run prisma:migrate` | Run Prisma migrations |
| `npm run build` | Compile TypeScript |
| `npm run start` | Run compiled JavaScript |

## Docker

```bash
# Start all services
docker compose up -d

# View logs
docker compose logs -f
```

The Docker setup includes:
- `postgres` — PostgreSQL 16 Alpine
- `butler` — The application with multi-stage build

Environment variables are loaded from `.env` (create it first).

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DEEPSEEK_API_KEY` | Yes | — | DeepSeek API key (or your LLM provider key) |
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `DIRECT_URL` | Yes | — | Direct PostgreSQL connection (for migrations) |
| `SESSION_SECRET` | Yes | — | Express session secret |
| `DASHBOARD_PASSWORD` | Yes | — | Dashboard login password |
| `PORT` | No | `3000` | Web server port |
| `TELEGRAM_BOT_TOKEN` | No | — | Telegram bot token |

## Project Structure

```
├── src/
│   ├── index.ts              # Entry point
│   ├── config/               # .env loader
│   ├── core/                 # Butler loop, router, session, tool executor
│   ├── llm/                  # LLM client, tool builder, system prompt
│   ├── lib/                  # Prisma client singleton
│   ├── mcp/                  # MCP manager, client, config store, hot-reload
│   ├── models/               # Model manager, config store
│   └── interfaces/
│       ├── cli.ts            # Terminal interface
│       ├── web/              # Express server, auth, API routes, WebSocket chat
│       │   └── public/       # Built Svelte frontend
│       └── telegram/         # Telegram bot
├── frontend/                 # Svelte + Vite frontend
│   └── src/lib/
│       ├── Chat.svelte       # Chat UI component
│       ├── Dashboard.svelte  # Management dashboard
│       ├── Login.svelte      # Login page
│       ├── chat.js           # WebSocket + state management
│       └── api.js            # REST API client
├── prisma/
│   ├── schema.prisma         # Database schema
│   ├── seed.ts               # Seed script
│   └── config.ts             # Prisma CLI config
├── Dockerfile
└── docker-compose.yml
```

## Architecture

```
Interface (CLI / Web / Telegram)
    │
    ▼
MessageRouter ──► Butler (LLM loop)
                      │
                      ├── LLM Client (DeepSeek, OpenAI, etc.)
                      ├── MCP Manager (tool execution)
                      └── Session/Persistence (Prisma + PostgreSQL)
```

The butler follows a simple loop:

1. **Receive** message from any interface
2. **Think** — Send message + available MCP tools to the LLM
3. **Act** — If the LLM requests tool calls, execute them via MCP servers
4. **Respond** — Send the final response back to the interface

## Vercel Deployment

For Vercel deployment:

1. Use Neon Postgres as your database
2. Set environment variables in Vercel dashboard
3. The Prisma schema supports `@prisma/adapter-neon` out of the box
