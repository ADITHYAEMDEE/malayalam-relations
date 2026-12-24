// Run before deploying:  node scripts/validate-data.js
import { readFileSync, existsSync } from "node:fs";
import { STEPS, normalizePath } from "../engine/normalizePath.js";
import { matchRelation } from "../engine/matchRelation.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const { relations } = read("relations");
const errors = [];
const ids = new Set();
const terms = new Map();

for (const r of relations) {
  if (ids.has(r.id)) errors.push(`Duplicate relation id: ${r.id}`);
  ids.add(r.id);
  if (!r.paths?.length || !r.terms?.length) errors.push(`${r.id}: needs paths and terms`);

  for (const t of r.terms) {
    if (!t.id || !t.ml || !t.manglish) errors.push(`${r.id}: term missing id, ml or manglish`);
    if (terms.has(t.id) && terms.get(t.id) !== t.ml) errors.push(`${t.id}: two different spellings`);
    terms.set(t.id, t.ml);
  }

  for (const path of r.paths) {
    const tokens = path.split(" ");
    if (tokens.some((k) => !STEPS[k])) { errors.push(`${r.id}: unknown step in "${path}"`); continue; }
    // Every rule must be reachable by at least one speaker gender.
    for (const speaker of r.speaker ? [r.speaker] : ["M", "F"]) {
      const n = normalizePath(tokens, speaker);
      if (n.error) continue; // e.g. "wife father" for a female speaker
      const found = matchRelation(relations, n.tokens, speaker);
      if (!found.matches?.includes(r)) errors.push(`${r.id}: "${path}" never matches (speaker ${speaker})`);
    }
  }
}

for (const [id, file] of Object.entries(read("audio-manifest"))) {
  if (!terms.has(id)) errors.push(`Audio for unknown term: ${id}`);
  if (!existsSync(new URL(`../${file}`, import.meta.url))) errors.push(`Missing audio file: ${file}`);
}

if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`OK: ${relations.length} relations, ${terms.size} terms.`);
