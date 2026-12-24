import { STEPS, label, canAdd, parseText, normalizePath } from "./engine/normalizePath.js";
import { matchRelation, pickTerm } from "./engine/matchRelation.js";
import { buildIndex, reverseLookup } from "./engine/reverseLookup.js";

const $ = (id) => document.getElementById(id);
const load = async (name) => {
  const res = await fetch(`data/${name}.json`);
  if (!res.ok) throw new Error(`Could not load ${name}.json`);
  return res.json();
};

const PRESETS = {
  "Dad's younger brother": ["father", "younger_brother"],
  "Mom's older sister's husband": ["mother", "older_sister", "husband"],
  "Wife's sister": ["wife", "sister"],
  "Husband's sister": ["husband", "sister"],
};

let tokens = [];
let relations, audio, index;
let shownSteps = 0; // how many steps were on screen last time (for animation)

// Small helper to build elements safely (no innerHTML with user text).
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}

function speak(term, status) {
  const tts = () => {
    const synth = window.speechSynthesis;
    const voice = synth?.getVoices().find((v) => v.lang.toLowerCase().startsWith("ml"));
    if (!voice) {
      status.textContent = "No Malayalam voice or recording on this device yet.";
      return;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(term.ml);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    synth.speak(utterance);
  };
  status.textContent = "";
  // A recording sounds the same everywhere, so use it first when we have one.
  if (audio[term.id]) new Audio(audio[term.id]).play().catch(tts);
  else tts();
}

const tags = (term) => [...term.regions, ...term.communities]
  .filter((t) => t !== "all" && t !== "general").join(", ") || "general";

function termCard(relation) {
  const { primary, others } = pickTerm(relation.terms, $("region").value, $("community").value);
  const main = el("div");
  const show = (term) => {
    const status = el("p", { className: "check" });
    const button = el("button", { textContent: "🔊 Play", onclick: () => speak(term, status) });
    main.replaceChildren(
      el("div", { className: "ml", lang: "ml", textContent: term.ml }),
      el("div", { className: "latin", textContent: term.manglish }),
      el("div", { className: "meta", textContent: `${relation.english} · ${tags(term)}` }),
      term.check ? el("p", { className: "check", textContent: "⚠ Less certain: check with your family." }) : "",
      button, status,
    );
  };
  show(primary);

  const strip = others.length && el("div", {},
    el("p", { className: "meta", textContent: "Also called in other regions/communities" }),
    el("div", { className: "strip" }, ...[primary, ...others].map((t) =>
      el("button", { onclick: () => show(t) },
        `${t.ml} · ${t.manglish}`, el("small", { textContent: tags(t) })))));

  return el("article", { className: "card" },
    main, relation.note && el("p", { textContent: relation.note }), strip);
}

const message = (text) => el("p", { className: "card", textContent: text });

function render() {
  const speaker = $("speaker").value;
  // Only newly added steps animate in; the rest stay still.
  $("chain").replaceChildren(...["You", ...tokens.map(label)].map((t, i) =>
    el("span", { className: i > shownSteps ? "chip new" : "chip", textContent: t })));
  shownSteps = tokens.length;
  for (const button of $("buttons").children) {
    button.disabled = !canAdd(tokens, button.value, speaker);
  }

  const out = $("result");
  if (!tokens.length) return out.replaceChildren(message("Tap a step to begin."));

  const path = normalizePath(tokens, speaker);
  if (path.error) return out.replaceChildren(message(path.error));

  const result = matchRelation(relations, path.tokens, speaker);
  const parts = [];
  if (path.tokens.join() !== tokens.join()) {
    parts.push(el("p", { className: "meta",
      textContent: `Read as: ${path.tokens.map(label).join(" → ") || "you"}. ${path.assumptions.join(" ")}` }));
  }
  if (result.type === "self") parts.push(message("ഞാൻ (njaan): that's you!"));
  else if (result.type === "none") parts.push(message("I don't have this chain yet."));
  else {
    if (result.type === "partial") {
      parts.push(message(`No single term yet. Closest known relative is below; from them, follow: ${result.rest.map(label).join(" → ")}.`));
    } else if (result.matches.length > 1) {
      parts.push(message("This depends on who is older. Here are the possibilities:"));
    }
    parts.push(...result.matches.map(termCard));
  }
  out.replaceChildren(...parts);
}

function renderReverse() {
  const query = $("query").value.trim();
  const found = reverseLookup(index, query);
  if (!query) return $("reverse-result").replaceChildren();
  if (!found.length) return $("reverse-result").replaceChildren(message("No match. Try another spelling."));
  $("reverse-result").replaceChildren(...found.slice(0, 8).map((entry) => {
    const status = el("p", { className: "check" });
    return el("article", { className: "card" },
      el("div", { className: "ml", lang: "ml", textContent: entry.term.ml }),
      el("div", { className: "latin", textContent: entry.term.manglish }),
      el("button", { textContent: "🔊 Play", onclick: () => speak(entry.term, status) }),
      status,
      el("ul", {}, ...entry.uses.map(({ relation, term }) => el("li", {},
        relation.english,
        el("div", { className: "meta", textContent:
          `${relation.paths.map((p) => p.split(" ").map(label).join(" → ")).join(" / ")} · ${tags(term)}`
          + (relation.speaker ? ` · ${relation.speaker === "M" ? "male" : "female"} speaker` : "")
          + (term.check ? " · ⚠ check" : "") })))));
  }));
}

function setTab(name) {
  document.querySelector("nav").dataset.tab = name; // slides the tab highlight
  for (const id of ["find", "reverse"]) {
    $(id).hidden = id !== name;
    $(`tab-${id}`).classList.toggle("active", id === name);
  }
}

async function start() {
  const [data, aliases, manifest] = await Promise.all(
    ["relations", "aliases", "audio-manifest"].map(load));
  relations = data.relations;
  audio = manifest;
  index = buildIndex(relations, aliases);

  $("buttons").append(...Object.keys(STEPS).filter((k) => k !== "brother" && k !== "sister")
    .map((key) => el("button", { value: key, textContent: label(key),
      onclick: () => { tokens.push(key); render(); } })));

  $("presets").append(...Object.entries(PRESETS).map(([name, path]) =>
    el("button", { textContent: name, onclick: () => {
      // Wife/husband presets imply who is speaking.
      if (path[0] === "wife") $("speaker").value = "M";
      if (path[0] === "husband") $("speaker").value = "F";
      tokens = [...path]; render();
    } })));

  $("terms").append(...[...index.values()].map((e) => el("option", { value: e.term.manglish })));
  $("undo").onclick = () => { tokens.pop(); render(); };
  $("reset").onclick = () => { tokens = []; $("text").value = ""; render(); };
  $("text-form").onsubmit = (event) => {
    event.preventDefault();
    const parsed = parseText($("text").value);
    if (parsed.error) return $("result").replaceChildren(message(parsed.error));
    tokens = parsed.tokens;
    // "spouse" only makes sense once we know the person before it.
    const fixed = normalizePath(tokens, $("speaker").value);
    if (tokens.includes("spouse") && !fixed.error) tokens = fixed.tokens;
    render();
  };
  for (const id of ["speaker", "region", "community"]) $(id).onchange = render;
  $("query").oninput = renderReverse;
  $("tab-find").onclick = () => setTab("find");
  $("tab-reverse").onclick = () => setTab("reverse");
  window.speechSynthesis?.getVoices(); // ask the browser to load voices early
  render();
}

start().catch((error) => $("result").replaceChildren(message(
  `${error.message}. Run a local server (see README) instead of double-clicking index.html.`)));