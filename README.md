# Natural Language Data App

A full-stack application for querying business partner data using natural language. Ask questions like "How many partners are from Berlin?" or "Show me the age distribution" and get intelligent responses powered by LLMs.

![Preview](docs/preview.png)

## Features

- Natural language queries against business partner data
- OpenAI integration with function calling for intelligent data queries
- Demo mode with predefined query patterns (no API key required)
- Conversation history with SQLite persistence
- Responsive UI (desktop and mobile)
- Interactive API documentation (Swagger)

## Quick Start

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
# Install root dependencies (concurrently)
npm install

# Install client dependencies
cd client && npm install

# Install server dependencies
cd ../server && npm install
```

### Configuration

Create `server/.env`:

```env
PORT=3001
NODE_ENV=development
```

### Running

```bash
npm run dev
```

This starts both client (http://localhost:5173) and server (http://localhost:3001/api/health).

### Usage

1. Open http://localhost:5173
2. Enter an API key in the sidebar:
   - **OpenAI key** (`sk-...`) for full conversational AI
   - **"demo"** for demo mode with predefined queries
3. Ask questions about business partners

### Demo Mode

Demo mode works without an API key but only supports these query patterns:

- "How many partners are there?"
- "Which cities have the most partners?" (then "next 10" for pagination)
- "What is the gender breakdown?"
- "Show me partners from [city]"
- "Search for someone named [name]"

### OpenAI Mode

With an OpenAI API key, you can ask any natural language question:

- "Show me the age distribution"
- "Who is the oldest partner?"
- "Find partners with mobile phones in Vienna"
- "What percentage have email addresses?"

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT                                   │
│   React + TypeScript + Vite                                      │
│   ├── Zustand (state management)                                 │
│   ├── Tailwind CSS (styling)                                     │
│   └── React Markdown (message rendering)                         │
└─────────────────────────────────┬───────────────────────────────┘
                                  │ HTTP
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                         SERVER                                   │
│   Express + TypeScript                                           │
│   ├── SQLite (conversations & messages)                          │
│   ├── Zod (request validation)                                   │
│   ├── xml2js (business partner data parsing)                     │
│   └── LLM Integration (OpenAI / Demo)                            │
└─────────────────────────────────────────────────────────────────┘
```

## Project Structure

```
nl-data-app/
├── client/          # React frontend (Vite + Zustand + Tailwind)
├── server/          # Express backend (SQLite + OpenAI integration)
└── package.json     # Root scripts (runs both with concurrently)
```

## Data Flow

```
┌──────────────────────────────────────────────────────────────────┐
│                          USER INPUT                              │
│                    "How many partners are there?"                │
└──────────────────────────────┬───────────────────────────────────┘
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│                      CLIENT (React + Zustand)                    │
│  1. Update UI state (sending)                                    │
│  2. POST /api/conversations/:id/messages                         │
└──────────────────────────────┬───────────────────────────────────┘
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│                      SERVER (Express)                            │
│  1. Validate request (Zod)                                       │
│  2. Save user message (SQLite)                                   │
│  3. Parse business partners (XML)                                │
│  4. Route to LLM handler:                                        │
│     ├─ Demo mode  → Pattern matching                             │
│     └─ OpenAI     → Function calling + tool execution            │
│  5. Save assistant message (SQLite)                              │
│  6. Return { userMessage, assistantMessage }                     │
└──────────────────────────────┬───────────────────────────────────┘
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│                          RESPONSE                                │
│               "There are 20,000 business partners."              │
└──────────────────────────────────────────────────────────────────┘
```

## Database Schema

```
CREATE TABLE conversations (
  id TEXT PRIMARY KEY,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id)
);
```

## API Documentation

Interactive Swagger UI available at http://localhost:3001/api/docs when server is running.

## Scripts

```bash
# Root
npm run dev          # Start client + server
npm run test         # Run all tests (server + client)
npm run check        # Typecheck, lint, format, and test

# Server (cd server)
npm run dev          # Dev server with hot reload
npm run build        # Compile TypeScript
npm test             # Run tests

# Client (cd client)
npm run dev          # Dev server
npm run build        # Production build
npm test             # Run tests
```

## Tech Stack

**Client:** React, TypeScript, Vite, Zustand, Tailwind CSS, Vitest

**Server:** Express, TypeScript, SQLite, Zod, OpenAI SDK, Vitest
