# MSG - Internal Messaging Platform

Ung dung nhan tin noi bo voi kha nang dong bo tin nhan giua cac thiet bi.

## Tech Stack

- **Backend**: NestJS + TypeScript + Socket.IO
- **Frontend**: React + TypeScript + Vite
- **Database**: PostgreSQL (messages, users) + Redis (cache, pub/sub, online status)
- **Auth**: Google OAuth2 + JWT (access/refresh tokens)

## Features

- Chat 1-1 (direct messaging)
- Chat nhom (group messaging)
- Dong bo tin nhan real-time qua WebSocket (Socket.IO)
- Dong bo da thiet bi (sequence-based sync)
- Gui file / hinh anh
- Trang thai da doc (read receipts)
- Trang thai online/offline
- Typing indicator
- Tim kiem tin nhan (PostgreSQL full-text search)
- Optimistic UI updates

## Project Structure

```
msg/
├── packages/shared/    # Shared TypeScript types, DTOs, constants
├── server/             # NestJS Backend
│   └── src/
│       ├── auth/       # Google OAuth2 + JWT
│       ├── users/      # User management + online status
│       ├── conversations/  # Direct + Group conversations
│       ├── messages/   # Messages + search
│       ├── gateway/    # WebSocket gateway (Socket.IO)
│       ├── sync/       # Message sync engine
│       ├── files/      # File upload/download
│       └── redis/      # Redis service
└── web/                # React Frontend
    └── src/
        ├── components/ # UI components
        ├── hooks/      # useSocket (WebSocket + sync)
        ├── services/   # API client
        ├── store/      # Zustand state management
        └── pages/      # Login, Chat
```

## Quick Start

### Prerequisites

- Node.js >= 18
- Docker + Docker Compose
- Google OAuth2 credentials (for authentication)

### 1. Start databases

```bash
npm run db:up
```

This starts PostgreSQL and Redis via Docker Compose.

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and fill in your Google OAuth2 credentials:
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`

### 3. Install dependencies

```bash
npm install
```

### 4. Build shared package

```bash
cd packages/shared && tsc
```

### 5. Start development servers

```bash
# Start both server + web concurrently
npm run dev

# Or start separately:
npm run dev:server   # Backend on http://localhost:3000
npm run dev:web      # Frontend on http://localhost:5173
```

### 6. Open the app

Navigate to http://localhost:5173

## Architecture: Message Sync

The app uses a **sequence-based sync** strategy:

1. Each conversation has a monotonically increasing `lastSeqId`
2. Each message gets a unique `seqId` within its conversation
3. Clients track `lastSeqId` per conversation
4. On reconnect, clients send `lastSeqId` to get missed messages
5. Real-time delivery via WebSocket (Socket.IO rooms)
6. REST API fallback via `/api/sync/:conversationId?afterSeqId=N`

This ensures reliable message delivery even when devices go offline.

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/auth/google | Initiate Google OAuth2 login |
| POST | /api/auth/refresh | Refresh JWT tokens |
| GET | /api/users/me | Get current user |
| GET | /api/users/search?q= | Search users |
| GET | /api/conversations | List conversations |
| POST | /api/conversations/direct | Create direct chat |
| POST | /api/conversations/group | Create group chat |
| GET | /api/messages/conversation/:id | Get messages (paginated) |
| GET | /api/messages/search?q= | Search messages |
| POST | /api/files/upload | Upload file |
| GET | /api/files/:id | Download file |
| GET | /api/sync/:id?afterSeqId= | Sync messages |
| POST | /api/sync/bulk | Bulk sync multiple conversations |

## WebSocket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| message:send | Client -> Server | Send a message |
| message:new | Server -> Client | New message broadcast |
| message:sent | Server -> Client | Message send acknowledgment |
| message:read | Bidirectional | Read receipt |
| typing:start | Bidirectional | Typing indicator start |
| typing:stop | Bidirectional | Typing indicator stop |
| user:online | Server -> Client | User came online |
| user:offline | Server -> Client | User went offline |
| sync:request | Client -> Server | Request sync |
| sync:response | Server -> Client | Sync response with messages |
