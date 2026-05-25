# Zuntra

A Pinterest-inspired visual discovery app — discover, upload, save, like, and
comment on visual content. Built as a full-stack TypeScript application.

## Stack

- **Next.js 15** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Prisma 7** + **Neon Postgres**
- **better-auth** (email/password)
- **tRPC 11** + **TanStack Query** (type-safe API + data fetching)
- **UploadThing** (image upload + CDN)
- **Tailwind CSS v4** + **shadcn/ui**

## Features

- Masonry home feed with infinite scroll
- Search and category filtering
- Pin upload with image dimension capture (`/create`)
- Pin detail page with likes and comments
- Save / unsave pins
- User profiles with "Created" and "Saved" tabs + profile editing
- Email/password authentication

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment variables (see `env.example`). You need:

   - `DATABASE_URL` — Neon Postgres connection string
   - `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`
   - `UPLOADTHING_TOKEN` — from the [UploadThing dashboard](https://uploadthing.com/dashboard)

3. Apply the database schema:

   ```bash
   npm run migrate        # prisma migrate dev + generate
   ```

4. Run the dev server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Project structure

- `src/app/(main)` — public app shell (navbar) + home, pin detail, create, profile routes
- `src/app/(auth)` — login / signup
- `src/features/*/server/routers.ts` — tRPC routers (pins, saves, likes, comments, users)
- `src/features/*/components` — feature UI
- `src/components/ui` — shadcn/ui primitives
- `src/lib` — auth, db, uploadthing, constants
- `prisma/schema.prisma` — data model
# zuntra
