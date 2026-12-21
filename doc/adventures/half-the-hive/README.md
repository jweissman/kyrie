# Half the Hive

*An independent adventure for Kyrie, on the branch `adventure/half-the-hive`. Written 30 October 2026.*

On the Wold of Hume, south over a march beyond a mountain country, four hundred people live inside a honeycomb that
hangs under a limestone overhang, and belong to bees as big as hounds by the smell of their queen. The old queen is
about to swarm. Half the town will walk out behind her and found a new comb wherever the bees choose, and never come
back. The Searchers who must find that place are short of hands.

A protagonist can be scented at the gate, taken on, taught the dance, and sent over the Wold to stand in the places
the swarm might go, every one of which costs someone; can sit a night in the dark with a widow and the thing that
drinks from the dead; can help two lovers who are each secretly giving up their calling for the other; can take a
useless, magnificent Drone out walking and find that he knows a road nobody asked him about; can finish a stair of wax
nineteen years in the making; can steal, pour away, or uncork a flask that will call the swarm wherever it is opened;
and can walk with the Leaving and be named to the hive, or stay with the half that wakes that night to the piping of a
new queen. Or ignore all of it, cut wild comb for a living, and watch half a town walk away.

## Play it

```sh
bin/kyrie campaign data/campaigns/half-the-hive.campaign.json     # alone, up the drove road
bun run web:build && open site/mono.html                          # the title page offers "Half the Hive"
```

In a generated world it lies south of a mountain country, two or more marches out; the innkeepers of that country
speak of it.

## Documents

| | |
|---|---|
| doc/adventures/half-the-hive/00-concepts.md (archived: docs-prune-2026-12-28) | Five competing concepts, and why this one |
| doc/adventures/half-the-hive/01-treatment.md (archived: docs-prune-2026-12-28) | The first treatment, unrevised |
| doc/adventures/half-the-hive/02-editorial.md (archived: docs-prune-2026-12-28) | The severe editorial criticism of it |
| doc/adventures/half-the-hive/03-revised-design.md (archived: docs-prune-2026-12-28) | The design that was built |
| doc/adventures/half-the-hive/04-adaptation.md (archived: docs-prune-2026-12-28) | Kyrie inspected; the design mapped onto Kyr |
| doc/adventures/half-the-hive/05-map.md (archived: docs-prune-2026-12-28) | The geography, a map, the places and why each is there |
| doc/adventures/half-the-hive/06-story.md (archived: docs-prune-2026-12-28) | Synopsis, acts, characters, themes, endings |
| doc/adventures/half-the-hive/07-adventures.md (archived: docs-prune-2026-12-28) | The fifteen smaller stories |
| doc/adventures/half-the-hive/08-builds.md (archived: docs-prune-2026-12-28) | Which builds open which ways |
| doc/adventures/half-the-hive/09-rewards.md (archived: docs-prune-2026-12-28) | Experience, goods, training, companions, and what persists where |
| doc/adventures/half-the-hive/10-playtest.md (archived: docs-prune-2026-12-28) | What was tested, encountered and looked at; doc/adventures/half-the-hive/playtest (archived: docs-prune-2026-12-28) holds transcripts and screens |
| doc/adventures/half-the-hive/11-critique.md (archived: docs-prune-2026-12-28) | The second, more severe reading of the finished work |
| doc/adventures/half-the-hive/12-changes.md (archived: docs-prune-2026-12-28) | What changed from conception to the last revision |
| [friction.md](friction.md) | Authoring and simulation friction (HTH-1 to HTH-20) |

## Files

- `data/adventures/half-the-hive/`: twenty Kyr files (country, clock, the dance, Smoke End, the Apron, the lovers,
  the Stores, Ivo, the Wold, the Gallowtree, the Dell, Larkhill, the Calling, the Leaving, the Daughters, the
  Turning-out, after, endings, growth; company and placed), `module.json` and `placed.json`.
- `data/campaigns/half-the-hive.campaign.json`; an additive entry in `data/adventures/countries.json` and
  `web/scenarios.ts`.
- `test/half-the-hive*.test.ts`, `test/support/hume.ts`, `test/fixtures/half-the-hive/` (journeys, build campaigns,
  a company-of-three module).

## Status

| | |
|---|---|
| **Implemented** | Everything in the revised design except what doc/adventures/half-the-hive/11-critique.md (archived: docs-prune-2026-12-28) lists as unanswered |
| **Mechanically tested** | Sixteen journeys; seven of the nine endings (not the Dell taken in blood or held nightly against the brocks); both placements; the browser at two sizes |
| **Encountered in ordinary play** | A cold run by visible labels; a curious autoplayer; the author's own long sessions in the terminal |
| **Judged satisfying** | By its author only, in part, and with the reservations in the critique. Not by a stranger. |

Not merged to main.
