# App Flow

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│  Browser (React + Zustand)                              │
│  - Stores API key in localStorage                       │
│  - Sends key with each message request                  │
└──────────────────────┬──────────────────────────────────┘
                       │ POST /api/conversations/:id/messages
                       │ { message, apiKey }
                       ▼
┌─────────────────────────────────────────────────────────┐
│  Server (Express)                                       │
│  - Parses 20k partners from XML (cached)                │
│  - Calls OpenAI with function tools                     │
│  - LLM calls search_partners / get_statistics           │
│  - Returns natural language response                    │
└─────────────────────────────────────────────────────────┘
```

## Request Flow

```
User types question
        │
        ▼
┌───────────────┐
│ ChatInput.tsx │
└───────┬───────┘
        │ sendMessage(text)
        ▼
┌───────────────┐
│ chatStore.ts  │  Zustand store
└───────┬───────┘
        │ POST request with { message, apiKey }
        ▼
┌───────────────┐
│   api.ts      │  fetch wrapper
└───────┬───────┘
        │
        ▼
┌───────────────┐
│ server/index  │  Express endpoint
└───────┬───────┘
        │
        ▼
┌───────────────┐
│  xmlParser    │  Parse & cache 20k partners
└───────┬───────┘
        │
        ▼
┌───────────────┐
│    llm.ts     │  OpenAI function calling
└───────┬───────┘
        │
        ▼
   OpenAI API
   (gpt-4o-mini)
        │
        │ LLM decides which tool to call:
        │ - search_partners
        │ - get_statistics
        │ - get_partner_details
        │
        ▼
┌───────────────┐
│  Tool Result  │  Execute query on data
└───────┬───────┘
        │
        ▼
   LLM formats
   natural language
   response
        │
        ▼
   Response sent
   back to client
```

## Data Flow

### BYOK (Bring Your Own Key)

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│   Browser   │      │   Server    │      │   OpenAI    │
│             │      │             │      │             │
│ localStorage│─────▶│  per-request│─────▶│   API call  │
│ stores key  │      │  (not saved)│      │             │
└─────────────┘      └─────────────┘      └─────────────┘

Key is NEVER persisted on server - only in browser localStorage
```

### Chat Persistence

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│   Browser   │      │   Server    │      │   SQLite    │
│             │      │             │      │             │
│  Messages   │◀────▶│  /api/...   │◀────▶│  chat.db    │
│  in state   │      │             │      │             │
└─────────────┘      └─────────────┘      └─────────────┘

Conversations and messages persisted in SQLite (server/data/chat.db)
```

## LLM Function Tools

The LLM has access to 3 tools for querying the business partner data:

### 1. search_partners

Search and filter partners by criteria:

- firstName, lastName (partial match)
- city, postalCode
- gender (Male/Female)
- minAge, maxAge
- hasEmail, hasMobile
- limit (max 100)

### 2. get_statistics

Get aggregate data:

- total_count
- gender_distribution
- age_distribution
- city_distribution
- email_coverage
- mobile_coverage
- birth_year_range

### 3. get_partner_details

Get full details for a specific partner by DMS ID.

## File Structure

```
nl-data-app/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # UI components
│   │   ├── store/          # Zustand store
│   │   ├── api.ts          # API client
│   │   └── types.ts        # TypeScript types
│   └── public/
│       └── favicon.svg
│
├── server/                 # Express backend
│   └── src/
│       ├── index.ts        # API routes
│       ├── db.ts           # SQLite persistence
│       ├── llm.ts          # OpenAI integration
│       └── xmlParser.ts    # XML data parser
│
├── data/                   # Dataset
│   └── mock-businesspartners.xml (20k records)
│
└── docs/
    └── APP_FLOW.md         # This file
```
