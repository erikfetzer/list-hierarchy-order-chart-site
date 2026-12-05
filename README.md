# lists.exposed

**Every hierarchy is hiding something.** Visual, sourced lists of how the world is ranked, ruled and related. Each list is a chart you read across (equivalents) and down (the ladder). Cells with a red mark hide an "exposed" fact, the exception the chart smooths over, with a source link.

## Files
| # | List | Path | Status |
|---|---|---|---|
| 001 | Titles across cultures | `/titles/` | Live |
| 002 | Types of government | `/governments/` | Live |
| 003 | Tree of life | | Coming soon |
| 004 | Language families | | Coming soon |
| 005 | Religions & creation | | Coming soon |
| 006 | Ranks of the military | | Coming soon |

## How it's built
Static HTML, no build step. Deploy the folder to any static host (Vercel works as is).

- `assets/style.css`: the brand (darkroom/declassified: near-black, bone, safelight red; Archivo condensed, IBM Plex Mono, Inter)
- `assets/app.js`: renders a list from `window.LIST` in each page and runs the click-to-expose drawer
- Each list page holds its data inline as `window.LIST = { cols, rows }`. A cell's `x` field is its hidden fact and `src` is the source link.
