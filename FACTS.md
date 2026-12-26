# Independent check

- **Date:** 26 December 2026. **Checked by:** a fresh AI agent that did not build the dataset and was given only the folder, the source and the brief.
- **Data:** all 218,198 rows of `data/names.csv` compared with the archived source rows, and those with the full Statistics Canada file; the three smaller files recomputed. No differences.
- **Text:** every number in `datapackage.json` and `README.md` recomputed; about 25 figures. All right except the fall in births ("about 7%"), which depends on how July-to-June years are matched; now "7 to 8%".
- **Refresh:** a made-up 2026 passed the build and the gate. A file cut in half, a renamed column and values divided by 100 each stopped the build.
- **First verdict:** PASS, with eight suggestions. All were taken up: the same colours for girls and boys in both charts, Charlotte's fall from 2024, spellings of Muhammad, the 1990s, births, licence restrictions, the upkeep wording, placeholder names.
- **Recheck of the changed parts:** one must-fix, a licence sentence narrower than the terms. Replaced with the checker's own wording. "Six spellings of Muhammad" became "six common spellings", also at the checker's suggestion.

The numbers can be recomputed with `node scripts/facts.mjs`.
