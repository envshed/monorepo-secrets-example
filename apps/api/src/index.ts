import Fastify from "fastify";
import { loadAuthConfig, signToken } from "@acme/auth";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `[api] Missing required env var ${name}. Set it in apps/api/.env, or run 'envshed pull' at the repo root.`,
    );
  }
  return value;
}

function mask(value: string): string {
  if (value.length <= 8) return "***";
  return `${value.slice(0, 4)}…${value.slice(-4)}`;
}

const DATABASE_URL = requireEnv("DATABASE_URL");
const REDIS_URL = requireEnv("REDIS_URL");
const auth = loadAuthConfig();

const app = Fastify({ logger: false });

app.get("/health", async () => ({
  ok: true,
  scope: "apps/api",
  reads: {
    DATABASE_URL: mask(DATABASE_URL),
    REDIS_URL: mask(REDIS_URL),
    JWT_SECRET: mask(auth.jwtSecret),
  },
}));

app.get("/token", async () => ({
  token: signToken({ sub: "demo-user", iat: Math.floor(Date.now() / 1000) }, auth),
}));

const host = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? 4000);

app
  .listen({ host, port })
  .then(() => {
    console.log(`[api] listening on http://${host}:${port}`);
    console.log(`[api] DATABASE_URL = ${mask(DATABASE_URL)}`);
    console.log(`[api] REDIS_URL    = ${mask(REDIS_URL)}`);
    console.log(`[api] JWT_SECRET   = ${mask(auth.jwtSecret)}  (via @acme/auth)`);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
