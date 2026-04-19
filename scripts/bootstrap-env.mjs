#!/usr/bin/env node
// scripts/bootstrap-env.mjs
// Offline bootstrap: copy every .env*.example into its real name if missing.
// Use this when you just want to see the pattern running without an envshed
// account. For the real flow, use `envshed login` + `envshed pull` instead.

import { readdirSync, statSync, existsSync, copyFileSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === ".next" || entry === ".turbo" || entry === "dist") continue;
    const full = join(dir, entry);
    const s = statSync(full);
    if (s.isDirectory()) walk(full, out);
    else if (entry.endsWith(".example") && entry.includes(".env")) out.push(full);
  }
  return out;
}

let copied = 0;
let skipped = 0;
for (const example of walk(root)) {
  const target = example.replace(/\.example$/, "");
  if (existsSync(target)) {
    skipped += 1;
    continue;
  }
  copyFileSync(example, target);
  console.log(`  created  ${relative(root, target)}`);
  copied += 1;
}

console.log(`\nBootstrap done: ${copied} file(s) created, ${skipped} already present.`);
if (copied > 0) {
  console.log("Edit the created files if you want real values, then run `pnpm dev`.");
}
