# The Third Night

*A tragedy in a city on a bridge. Three carters hang from the gatehouse rail at Wrayford until the lord's captain
comes; in Wrayford the dead are buried on the third day, and one who is not, goes looking; and Wat Pardoe's widow has
said that if he is still up there on the third night she will go up with the bread knife herself.*

An independent author-builder commission, on branch `adventure/third-night`. The module is
`data/adventures/wrayford/`; the region is **the vale of the Wray**, south of a generated mountain country.

## Playing it

- **As a homecoming**, Wat Pardoe's elder child home a week late:
  `bin/kyrie campaign data/campaigns/the-third-night.campaign.json`.
- **As a chapter of a generated world**: in a mountain country, ask an innkeeper *about the bridge at Wrayford*, walk
  to the south march, and go down the drove road. The company is a stranger there; when the verdict is given the
  chapter closes and the world goes on.
- **The tests**: `bun test test/the-third-night.test.ts test/the-third-night-small.test.ts
  test/the-third-night-legend.test.ts test/the-third-night-wander.test.ts` (longer walks:
  `WANDER_STEPS=300 WANDER_SEEDS=s1,s2,s3`).

## The documents

| | Stage | |
|---|---|---|
| `doc/adventures/the-third-night/01-treatment.md (archived: docs-prune-2026-12-28)` | 1 | The original design |
| `doc/adventures/the-third-night/02-critique.md (archived: docs-prune-2026-12-28)` | 2 | The severe editorial review of it |
| `doc/adventures/the-third-night/03-revised-design.md (archived: docs-prune-2026-12-28)` | 2 | The design revised under that review |
| `doc/adventures/the-third-night/04-adaptation.md (archived: docs-prune-2026-12-28)` | 3 | What Kyrie could do directly, what needed working round, what needed extending |
| `doc/adventures/the-third-night/05-the-city.md (archived: docs-prune-2026-12-28)` | deliverables 2, 5 | The map, the crossings, the clock, and what the place does to the problem |
| `doc/adventures/the-third-night/06-adventures.md (archived: docs-prune-2026-12-28)` | deliverables 3, 4, 5 | Synopsis, acts, people, the strategic conflict, the fourteen small adventures and how they connect, the eleven endings |
| `doc/adventures/the-third-night/07-builds-and-rewards.md (archived: docs-prune-2026-12-28)` | deliverables 6, 7 | The build matrix as played, and what is won |
| `doc/adventures/the-third-night/08-playtest.md (archived: docs-prune-2026-12-28)` | deliverable 8 | The tests, the transcripts, the random walks, and what playing found |
| `doc/adventures/the-third-night/playtest/ (archived: docs-prune-2026-12-28)` | deliverable 8 | Twenty playthroughs, as the player saw them |
| `doc/adventures/the-third-night/09-friction.md (archived: docs-prune-2026-12-28)` | deliverable 9 | Authoring friction in Kyr, the engine, Deem and the interface |
| `doc/adventures/the-third-night/10-critique.md (archived: docs-prune-2026-12-28)` | deliverable 10, stage 6 | A final critique, and what changed from the design to the final |
| `doc/adventures/the-third-night/11-second-reading.md (archived: docs-prune-2026-12-28)` | second revision | A severer literary reading; the legend, the river, the past, the bread, the chapters; what is still wrong; where ten times the ambition would start |

## The module

| File | What is in it |
|---|---|
| `module.json`, `placed.json` | The homecoming, and the world chapter (which imports the world's company) |
| `clock.kyr` | Days that turn at dawn; the third night; low water; the ferry's hours; the drawbridge; the curfew |
| `city.kyr` | Seventy places and forty-four passages |
| `company.kyr`, `placed.kyr` | Wat's child and their kin; or the world's own company |
| `pardoes.kyr` | Maudie, Kit, Bramble, the vigil, the coat |
| `bridge.kyr` | The Bridge End, the toll and its board, Pinch, the rail and the dead, Gault and the riders, Jennet |
| `pitch.kyr` | Annis Pye; the burned toll-house and the flask in the ash |
| `northgate.kyr` | The drove road, the Nine Wheels, Gault's letter, Win Fenner, the farrier, the young carters, Kit's plan |
| `market.kyr` | The broadside, Lumley's portrait, the cart in the Guildhall yard, Pinch's room and day-book, Quoin, Pratt, Tull, the Shambles and the offal cart, Ham |
| `hill.kyr` | The reeve and his question, Hal and the letter, Gidley, Honoria, the ice |
| `river.kyr` | The Wharf, the ford, Ham's drive, Dorcas and the quarrel at dusk |
| `liberty.kyr` | Overbridge, Corbin and the graves, the Abbess, her court and the hide, the bear-garden |
| `night.kyr` | Up to the leads; cutting, lowering, carrying, burying; the dawn reckoning; Maudie on the third night |
| `fire.kyr` | Kit's night at the counting-house |
| `day.kyr` | The Remonstrance; the reeve's cover; the two mothers |
| `captain.kyr` | The captain, the third night's reeve and rising, the verdict |
| `wade.kyr` | Saint Wade's legend and the hymn; the Michaelmas Burning; the days as chapters, weather and crows; the third night's uncanny; the Bargeman at Wade's Step; Maudie's bread and Maudie under the rail; the weight at the Step; carrying once the way is known |
| `endings.kyr`, `aftermath.kyr`, `growth.kyr` | Eleven endings and the fates told with them; the city afterwards and the Bridge Feast; twenty-three milestones |

Outside the module: an entry in `data/adventures/countries.json` (the placement), the campaign
`data/campaigns/the-third-night.campaign.json`, and two small engine fixes (`src/lang/module-parser.ts`, topics only to
the waking; `src/presentation/narrator.ts`, no article before a kin phrase).
