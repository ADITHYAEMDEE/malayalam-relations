// Term -> relationships. Built from relations.json, so the two can't drift apart.

// Forgiving spelling: "Ammaayi", "ammayi" and "amma-yi" all become "amayi".
export const simplify = (s) => s.toLowerCase()
  .replace(/[\s\-_'’]/g, "")
  .replace(/ee/g, "i")
  .replace(/oo/g, "u")
  .replace(/(.)\1+/g, "$1");

export function buildIndex(relations, aliases) {
  const index = new Map();
  for (const relation of relations) {
    for (const term of relation.terms) {
      if (!index.has(term.id)) {
        const keys = [term.manglish, term.ml, ...(aliases[term.manglish] ?? [])].map(simplify);
        index.set(term.id, { term, keys, uses: [] });
      }
      const entry = index.get(term.id);
      if (!entry.uses.some((u) => u.relation.id === relation.id)) {
        entry.uses.push({ relation, term }); // term here keeps its region/community tags
      }
    }
  }
  return index;
}

export function reverseLookup(index, query) {
  const q = simplify(query);
  if (!q) return [];
  const all = [...index.values()];
  const exact = all.filter((e) => e.keys.includes(q));
  return exact.length ? exact : all.filter((e) => e.keys.some((k) => k.startsWith(q)));
}
