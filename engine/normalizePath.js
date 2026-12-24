// Turns words into "steps", then simplifies the chain.
// A step looks like: { rel: "sibling", gender: "M", age: "younger" }

export const STEPS = {
  father:          { rel: "parent",  gender: "M", age: "unknown" },
  mother:          { rel: "parent",  gender: "F", age: "unknown" },
  older_brother:   { rel: "sibling", gender: "M", age: "older" },
  younger_brother: { rel: "sibling", gender: "M", age: "younger" },
  brother:         { rel: "sibling", gender: "M", age: "unknown" },
  older_sister:    { rel: "sibling", gender: "F", age: "older" },
  younger_sister:  { rel: "sibling", gender: "F", age: "younger" },
  sister:          { rel: "sibling", gender: "F", age: "unknown" },
  husband:         { rel: "spouse",  gender: "M", age: "unknown" },
  wife:            { rel: "spouse",  gender: "F", age: "unknown" },
  son:             { rel: "child",   gender: "M", age: "unknown" },
  daughter:        { rel: "child",   gender: "F", age: "unknown" },
};

export function toToken(step) {
  return Object.keys(STEPS).find((key) => {
    const s = STEPS[key];
    return s.rel === step.rel && s.gender === step.gender && s.age === step.age;
  });
}

export const label = (token) => token.replace("_", " ");

// Gender of the person at the end of the chain (needed to allow husband/wife).
export const endGender = (tokens, speaker) =>
  tokens.length ? STEPS[tokens.at(-1)].gender : speaker;

export const canAdd = (tokens, next, speaker) =>
  STEPS[next].rel !== "spouse" || STEPS[next].gender !== endGender(tokens, speaker);

const WORDS = {
  dad: "father", appa: "father", achan: "father",
  mom: "mother", mum: "mother", amma: "mother",
  elder: "older", big: "older", little: "younger",
  bro: "brother", sis: "sister", chettan: "older_brother", aniyan: "younger_brother",
  chechi: "older_sister", aniyathi: "younger_sister",
};

// "Dad's younger brother's wife" -> ["father", "younger_brother", "wife"]
export function parseText(text) {
  const words = text.toLowerCase()
    .replace(/['’]s\b/g, "")
    .replace(/->|→|[,>_]/g, " ")
    .split(/\s+/)
    .filter((w) => w && w !== "my")
    .map((w) => WORDS[w] ?? w);

  const tokens = [];
  for (let i = 0; i < words.length; i++) {
    let word = words[i];
    if (word === "older" || word === "younger") word = `${word}_${words[++i]}`;
    // "spouse" is allowed: normalizePath turns it into husband or wife.
    if (word !== "spouse" && !STEPS[word]) return { error: `I don't understand "${label(word)}".` };
    tokens.push(word);
  }
  return { tokens };
}

// Simplify chains, e.g. "father, son" means a brother.
export function normalizePath(tokens, speaker) {
  const steps = [];
  const assumptions = [];

  for (const token of tokens) {
    const before = steps.length ? steps.at(-1).gender : speaker;
    if (token === "self") continue;
    let step = token === "spouse"
      ? STEPS[before === "M" ? "wife" : "husband"]
      : STEPS[token];
    if (step.rel === "spouse" && step.gender === before) {
      return { error: `That chain doesn't work: "${label(token)}" can't follow this person.` };
    }
    step = { ...step };

    // Keep reducing while the new step cancels or merges with the previous one.
    while (step && steps.length) {
      const prev = steps.at(-1);
      const beforePrev = steps.length > 1 ? steps.at(-2).gender : speaker;
      const pair = `${prev.rel} ${step.rel}`;

      if (pair === "spouse spouse") {                       // wife's husband = back again
        steps.pop(); step = null;
      } else if (pair === "sibling parent") {               // brother's father = father
        steps.pop();
      } else if (pair === "parent spouse") {                // father's wife = mother
        steps.pop();
        step = { ...STEPS[step.gender === "M" ? "father" : "mother"] };
        assumptions.push("Treated a parent's spouse as your other parent.");
      } else if (pair === "parent child") {                 // father's son = brother
        steps.pop();
        step = { rel: "sibling", gender: step.gender, age: "unknown" };
        assumptions.push("Treated a parent's child as your sibling (not yourself).");
      } else if (pair === "sibling sibling") {
        steps.pop();
        step = { ...step, age: step.age === prev.age ? step.age : "unknown" };
        assumptions.push("Treated a sibling's sibling as your sibling.");
      } else if (pair === "child sibling") {                // son's brother = son
        steps.pop();
        step = { rel: "child", gender: step.gender, age: "unknown" };
      } else if (pair === "spouse child") {                 // wife's son = son
        steps.pop();
        assumptions.push("Treated your spouse's child as your child.");
      } else if (pair === "child parent") {                 // son's mother = wife (or you)
        steps.pop();
        step = step.gender === beforePrev ? null
          : { ...STEPS[step.gender === "M" ? "husband" : "wife"] };
      } else break;
    }
    if (step) steps.push(step);
  }
  return { tokens: steps.map(toToken), assumptions };
}
