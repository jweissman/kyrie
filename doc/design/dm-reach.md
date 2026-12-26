# What a narrator can reach: adjudication, campaign design and the room

The owner, 26 December: "Let's do another pass really trying to identify what's possible here with adjudication and
the broader campaign management/design side of things" (asks/2026-12-26-dm-reach.md; DR-475). This is the survey: every
lever a connected narrator could hold, what Kyr and the engine already allow, what each would cost, and what it risks
to the world's honesty (DR-045: a present consequence is written to the world; DR-010: what a row offers is true).
Three were built on the survey's evidence. The rest are rows, each with a costed how.

## How to read it

- **Built**: landed with this pass, with the spec that proves it.
- **Cheap**: within the ruling machinery or the drawing as they stand (no language or dice change); a day or less.
- **Deep**: needs the language, the dice port, or a new engine concept; a mission's slice.

## Adjudication

A ruling (DR-472) is one Kyr action installed in the place's own module on a private copy, compiled, vetted change by
change (RulingVet), then rolled and committed. Its vocabulary is the 56 phrases of data/rules/*.mercy, less those
refused by name (death, fights, travel, raw measures, the dice), or single Kyr changes of names alone. A proposal
compiles in 0.3 to 0.45 s.

| Lever | Standing | Evidence | Cost | Honesty risk |
| --- | --- | --- | --- | --- |
| A check by the company, four difficulties | had | `Resolve check(actor, skill, dc)` | none | none: the dice draw |
| Success at a cost | had | a success's effects may include costs (`-1 gold`, `Hob disliked that`); the vet counts both | none; said in the guide | none |
| **What comes due later** | **built** | Kyr has no scheduler, but a clock-keyed rule is the authors' own idiom (`dosedAt(mother)`, `Rule kept_by_sister … watch(clock) >= dosedAt(mother) + 48` in data/goings-on/fever/situation.kyr). A ruling's `later` sets a measure to its due watch on the side it comes due on, and a rule keeps it once, heard only where it was ruled | built: one measure and one rule per ruling; vetted under the same caps (a failure's or either side's never a gain) | low: it is in the world from the moment it is ruled, and its words say only what its effects do |
| Told things: rumours, hooks | had | `heardOf`, `clueOn` and `noised` are open; `noised` spreads after 144 watches to those who hear such talk (data/rules/discovery.kyr) | none | low: framed as told (DR-045) |
| Knowledge | had, bounded | `knows` only of a fact some act of the world already teaches (RulingVet.findable) | none | none: its truth is found, not ruled |
| A companion makes the check | deep (OR-12032) | `check`'s first argument is a group; a person is the subject only of other resolutions (`Resolve enlist(person, who)` in scene.mercy) | the dice port's check widened to a member, its skill read from the member; the receipt says who rolled | low |
| A contested check | deep (OR-12031) | no opposed form in Kyr's semantics (packages/kyr-lang/doc/reference/semantics.md) | a `contest(actor, skill, person, skill)` resolution in the dice port, the opponent's skill setting the difficulty | low |
| Degrees of success | deep (OR-12033) | a receipt has a `partial` resolution for acts broken off; no ruling side for a near miss | a third side (`On partial`) in Kyr's grammar and the dice port's margin | medium: three outcomes to vet instead of two |
| New people or things | refused | `Make` makes places, ways and things, never people (kyr-lang CHANGELOG); a ruling makes nothing (the vet) | — | high: a narrator's invention standing as the world's |
| Rulings in a fight; on a fall, death, system shock | refused | DR-469's guard (PlayAdjudication.admit) | — | the dice's alone |
| The opposition moves | cheap as a direction (OR-12035) | rules model opposition reactively (`Rule temper_closes` in data/rules/inhabitants.kyr; data/rules/ambitions.kyr paces a power's stages by the clock) | a narrator brings an engine clock forward (an ambition's `stageDue`), never writes its move | medium: who chose it must be said |

## Campaign design

A generated country is drawn by its seed and an ask (WorldDrawings.Ask): its region's inputs (terrain, people, faith:
DR-473), how many adventures and towns, the standing scenarios, and the debt's chain. The library holds 8 scenarios
(3 adventures, 5 town goings-on) and the standing list 6 more; `WorldAssembler.settle` ranks the fitting ones by their
own ids under the seed and places them.

| Lever | Standing | Evidence | Cost | Risk |
| --- | --- | --- | --- | --- |
| Land, people, faith; origin; opening or none | had (DR-473) | `country`, `origin`, `opening` | none | none |
| **The adventures a country holds** | **built** (OR-12019) | `country.adventures` names up to four scenario ids; settle places them first, in the order chosen, each taking a slot (more slots, if more were chosen); one the country cannot hold is refused with the library's reason (`brood-hollow wants terrain mountain/forest`). Kept in Drawn.country, so a replay, a resumed room and the country beyond draw it the same. capabilities.design.adventures lists each, what it wants and whether it is standing | built | none: the authors' scenarios, placed as the draw places them |
| The hour a life begins | deep (OR-12017) | the clock begins at watch 0 for every module; a start minute shifts them all | an exact ClockShift (doc/design/text-table-design.md) | low |
| Peoples past the region table | deep (OR-12018) | the ancestry-grouped tables lack gnome and halfling groups | each such table a group or fallback; the world gate | low |
| A narrator's premise | cheap (OR-12034) | a ruling's machinery installs a module on a copy; told things are open | a premise of told things only (a rumour, a grudge as `heardOf`), installed at start through the vet | medium: it must stay told |
| Paintings as links | cheap (OR-12028) | Likeness, Scenery and Portraits hold ids | a link per place and person | none |

What the drawing does not allow: an adventure a country is not fit for (its `context`), more than the library holds,
or an adventure written at the table. The library is small, so choosing mostly guarantees and orders what a country
holds (two towns the draw had not chosen replace two it had, in the spec); its reach grows with the library.

## The room

| Lever | Standing | Evidence | Cost |
| --- | --- | --- | --- |
| **The narrator's notes** | **built** | `note` keeps up to 40 private notes of 600 characters with the room, read back in any later conversation; never read by play (they are the narrator's memory, not the world's) | built |
| **Putting a room away** | **built** (OR-12022) | `close_session` (DM, `confirm: true`, a destructive hint to MCP clients) moves the room's file under closed/; it no longer lists, resumes or counts against its tenant's limit | built |
| Listing and reopening closed rooms; deleting for good | cheap (OR-12030) | the file is kept under closed/<id>.<when>.json | a listing and a reopen verb |
| Export and import | cheap (OR-12023) | a room's file and its country by digest (RoomCountries) | one file each way |
| A recap | had | `history` and `teleplay` read the record; the guide says to read history before a recap | none |
| Forking a room at a revision | deep (OR-12036) | a transcript replays by steps (PlaySession.resume); a fork replays a prefix into a new room | a prefix replay and a new room's id; its cost is the replay's time |

## Recommendation

Built now, because each closes a row or opens a lever with no change to the language: what comes due later (the
largest gain in what a ruling can express, at the cost of one rule per ruling), chosen adventures, notes and closing.

Next, by value over cost:

1. A companion makes the check (OR-12032): every ruling today rolls for "the company"; a party's own specialist
   rolling is the most visible missing piece at the table.
2. A contested check (OR-12031): persuasion against the reeve's own wits.
3. A premise of told things (OR-12034): the cheapest campaign-design lever left.
4. Reopening closed rooms, and export and import (OR-12030, OR-12023): what a hosted table needs before players.

Held back: degrees of success (OR-12033) until contests show whether a margin is wanted, and forking (OR-12036)
until a narrator asks for it in play.
