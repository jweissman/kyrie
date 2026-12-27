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
| **A companion makes the check** | **built** (OR-12032) | `check`'s first argument may now be a member, who makes it alone (FieldResolver); a ruling's `by` names them, `help` another, each required awake | built: the check's type widened to `group\|member` | low: the receipt's check names its actor and its dice |
| **A contested check** | **built** (OR-12031) | a ruling's `against` names a group present; its best member's `resists` skill sets the difficulty at 10 and their bonus (the SRD's passive check) | built in the ruling layer: no new resolution, the same one keyed throw | low: the opponent is the world's, read, never written |
| **Degrees of success** | **built** (OR-12033) | a difficulty may keep its `margin` (core.kyr `keptMargin`), set before the act's changes are read; `strong` and `badly` are guarded changes and `Result`/`Otherwise … when` words | built: Kyr's guards and conditional results, no new grammar | low: each degree vetted as its side's, one tally |
| New people or things | refused | `Make` makes places, ways and things, never people (kyr-lang CHANGELOG); a ruling makes nothing (the vet) | — | high: a narrator's invention standing as the world's |
| Rulings in a fight; on a fall, death, system shock | refused | DR-469's guard (PlayAdjudication.admit) | — | the dice's alone |
| **Help and hindrance** | **built** | the dice port's edge: a difficulty's `edge` (core.kyr) throws a second d20 from its own keyed stream, the higher or lower kept (Checks.make); odds read it | built: one measure; a ruling's edge is help less a named hindrance, at most one die | low: a helper must be there and awake |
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

## Making a ruling more real

Asked on 26 December to make adjudication "as powerful and useful and general as possible" (DR-477). A ruling was a
coin with a label: the company's best rolled against one of four difficulties, and either side's changes were written.
What makes a ruling feel real at a table is that *someone* tries, with *someone's* help, against *something* that
resists, and that how well it went matters. Each of those is now the engine's, so authors have it too.

| Piece | Where | What it is |
| --- | --- | --- |
| Who tries | `Resolve check(member, skill, dc)`; a ruling's `by` | the named member's skill alone, not the company's best; required awake; the receipt's check names them |
| Help | a ruling's `help` | another of the company, present and awake: one edge (two dice, the higher kept) |
| Hindrance | a ruling's `hindrance` (why, in words) | one edge against (two dice, the lower kept); help and hindrance cancel |
| Against whom | a ruling's `against` and `resists` | a group present: 10 + its best member's `resists` (perception, insight, any skill); exclusive of `difficulty` |
| How well | a ruling's `strong` and `badly` (`says`, `effects`) | beat by five: more; missed by five or more: worse; each vetted as its side's |
| What the world keeps | `edge(d)`, `keptMargin(d)`, `margin(d)` in core.kyr | measures of a difficulty of the module's own, installed with it; the margin kept before guards and words are read (CommandStages.due) |

The odds shown before a roll (ChoiceWording, `terms.check.odds`) read the same maker and edge, so what is promised is
what is thrown (DR-010). The roll stays one keyed throw per act (DR-013): the second die has a stream of its own, so a
replay is unchanged.

### The calls, each can be taken back

- **Advantage only by help.** A narrator cannot simply grant an edge; it must be another member's help, or a hindrance
  named with why. This keeps the narrator's thumb off the dice (ground rule 3) at the cost of a "the light is good"
  advantage, which would have to be phrased as help.
- **A contest is passive.** The opponent does not roll; their 10 + bonus is the difficulty. An opposed roll would need
  two throws and a tie rule, and reads the same to the player; the cost is that a strong opponent never has a bad day.
- **Degrees at five** (the SRD's "fail by 5 or more"). No third side: a near miss is a failure with milder words. A
  "partial success" would be a third set of changes to vet, and no ask yet needs it.
- **The margin is opt-in** (`keptMargin`), so no authored check pays for it.

### What is still not real, by cost

1. **A premise of told things** (OR-12034): what the company has heard before play begins. Cheapest, and the one a
   narrator designing a campaign asks for first.
2. **The opposition moves** (OR-12035): a narrator bringing an engine clock forward, never writing the move.
3. **Group checks** (OR-12037): the whole company sneaking, half needing to pass. A resolution of its own in the dice
   port, as `check` is for one.
4. **An outcome that sets a clock**: a ruling's effect that starts or hastens a situation's clock, so a failure's
   "they will remember this" is a pace, not a phrase. It wants OR-12035's clock reading first.
5. **People, death and fights** stay refused. A ruling that makes a person makes the narrator an author; one that
   kills or starts a fight takes the dice's place. Both are where "you can fudge anything but death" is held.

### Is this out of dev mode?

No. The rulings are the play service's; who may reach it is another matter. ChatGPT reaches it in developer mode,
through OpenAI's tunnel with a static bearer. A plugin published beyond developer mode is a submission to OpenAI's
plugin directory (developers.openai.com/plugins/deploy/submission) and needs:

- a stable public HTTPS MCP URL (the Fly app gives one; our own domain is better);
- OAuth (`auth.type` `oauth` or `mixed`): "public remote MCP submissions don't support API keys, fixed bearer tokens,
  or nonempty server headers", so the tunnel's bearer is developer mode's alone (hosted-table.md, "Accounts");
- domain verification (`/.well-known/openai-apps-challenge`), and the organisation or individual verified;
- policy pages, review test cases, then the automated scans and review.

A Business or Enterprise workspace's admin may publish a connector to its own members sooner; that is the nearest
step out of developer mode, and still wants OAuth.

## Recommendation

Built on 26 December: what comes due later, chosen adventures, notes and closing (DR-475); then who makes a check,
help and hindrance, contests and degrees (DR-477).

Next, by value over cost:

1. A premise of told things (OR-12034): the cheapest campaign-design lever left.
2. Reopening closed rooms, and export and import (OR-12030, OR-12023): what a hosted table needs before players.
3. OAuth on the hosted table, to leave developer mode (DR-474).
4. Group checks (OR-12037), then the opposition's clock (OR-12035).

Held back: forking (OR-12036) until a narrator asks for it in play.
