# Student Storage Dashboard

A lightweight full-stack starter showcasing a glassmorphic React dashboard on top of a Fastify + Prisma API. Student records are loaded from Postgres, and grade edits are persisted in real time.

## Project Layout

```
firstapp/
├─ packages/
│  ├─ web/            # Vite + React frontend
│  └─ server/         # Fastify API with Prisma
├─ pnpm-workspace.yaml
└─ turbo.json (optional if you extend with Turbo tasks)
```

## Prerequisites

- Node.js 20
- pnpm 8+
- Access to a Postgres instance (the repo assumes a Raspberry Pi on the LAN, but any Postgres host works)

```bash
corepack enable pnpm
export NODE_OPTIONS="--max-old-space-size=512"
```

## Getting Started

1. **Install dependencies**
   ```bash
   pnpm install
   ```

2. **Create an environment file**
   Copy the example file and edit the connection string so it points to a dedicated database for this project:
   ```bash
   cp packages/server/.env.example packages/server/.env
   ```

3. **Create a dedicated database**
   For each project, create its own Postgres database and role to avoid schema clashes. Example SQL:
   ```sql
   CREATE ROLE app_mystack_u WITH LOGIN PASSWORD 'strong-password';
   CREATE DATABASE app_mystack OWNER app_mystack_u;
   GRANT ALL PRIVILEGES ON DATABASE app_mystack TO app_mystack_u;
   ```
   Then update `packages/server/.env` with the resulting URL:
   ```
   DATABASE_URL="postgresql://app_mystack_u:strong-password@<host>:5432/app_mystack"
   ```

4. **Sync the schema and seed data**
   ```bash
   pnpm --filter @firstapp/server exec prisma db push
   pnpm --filter @firstapp/server exec prisma db seed
   ```

5. **Run the dev servers**
   ```bash
   pnpm --filter @firstapp/server dev
   pnpm --filter @firstapp/web dev   # or pnpm --filter packages/web dev depending on naming
   ```
   The frontend proxies API calls to the Fastify server (default ports: 5173 for web, 3000 for API).

## Bootstrapping a New Project from This Template

1. Clone or copy this repo into a new folder.
2. Run `pnpm install` to hydrate dependencies.
3. Duplicate `packages/server/.env.example` and set the connection string to a *new* database/role pair. Do **not** reuse another project’s `DATABASE_URL`—Prisma will push the schema into whatever database you point at.
4. Execute the Prisma setup commands (`db push`, `db seed`) against that new database.
5. Start the dev servers and begin customizing.

When deploying multiple apps, keeping one database (and role) per project ensures migrations and Prisma schema changes stay isolated.

## Useful Commands

```bash
pnpm dev                         # Run all dev scripts in parallel (web + server)
pnpm --filter @firstapp/server dev   # API only
db push / seed scripts -> pnpm --filter @firstapp/server exec prisma db push
                                   pnpm --filter @firstapp/server exec prisma db seed
```

## Notes

- `.env` files are ignored by git; rely on `.env.example` for sharing defaults.
- For production, consider adding migrations (`prisma migrate deploy`) and systemd/nginx as outlined in your infrastructure docs.
