# Malayalam Relations · ബന്ധങ്ങൾ

Trace a family relationship and find the Malayalam word for it.

**[Open the website](https://adithyaemdee.github.io/malayalam-relations/)**

Malayalam has separate words for relatives that English groups together. "Uncle" can be *valyachan*, *kochachan* or *ammaavan*, depending on which side of the family he is on and how old he is. This app works it out from the chain of relationships.

: save images in a "screenshots" folder, then remove these comment markers.
## Screenshots
![Finding a term](screenshots/find.png)
![Reverse lookup](screenshots/reverse.png)

## Features

- **Chain builder:** tap steps such as father, then younger brother, or type `dad's younger brother`
- **Malayalam script and Manglish** for each term, with notes on some
- **Region and community variants:** Travancore, Kochi, Malabar and Thrissur / Palakkad; Christian and Muslim usage
- **Reverse lookup:** search a word such as `ammayi` or `നാത്തൂൻ` to see the relationships it covers
- **Closest match:** for a chain with no single word, it shows the nearest known relative and the remaining steps

The data currently holds 96 relationships and 94 terms.

## How to use it

1. Choose whether you are male or female, since some words depend on it.
2. Optionally pick a region and community.
3. Tap the steps from yourself to the relative, for example **father → younger brother** gives *kochachan* (കൊച്ചച്ഛൻ).

## How it works

1. The input becomes a list of steps, each with a relation, a gender and an older/younger value.
2. The list is simplified. For example, *father → son* is read as your brother.
3. The result is matched against the rules in `data/relations.json`.
4. If older or younger is not known, every possible answer is shown.

Built with HTML, CSS and JavaScript. No framework, build step or server code.

## Run it locally

```bash
git clone https://github.com/adithyaemdee/malayalam-relations.git
cd malayalam-relations
python3 -m http.server 8000    # Windows: py -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly will not work, because browsers block loading the data files that way.

## Project structure

```text
index.html                  page layout
styles.css                  design and animations
app.js                      user interface
engine/normalizePath.js     reads and simplifies relationship chains
engine/matchRelation.js     finds the term and picks a variant
engine/reverseLookup.js     searches from a term to relationships
data/relations.json         relationships and terms
data/aliases.json           alternative spellings
scripts/validate-data.js    data checks
```

## Adding or correcting a word

Edit `data/relations.json`. Each entry looks like this:

```json
{
  "id": "maternal_uncle",
  "english": "Mother's brother",
  "paths": ["mother brother"],
  "terms": [
    { "id": "ammaavan", "ml": "അമ്മാവൻ", "manglish": "ammaavan",
      "regions": ["all"], "communities": ["general"] }
  ]
}
```

Then check the data (needs Node.js):

```bash
node scripts/validate-data.js
```

## A note on accuracy

Kinship words differ between regions, communities and individual families. This is a starter list and has not been checked by a language expert. Entries marked ⚠ are the least certain. Corrections are welcome through an issue or pull request.

## Author

Adithya ([@adithyaemdee](https://github.com/adithyaemdee))