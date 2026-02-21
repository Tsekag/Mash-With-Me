# Mashup Game

A full-stack React + Node.js application where users select genres, spin for character combinations, generate mashups, and share creations in a community gallery.

This README is written for another developer joining the project.

## Overview

Mashup Game has two major parts:

- Frontend: React + TypeScript + Vite + Tailwind
- Backend: Express + MySQL + JWT authentication

Core flow:

1. User signs up or logs in.
2. User selects 3-6 genres.
3. App spins and chooses characters from selected genres.
4. User uploads generated mashup artwork.
5. Community can view, like, and comment.

## Key Features

- JWT auth (signup, login, profile)
- Role-based admin panel (manage genres and characters)
- Refresh-safe sessions for user and admin (keeps logged-in state on reload)
- Route-aware auth restore (admin and user tabs no longer hijack each other)
- Genre selection starts fresh each session after refresh
- Character lookup per genre
- Mashup uploads with image files, title, and description
- Upload edit support (title + description) and delete support
- Description visibility controls (eye button) on cards
- Community gallery with likes and comments
- User dashboard with personal upload stats

## Tech Stack

Frontend:

- React 18
- TypeScript
- Vite
- Tailwind CSS
- Lucide React

Backend:

- Node.js
- Express
- MySQL (`mysql2/promise`)
- JWT (`jsonwebtoken`)
- Password hashing (`bcryptjs`)
- File upload (`multer`)

## Project Structure

```text
Mashup_game-main/
  README.md
  MashyT/
    src/
      components/
      contexts/
      pages/
      services/
      App.tsx
    server/
      config/
      middleware/
      routes/
      server.js
      migrate-database.js
    .env
    package.json
```

Important note: this repository is nested in your local setup. Use:

- `c:\Users\hp\Downloads\Mashup_game-main\Mashup_game-main\MashyT`

as the working folder for running commands.

## Environment Setup

Create `MashyT/.env`:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=mashup_game

JWT_SECRET=replace_with_strong_secret
JWT_EXPIRES_IN=1h
VITE_USE_COOKIE_AUTH=true

PORT=3001
NODE_ENV=development

ADMIN_EMAIL=admin@mashupgame.com
ADMIN_PASSWORD=admin123
ADMIN_USERNAME=admin
```

## Install and Run

From `MashyT/`:

```bash
npm install
```

Run backend:

```bash
npm run server
```

Run frontend:

```bash
npm run dev
```

Or run both:

```bash
npm run dev:full
```

Windows PowerShell tip:

- If `npm` is blocked by execution policy, use `npm.cmd` instead.

## Backend Architecture

Entry point:

- `MashyT/server/server.js`

Mounted routes:

- `/api/auth` -> auth endpoints
- `/api/uploads` -> upload and gallery endpoints
- `/api/feedback` -> comments/likes helpers
- `/api/admin` -> admin-only genre and character management
- `/api` -> user-facing genres and characters

Database bootstrap:

- `MashyT/server/config/database.js`
- Auto-creates core tables if missing.
- Includes a backfill check for `genres.emoji`.
- Includes a backfill check for `uploads.description`.

## API Summary

Auth:

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/profile`
- `PUT /api/auth/genres`

User-facing:

- `GET /api/genres`
- `GET /api/characters?genre_id=<id>`

Admin:

- `GET /api/admin/genres`
- `POST /api/admin/genres`
- `PUT /api/admin/genres/:id`
- `PATCH /api/admin/genres/:id/toggle`
- `DELETE /api/admin/genres/:id`
- `GET /api/admin/characters`
- `POST /api/admin/characters`
- `PUT /api/admin/characters/:id`
- `PATCH /api/admin/characters/:id/toggle`
- `DELETE /api/admin/characters/:id`

Uploads and feedback:

- `POST /api/uploads`
- `GET /api/uploads`
- `PUT /api/uploads/:id`
- `DELETE /api/uploads/:id`
- `POST /api/uploads/:uploadId/like`
- `POST /api/feedback/comment`
- `GET /api/feedback/comments/:uploadId`

Security helpers:

- `GET /api/auth/csrf-token`

## Database Notes

The `genres` table must include `emoji` for `GenreSelection` to render icons.

Required `genres` columns:

- `id`
- `name`
- `emoji` (nullable)
- `is_active`
- `created_at`
- `updated_at`

Quick migration for existing DB:

```sql
ALTER TABLE genres
ADD COLUMN IF NOT EXISTS emoji VARCHAR(32) DEFAULT NULL AFTER name;
```

## Frontend Architecture

State and flows are mostly managed through Context + hooks:

- `AuthContext`: user/session/token lifecycle
- `GameContext`: selected genres and game state
- `services/api.ts`: centralized API client wrapper

Key screens/components:

- `GenreSelection.tsx`
- `SpinningWheel.tsx`
- `Card3DDisplay.tsx`
- `CommunityGallery.tsx`
- `Dashboard.tsx`
- Admin pages for genre/character management

## Data Flow

1. User logs in and receives JWT.
2. JWT is attached to protected requests.
3. User picks genres from `GET /api/genres`.
4. Spinner fetches characters by genre from `GET /api/characters`.
5. Upload endpoint stores mashup image and metadata.
6. Gallery/dashboard read uploads, likes, and comments.

## Security and Validation

- JWT middleware protects private routes.
- Admin middleware restricts management routes.
- Login/signup rate limit on auth endpoints.
- CSRF protection for cookie-authenticated unsafe requests (`X-CSRF-Token` + `csrf_token` cookie).
- Security headers: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`.
- Genre names are sanitized and validated server-side.
- Multer limits upload type and size.
- DB relations use foreign keys and cascade deletes.
- Server startup now requires `JWT_SECRET` (no insecure fallback secret).

## Troubleshooting

After changing `.env` values:

- Restart backend and frontend servers.

`ERR_CONNECTION_REFUSED` on `:3001`:

- Backend is not running.
- Start `npm run server` from `MashyT/`.

Genres show with no emoji:

- Verify API output:
  - `GET http://localhost:3001/api/genres`
- If emoji key missing, backend process is stale or wrong folder.
- Restart backend from correct folder.
- Confirm `genres.emoji` exists and has values.

PowerShell blocks npm:

- Use `npm.cmd run server` and `npm.cmd run dev`.

## Testing and Validation Checklist

- Can signup/login successfully
- Can load genres with emoji
- Can select 3-6 genres and proceed
- Spinner returns characters for selected genres
- Upload succeeds and appears in gallery
- Like/comment works
- Admin can create/edit/toggle/delete genre and character

## What I Learned From This Project

Technical learning:

- How to structure a full-stack app with clean API boundaries
- How React Context and hooks coordinate global and local state
- Why consistent response shapes across API endpoints matter
- How backend route mounting directly affects frontend behavior
- How schema drift (missing columns like `emoji`) causes silent UI failures
- How to debug cross-layer issues by validating:
  - DB data
  - API response
  - frontend render path
- How process/runtime mismatches (stale server instance) can look like code bugs

Engineering learning:

- Keep migrations explicit and repeatable
- Prefer single source of truth for API client logic
- Add health checks and route-level verification during debugging
- Document operational details (working directory, startup commands, common errors)

## Recommended Next Improvements

1. Add automated tests for auth, genres, and admin CRUD APIs.
2. Add request validation library (`zod` or `joi`) for all route payloads.
3. Add API docs (`OpenAPI`/Swagger) for team onboarding.
4. Add seed scripts for local demo data with meaningful emoji defaults.
5. Add CI checks for lint, build, and backend smoke tests.
