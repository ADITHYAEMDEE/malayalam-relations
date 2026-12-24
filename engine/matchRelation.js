import { STEPS } from "./normalizePath.js";

// "exact"    = the rule fits.
// "possible" = it would fit if we knew older/younger.
// null       = no fit.
function fit(pattern, tokens) {
  const wanted = pattern.split(" ");
  if (wanted.length !== tokens.length) return null;
  let result = "exact";
  for (let i = 0; i < wanted.length; i++) {
    const want = STEPS[wanted[i]];
    const have = STEPS[tokens[i]];
    if (want.rel !== have.rel || want.gender !== have.gender) return null;
    if (want.age !== "unknown" && want.age !== have.age) {
      if (have.age !== "unknown") return null;
      result = "possible";
    }
  }
  return result;
}

function find(relations, tokens, speaker) {
  const exact = [], possible = [];
  for (const relation of relations) {
    if (relation.speaker && relation.speaker !== speaker) continue;
    const fits = relation.paths.map((p) => fit(p, tokens));
    if (fits.includes("exact")) exact.push(relation);
    else if (fits.includes("possible")) possible.push(relation);
  }
  return exact.length ? exact : possible;
}

export function matchRelation(relations, tokens, speaker) {
  if (!tokens.length) return { type: "self" };
  // Try the whole chain first, then shorter and shorter beginnings of it.
  for (let n = tokens.length; n > 0; n--) {
    const matches = find(relations, tokens.slice(0, n), speaker);
    if (matches.length) {
      return n === tokens.length
        ? { type: "match", matches }
        : { type: "partial", matches, rest: tokens.slice(n) };
    }
  }
  return { type: "none" };
}

// Higher is better; -1 means "don't use as the main answer".
function score(term, region, community) {
  if (!term.regions.includes("all") && !term.regions.includes(region)) return -1;
  if (!term.communities.includes("general") && !term.communities.includes(community)) return -1;
  return (term.communities.includes(community) && community !== "general" ? 2 : 0)
       + (term.regions.includes(region) ? 1 : 0);
}

export function pickTerm(terms, region, community) {
  let best = terms[0], bestScore = -1;
  for (const term of terms) {
    const s = score(term, region, community);
    if (s > bestScore) { best = term; bestScore = s; }
  }
  return { primary: best, others: terms.filter((t) => t.id !== best.id) };
}
