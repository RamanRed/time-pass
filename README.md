# SarvaVaidya Monorepo

Healthcare workflow platform with:
- **Web app** (React + Vite)
- **API server** (Express + MongoDB/Mongoose)
- **Shared JavaScript constants** package

## Repository Structure

- `apps/web` - Frontend (doctor / nurse / patient portals)
- `apps/server` - Backend API and business logic
- `packages/shared-types` - Shared JavaScript constants

## Prerequisites

- Node.js 20+
- pnpm 10+
- MongoDB 7+ running locally, or Docker for the included Mongo service
- Python 3.10+ (only needed for optional local speech-to-text fallback)

## Setup

1. Go to the workspace root.
2. Install dependencies:
   - `pnpm install`
3. Configure environment files:
   - Copy `apps/server/.env.example` to `apps/server/.env`
   - Copy `apps/web/.env.example` (if needed) to `apps/web/.env`
4. Start MongoDB locally:
   - `docker compose up -d mongodb`
   - or run your own MongoDB on `mongodb://127.0.0.1:27017/sarvavaidya`

## Run in Development

From project root:

- Start **web + server** together:
  - `pnpm dev`
- Start only server:
  - `pnpm run dev:server`
- Start only web:
  - `pnpm run dev:web`

Default URLs:
- Web: `http://localhost:5173`
- API: `http://localhost:3001`
- Swagger docs: `http://localhost:3001/docs`

## Database

The backend uses `MONGODB_URI`, defaulting to `mongodb://127.0.0.1:27017/sarvavaidya`.

From `apps/server`:

- Seed MongoDB:
  - `pnpm db:seed`

## Build

From project root:

- Build web and server check:
  - `pnpm build`

## Notes

- The frontend proxies `/api` calls to `http://localhost:3001`.
- If you see `/api/*` errors from the web app, ensure the server and MongoDB are running.
- Some AI features depend on optional external/local services (Gemini, Ollama, Pinecone), configured via `apps/server/.env`.
