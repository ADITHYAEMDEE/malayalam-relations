# Malayalam Relations

## Run locally
    python3 -m http.server 8000      (Windows: py -m http.server 8000)
Open http://localhost:8000. Double-clicking index.html will not work: browsers block loading JSON that way.

## Check the data (needs Node)
    node scripts/validate-data.js

## Deploy on GitHub Pages
Push this folder to a repository, then Settings > Pages > Deploy from a branch > main, / (root).

## Add a relation
Add an object to data/relations.json: id, english, paths, terms (and optional speaker "M"/"F", note).
To add a region: tag terms with it and add an <option> in index.html.

## Audio
No recordings are included yet; see assets/audio/README.txt.

## Accuracy
Kinship words vary by family. This is a starter list, not a verified reference.
Terms with "check": true are the least certain, but have relatives review all of them.
