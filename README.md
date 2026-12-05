# lists.exposed

**Every hierarchy is hiding something.** Visual, sourced lists of how the world is ranked, ruled and related. Each list is a chart you read across (equivalents) and down (the ladder). Cells with a red mark hide an "exposed" fact, the exception the chart smooths over, with a source link.

## Files
Grouped on the home page by category. Live: Titles, Types of government (+ all 195 countries and leaders), Military ranks, Catholic hierarchy, Tree of life, Language families, Religions, Largest cities (UN 2025 + 2050 projection), Largest countries, Highest mountains, Longest rivers, Planets by size, Mohs hardness, Beaufort scale, Poker hands. Coming soon: Creation accounts, Clergy ranks worldwide, Periodic table.

## How it's built
Static HTML, no build step at deploy time. Deploy the folder to any static host (Vercel works as is).

- `assets/style.css`: the brand (darkroom/declassified: near-black, bone, safelight red; Archivo condensed, IBM Plex Mono, Inter)
- `assets/app.js`: grid (`window.LIST`) and tree (`window.TREE`) renderers plus the click-to-expose drawer
- `assets/ranked.js`: ranked bar lists (`window.RANKED`), with optional year toggle and log scale
- `assets/countries.js`: the searchable country table on /governments/
- `assets/flags/`: flag SVGs from [flag-icons](https://github.com/lipis/flag-icons) (MIT)
- Any item with an `x` field has a hidden "exposed" fact; `src` is its source link.
