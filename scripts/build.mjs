#!/usr/bin/env node
// Living Pond Profile · https://github.com/Avrohandri/living-pond-profile
// Copyright (c) 2026 Faisol Rukmana (@Avrohandri). MIT License, see LICENSE.
// Builds the koi pond SVG.
//   node scripts/build.mjs --user Avrohandri              fetch contributions, write assets/koi-pond.svg
//   node scripts/build.mjs --user Avrohandri --count 1234 skip the fetch
//   node scripts/build.mjs --preview                      write preview/ with every tier and a slider page
// The token comes from GITHUB_TOKEN or GH_TOKEN. It is read from the environment only.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { KOI, TIERS, renderPond } from "./render.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const { values } = parseArgs({
  options: {
    user: { type: "string", default: process.env.GITHUB_REPOSITORY_OWNER || "" },
    count: { type: "string" },
    out: { type: "string", default: "assets/koi-pond.svg" },
    preview: { type: "boolean", default: false },
  },
});

async function graphql(token, query) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "koi-pond-builder",
    },
    body: JSON.stringify({ query }),
  });
  const body = await res.json();
  if (!res.ok || body.errors) {
    throw new Error(`GitHub GraphQL failed: ${res.status} ${JSON.stringify(body.errors || body)}`);
  }
  return body.data;
}

// contributionsCollection spans at most one year, so ask for each year since the account began.
export async function totalContributions(user, token) {
  const login = JSON.stringify(user);
  const { user: info } = await graphql(token, `query{user(login:${login}){createdAt}}`);
  if (!info) throw new Error(`User not found: ${user}`);
  const start = new Date(info.createdAt);
  const now = new Date();
  const parts = [];
  for (let y = start.getUTCFullYear(); y <= now.getUTCFullYear(); y++) {
    const from = y === start.getUTCFullYear() ? start : new Date(Date.UTC(y, 0, 1));
    const to = y === now.getUTCFullYear() ? now : new Date(Date.UTC(y, 11, 31, 23, 59, 59));
    parts.push(
      `y${y}:contributionsCollection(from:"${from.toISOString()}",to:"${to.toISOString()}"){contributionCalendar{totalContributions}}`,
    );
  }
  const data = await graphql(token, `query{user(login:${login}){${parts.join(" ")}}}`);
  return Object.values(data.user).reduce((sum, c) => sum + c.contributionCalendar.totalContributions, 0);
}

async function write(path, text) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text);
}

async function preview(user) {
  const dir = join(root, "preview");
  const samples = [...new Set([...TIERS.map((t) => t.at), 50, 2600, 3600])].sort((a, b) => a - b);
  for (const n of samples) await write(join(dir, `pond-${n}.svg`), renderPond(n, user));

  // Inline the renderer so the slider page works straight from file://.
  const src = (await readFile(join(root, "scripts/render.mjs"), "utf8")).replace(/^export /gm, "");
  const html = `<!doctype html><meta charset="utf-8"><title>Koi pond preview</title>
<style>body{margin:0;background:#0b1210;color:#e8e2d4;font:14px system-ui;display:grid;place-items:center;gap:16px;padding:24px}
#pond{width:min(100%,880px)}#pond svg{width:100%;height:auto;display:block}input{width:min(100%,880px)}
.row{display:flex;gap:12px;align-items:center;width:min(100%,880px)}output{font-variant-numeric:tabular-nums;min-width:4ch}
small{color:#93a49c}</style>
<div id="pond"></div>
<div class="row"><input id="n" type="range" min="0" max="4200" step="1" value="${values.count ?? 500}"><output id="o"></output></div>
<small>Tiers: ${TIERS.map((t) => `${t.at} ${t.name}`).join(" · ")}</small>
<small>Koi: ${KOI.map((k) => `${k.at} ${k.label}`).join(" · ")}</small>
<script type="module">
${src}
const n = document.getElementById("n"), o = document.getElementById("o"), pond = document.getElementById("pond");
let t; const draw = () => { o.textContent = n.value; pond.innerHTML = renderPond(+n.value, ${JSON.stringify(user)}); };
n.addEventListener("input", () => { clearTimeout(t); t = setTimeout(draw, 60); }); draw();
</script>`;
  await write(join(dir, "index.html"), html);
  console.log(`Preview written to ${dir}`);
}

async function main() {
  const user = values.user || "github";
  if (values.preview) return preview(user);

  let count;
  if (values.count !== undefined) {
    count = Number(values.count);
  } else {
    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
    if (!token) throw new Error("Set GITHUB_TOKEN or pass --count.");
    if (!values.user) throw new Error("Pass --user.");
    count = await totalContributions(user, token);
  }
  const out = join(root, values.out);
  await write(out, renderPond(count, user));
  console.log(`${user}: ${count} contributions -> ${values.out}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
