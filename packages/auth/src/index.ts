import { createHmac } from "node:crypto";
import { readEnv } from "./env.js";

export interface AuthConfig {
  jwtSecret: string;
}

export function loadAuthConfig(): AuthConfig {
  return {
    jwtSecret: readEnv("JWT_SECRET"),
  };
}

export function signToken(payload: Record<string, unknown>, config: AuthConfig): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", config.jwtSecret).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${sig}`;
}
