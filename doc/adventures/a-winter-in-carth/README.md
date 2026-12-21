# A Winter in Carth

*A metropolitan region for Kyrie: a satire of bought penance, with a cold farm in the middle of it and a heresy trial
at the end. Spoilers throughout.*

On the Saturday before the Fast a beadle with a frozen foot offers a stranger two shillings to walk his prisoner the
last forty miles to Gaunt. Gaunt is a city where any penance may be done by proxy, by the day, at the Stand. The
prisoner is Ninian Hern, barefoot, ill and funny, for thirty years the best penitent-for-hire in the city. He is to be
tried on Ash Day for saying that nobody in Gaunt has ever been sorry for anyone. On the road he asks three questions.
On the fell the snow comes in, and the only roof is Carth: a farm keeping a forty-night cold vigil, for the rent, for
a sin somebody in the city paid to have kept. Inside are a coughing child, a dead man in the byre, and the Ash-reeve,
who comes at three without knocking and puts his bare hand in the ash. Then three days in Gaunt, and the Consistory
at noon on Ash Day.

The commission's two seeds are both in it. *A Winter in Carth* is the night at the farm. *The Road to Orm* is the walk
with Hern, escorting a heretic to his trial; the city is called Gaunt here.

| Document | |
|---|---|
| 01 — treatment (doc/adventures/a-winter-in-carth/01-treatment.md (archived: docs-prune-2026-12-28)) | Stage 1: the original design |
| 02 — critique (doc/adventures/a-winter-in-carth/02-critique.md (archived: docs-prune-2026-12-28)) | Stage 2: a severe editorial review |
| 03 — revised design (doc/adventures/a-winter-in-carth/03-revised-design.md (archived: docs-prune-2026-12-28)) | The design the build is held to: the strands, the calendar, the two approaches |
| 04 — adaptation (doc/adventures/a-winter-in-carth/04-adaptation.md (archived: docs-prune-2026-12-28)) | Stage 3: Kyrie inspected, and how each part is said in Kyr |
| 05 — the map (doc/adventures/a-winter-in-carth/05-map.md (archived: docs-prune-2026-12-28)) | Where Gaunt is in a generated world; the fell, the farm, the city's three walls; ways that are conditions; who is where when |
| 06 — the small adventures (doc/adventures/a-winter-in-carth/06-adventures.md (archived: docs-prune-2026-12-28)) | Fourteen strands and three local stories; every way through the night at Carth; how they hold together |
| 07 — the story (doc/adventures/a-winter-in-carth/07-story.md (archived: docs-prune-2026-12-28)) | Synopsis, acts, characters, conflicts, endings |
| 08 — environment and resolutions (doc/adventures/a-winter-in-carth/08-environment.md (archived: docs-prune-2026-12-28)) | Cold, dark, snow, doors with prices, bodies that pay; every resolution and where it comes back |
| 09 — builds (doc/adventures/a-winter-in-carth/09-builds.md (archived: docs-prune-2026-12-28)) | What each build can do, the checks and gates, the two approaches compared, a company without charm |
| 10 — rewards (doc/adventures/a-winter-in-carth/10-rewards.md (archived: docs-prune-2026-12-28)) | Experience, things, coin, the soles, companions, and what follows the company out |
| 11 — playtest evidence (doc/adventures/a-winter-in-carth/11-playtest.md (archived: docs-prune-2026-12-28)) | The suites, ten journeys, the portal, negotiations, outcomes, persistence, from outside |
| 12 — critique (doc/adventures/a-winter-in-carth/12-critique.md (archived: docs-prune-2026-12-28)) | The final literary and experiential critique |
| 13 — changes (doc/adventures/a-winter-in-carth/13-changes.md (archived: docs-prune-2026-12-28)) | Renames, cuts, and what play and reading changed |
| 14 — the second pass (doc/adventures/a-winter-in-carth/14-second-pass.md (archived: docs-prune-2026-12-28)) | **Read as literature**: the diagnosis (no history, strands that touched only at the trial, one voice, pulp, a handed-over mystery); the buried history added (Ellen Wray; Cuthbert Thwaite and the put-outs' fold; the Lady's first putting-out; Raistrick's childhood); themes, tone by place, foreshadowing, acts and arcs; what is still wrong; where 10× would start |
| [friction.md](friction.md) | Where Kyr and the engine resisted, by severity, with remedies |
| doc/adventures/a-winter-in-carth/playtest (archived: docs-prune-2026-12-28) | Ten journeys as the page told them |

Documents 01–04 predate the build and use some earlier names (the North Gate, Canon Pellow, Mother Tunstall); 13 has
the key.

## Status

Complete and placed. 39 places (13 beyond the walls, 26 within), 35 people, 14 strands, 5 endings with a closing
account of 45 fates in thirteen families, 37 milestones, 53 actions and 104 topics in about 2,200 lines of Kyr.
Nine principal journey tests, eighteen smaller ones, eight wander walks and two placed-world tests pass; the campaign
lints clean.

```sh
bin/kyrie lint data/campaigns/a-winter-in-carth.campaign.json
bin/kyrie play data/campaigns/a-winter-in-carth.campaign.json --choices
bun test test/winter-in-carth.test.ts test/winter-in-carth-small.test.ts test/winter-in-carth-wander.test.ts test/winter-in-carth-placed.test.ts
bun scripts/winter-in-carth-transcripts.ts      # rewrites playtest/
```

## Files

| | |
|---|---|
| `data/adventures/winter-in-carth/` | The module (`gaunt`): `clock` (the days, chapters, Fastens' Eve and the bell), `country` (the region, places, ways, the snow, the sky), `road`, `carth`, `gate` (the tally and shrift), `stand`, `widow`, `thackray`, `row`, `tower`, `fold` (the put-outs' fold and Cuthbert Thwaite), `eve`, `gaol`, `trial`, `endings`, `growth`; `company` for the campaign, `placed` for a generated world |
| `data/adventures/countries.json` | Gaunt's entry, appended last: beyond the north march of a frost or forest country, entered at the Penitent's Cross |
| `data/campaigns/a-winter-in-carth.campaign.json` | Wren, a bard, at the Cross |
| `web/bundles.generated.json` | Regenerated by `bun run web:build` to carry the module |
| `test/winter-in-carth*.test.ts`, `test/support/gaunt.ts`, `test/fixtures/gaunt/` | Journeys, small journeys, wander, placed; helper; builds and step files |
| `scripts/winter-in-carth-transcripts.ts` | Writes `playtest/` |

## Compatibility

Gaunt reads nothing from another adventure, and no other adventure reads from it; no engine code or shared rule was
changed. It is appended last to `countries.json`, so every existing country keeps its place in a generated world, and
it is offered beside frost and forest countries, not mountains, so the frontier's placements are unchanged
(`test/frontier.test.ts`). Its people and places have names of their own (`test/adventure-names.test.ts`).
