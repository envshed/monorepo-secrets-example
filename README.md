# monorepo-secrets-example

A reference pnpm + Turborepo monorepo that shows the env vars pattern working
end-to-end. Companion to the [Monorepo env vars pillar guide](https://envshed.com/guides/monorepo-secrets).

- `apps/api` — Fastify, reads `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`
- `apps/web` — Next.js 15, reads `NEXT_PUBLIC_API_URL`
- `packages/auth` — shared package, reads `JWT_SECRET`

Each workspace has its own scope. The web bundle never sees `DATABASE_URL`.
The api never pulls the web's public URL into its cache. Turborepo knows which
env vars each task reads, so cache keys invalidate when they change.

> **Read the full guide:** [envshed.com/guides/monorepo-secrets](https://envshed.com/guides/monorepo-secrets)

## Prerequisites

- **Node.js 20+** (`node --version`)
- **pnpm 9+** (`pnpm --version`) — [install pnpm](https://pnpm.io/installation)

## Quick start

```bash
git clone https://github.com/envshed/monorepo-secrets-example.git
cd monorepo-secrets-example
pnpm install
pnpm bootstrap      # seeds dummy env values from *.example files
pnpm dev            # runs web (:3000) and api (:4000)
```

Open <http://localhost:3000>. The page calls the api's `/health` endpoint and
shows that each package reads only its own vars.

`pnpm bootstrap` is the offline path so you can see the pattern without a
sign-up.
When you're ready to use envshed for real, see **Using envshed** below.

## What each file is doing

```text
monorepo-secrets-example/
├── .envshed.json             # maps each workspace to its own envshed project
├── pnpm-workspace.yaml       # pnpm workspaces declaration
├── turbo.json                # task runner + env cache keys
├── apps/
│   ├── api/
│   │   ├── .env.example      # DATABASE_URL, REDIS_URL, JWT_SECRET
│   │   └── src/index.ts      # loads .env via node --env-file
│   └── web/
│       ├── .env.local.example # NEXT_PUBLIC_API_URL
│       └── app/page.tsx      # Next.js auto-loads .env.local
└── packages/
    └── auth/
        ├── .env.example       # JWT_SECRET (for isolated lib dev)
        └── src/index.ts       # reads process.env.JWT_SECRET
```

### `.envshed.json` — one source of truth

```json
{
  "org": "acme",
  "project": "platform",
  "defaultEnv": "development",
  "workspaces": {
    "apps/api":      { "project": "platform-api" },
    "apps/web":      { "project": "platform-web" },
    "packages/auth": { "project": "platform-auth", "file": ".env.local" }
  }
}
```

`envshed pull` at the repo root walks this map and pulls each workspace's
project into its own folder. `apps/api` gets a `.env`, `apps/web` gets a
`.env.local` (Next.js convention), `packages/auth` gets a `.env.local`
(because of the `file` override).

This is the **real** CLI schema from
[`apps/cli/src/config.ts`](https://github.com/envshed/envshed/blob/main/apps/cli/src/config.ts)
in the envshed monorepo: `package → { project, defaultEnv?, file?, org? }`.

### `turbo.json` — the part most teams get wrong

```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalPassThroughEnv": ["NODE_ENV", "PORT", "HOST"],
  "globalDependencies": [".env", "**/.env"],
  "tasks": {
    "dev":       { "cache": false, "persistent": true },
    "build":     { "dependsOn": ["^build"], "outputs": ["dist/**", ".next/**", "!.next/cache/**"] },
    "lint":      {},
    "typecheck": { "dependsOn": ["^build"] },
    "clean":     { "cache": false }
  }
}
```

Two things worth calling out:

1. `globalDependencies: [".env", "**/.env"]` makes Turborepo hash the env
   files themselves as part of every task's cache key. If a key changes,
   the cache breaks — no more stale builds from cached tasks that read
   an outdated value.
2. `globalPassThroughEnv` lists env vars that _don't_ affect output (`PORT`,
   `HOST`, `NODE_ENV`) but need to reach the child process. These do **not**
   go in `env` or `globalEnv` — if they did, every port change would bust
   the cache for no reason. That distinction trips up a lot of teams.

For task-specific vars that _do_ affect output (e.g. a build-time
`NEXT_PUBLIC_*`), put them on the task with `"env": ["NEXT_PUBLIC_FOO"]`.
We keep it simple here because Next.js already tracks `NEXT_PUBLIC_*` in its
own build output hash.

## Using envshed (instead of `pnpm setup`)

Once you want real values backed by a team-shared source of truth:

```bash
npx envshed login      # device-code flow; opens your browser
npx envshed pull       # pulls each workspace into its own file
pnpm dev
```

That's it. `envshed pull` reads `.envshed.json`, walks every workspace entry,
and writes `apps/api/.env`, `apps/web/.env.local`, and
`packages/auth/.env.local` from their respective envshed projects.

For a deeper walkthrough (why `.env`-per-package breaks, how the same idea
maps onto Nx, how Turborepo cache interacts with env changes), read the
pillar: <https://envshed.com/guides/monorepo-secrets>.

## Verifying per-package scope

After `pnpm dev`, hit the api directly:

```bash
curl -s http://localhost:4000/health | jq
# {
#   "ok": true,
#   "scope": "apps/api",
#   "reads": {
#     "DATABASE_URL": "post…demo",
#     "REDIS_URL":    "redi…6379",
#     "JWT_SECRET":   "loca…e-me"
#   }
# }
```

The `apps/web` bundle served at :3000 has no reference to those values — try
`curl -s http://localhost:3000 | grep DATABASE_URL`. Nothing. That's the scope
boundary working.

## License

MIT. See [LICENSE](./LICENSE).
