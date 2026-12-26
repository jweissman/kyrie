# The record

One line for every row of the registers that is no longer live: closed on its proof, a duplicate, superseded,
bankrupt (the batch of 29 November, doc/architecture/registers.md) or a reference. Each line is the row's id, its words
to twelve, its status (the state word and its date, then the proof spec or where it went), its priority and its
capability, sorted by id. The live rows are the buglist's (doc/architecture/bugs.md) and the feature files' wanted
scenarios (doc/features); nothing live is filed here (test/small/registers-migration: a row filed here is moved by
`bun scripts/features.ts migrate --apply`).

**The full text** of a row is at a tag (the owner, 28 December: "1m sloc markdown is excessive"). The record as it was
until then, with its sections, sources and the compiling notes of 11 November, is
doc/architecture/open-register.md (archived: docs-compact-2026-12-28), and its archive of proved rows is
doc/architecture/register-archive.md (archived: docs-compact-2026-12-28); the buglist's closed rows are in
doc/architecture/bugs.md at the same tag (`git show docs-compact-2026-12-28:doc/architecture/bugs.md`). A row closed
since moves here from the buglist by `bun scripts/register-archive.ts --apply`, once its proof holds and a second
reading or a fortnight has passed; its full text is in git's history at the commit before it moved.

**Read as one with the buglist** (scripts/register-tickets.ts): a line's state, priority and capability are what the
registers' readers take from it (the views, the gate, the pace, the census, an id's uniqueness). The closure lint
(scripts/closure-lint.ts) reads the buglist's closed rows, at closing time: the rows here are not read again.

| id | what | status | pri | capability |
|---|---|---|---|---|
| AB-01 | A killing blow told by the 1 its mark had left, not… | fixed 5d55fbad (test/fight-told-once) | P1 |  |
| AB-02 | Wounds never told; the written "hurt" lines never said | fixed 5d55fbad (Barks.wounded) · 13 Nov: test/small/barks-hurt | P2 |  |
| AB-04 | The CLI and journeys fight a whole fight in one step; a… | fixed (gb, 14 Nov): test/small/fallen-told | P2 |  |
| AB-05 | A dark room does not say that a light is cheap or… | Closed (16 Nov): test/small/dark-told | P2 |  |
| AB-06 | People and bands that move on a clock (Route/Pursuit on a person) | bankrupt (29 Nov) | P2 |  |
| AB-07 | A scenario reading and moving the first town's own people | bankrupt (29 Nov) | P2 |  |
| AB-08 | Band against band; bands that lose members | bankrupt (29 Nov) | P2 |  |
| AB-09 | A calling-specific read of a scene; a check against a crowd | duplicate of RI-03 | P2 |  |
| AB-10 | Topics that change on repeat (98% of the first town's are `once`) | duplicate of R11-02 | P2 |  |
| AB-11 | A scenario's reach beyond its seat (members in other towns and countries) | bankrupt (29 Nov) | P3 |  |
| AB-13 | Specs that choose which standing scenarios a world holds | fixed (E210): test/deep-rivals | P2 |  |
| AB-14 | Declarations that fail late: shared relation names, a new site kind needing… | fixed (19 Nov, mt-7): test/small/intention-lint | P2 |  |
| AI-01 | The thorn long descent fails at choice 62: the first town's shop… | fixed | P2 |  |
| AI-02 | `silent-lord-turns`' "forged remission" fails when rain puts a ford in spate (`Journey.way`… | not reproduced in play (gb, 14 Nov): test/small/ford-in-spate | P2 |  |
| AI-03 | The new specs have no time in test/timings.json (several take 5 to… | superseded: scripts/timings-from-junit.ts | P1 |  |
| AI-04 | The first green is busier: 3 to 4 more people and about 170 to 190 more words… | superseded by T24-05: test/scene-sentence-budget | P1 |  |
| AI-05 | The Bound Howe's lead is held to day 3 so the honest… | decided | P3 |  |
| AP-01 | R9's gate not built: a false-promise corpus from the cold rounds, and… | closed (20 Nov, tribunal): test/small/promises-kept | P1 |  |
| AP-02 | Atlas states (full, faint, dim, silver) as projected engine data, not CSS;… | closed (20 Nov, tribunal): test/small/indicator-condition | P1 |  |
| AP-04 | Distance-sensitive perception: reach only for companionship, and the reach table is code;… | bankrupt (29 Nov) | P2 |  |
| AP-05 | Story-node propagation: a followed undertaking perceived along known places and people; a… | bankrupt (29 Nov) | P2 |  |
| AP-06 | Gregarious (and the Bard's reach) not in the game; the test grants… | duplicate (19 Nov) | P3 |  |
| AP-07 | Key actions one menu deep (slip past the hobs, the Gaffer's ledge,… | fixed (28 Nov): test/small/key-acts-reached | P1 |  |
| AP-09 | The Eye as a deliberate, sustained search with a risk of interruption;… | duplicate of RI-02 | P2 |  |
| AP-10 | "Offer the heel of a loaf" lost its horse's name somewhere in… | not reproduced (closed 16 Nov) | P3 |  |
| AP-12 | Verify the existing character-specific perception in real play (owner's "M20 now" item… | bankrupt (29 Nov) | P2 |  |
| AP-14 | Compound opportunities: one subject, several approaches; no authored opportunity naming its approaches | bankrupt (29 Nov) | P3 |  |
| AP-15 | Presentation reads omniscient truth: a foe's exact HP shown in the dark;… | Fixed, verified (15 Nov): test/small/dark-no-numbers | P2 |  |
| AP-16 | What each member of the company knows; claims two sources tell differently | bankrupt (29 Nov) | P3 |  |
| AP-17 | Ordinary exploration empty: 70 of 80 stretches round Thornhaven hold nothing; meetings… | duplicate of RI-01 | P1 |  |
| AP-19 | A repeatable act never goes dim, played: spent is given only to… | closed (20 Nov, e400a9fde): test/small/repeat-not-dim | P1 |  |
| AR-01 | R1: campaign orchestration in one class; explicit command phases; lifecycle assertions around… | bankrupt (29 Nov) | P2 |  |
| AR-02 | R2: process-global catalog kinds and a serial load queue; per-campaign catalog state;… | closed (27 Nov): test/reference-campaign-isolation | P2 |  |
| AR-03 | R3: cache invalidation by convention across memo layers; cache and load telemetry;… | bankrupt (29 Nov) | P2 |  |
| AR-04 | R4: shared operator and schema structures mutable by convention; deep-freeze in development | duplicate (25 Nov) | P3 |  |
| AR-05 | Remaining text inference in the page: talk roles, reading acts, "too dear",… | closed (1 Dec, ar05-1201): test/small/talk-typed | P1 | layers |
| AR-06 | One exported PlayerHost/PlayerFrame facade; nested PlayerSnapshot vs Screen/Leaf/Glance; PublicChoice lacks availability, exhaustion,… | bankrupt (29 Nov) | P2 |  |
| AR-07 | Opportunity semantics live under src/ui and src/presentation; move them to compiled authored… | bankrupt (29 Nov) | P2 |  |
| AR-08 | ModuleShadow renames by rewriting source text (the parser must mark authored calls… | bankrupt (29 Nov) | P2 |  |
| AR-09 | Plots and prose in TypeScript: settlement, road, deep-site, market and fellows writers;… | bankrupt (29 Nov) | P2 |  |
| AR-10 | Party membership has no public lifecycle; two companion systems; preset-party defaults (a… | bankrupt (29 Nov) | P2 |  |
| AR-11 | Identity carried in id strings (march-stones, provinces, stretches) | duplicate (25 Nov) | P3 |  |
| AR-12 | Hidden registries and central edit points (origins, region generators, title list) | bankrupt (29 Nov) | P3 |  |
| AR-16 | The setting is coupled into the engine (Imbar's planes, calendar, world shape,… | bankrupt (29 Nov) | P3 |  |
| AR-17 | Adding a province re-seeds every generated world | Fixed (17 Nov, round 6): test/small/wild-ranked | P2 |  |
| AR-18 | Lowering discards declared intent (a trace sees generated rules, not event transitions) | bankrupt (29 Nov) | P3 |  |
| AR-19 | One creature pipeline: aliases, corpus verification, variation apart from species, wards and… | bankrupt (29 Nov) | P2 |  |
| AR-21 | One route finder over `connects`: Journey.way, AimLead.way (ignores usability), ExpeditionContract.walk and Itineraries.plan… | fixed (19 Nov, route-1): test/small/one-way-finder | P2 |  |
| AR-22 | The engine imports the page: src/creation/creation-flow.ts and engine-creation.ts import web/reader/creation-rules.ts and words.ts;… | closed (25 Nov): test/small/layers | P3 |  |
| AR-23 | Loose tools: seven per-adventure `scripts/*-transcripts.ts` that `kyrie transcripts` (eddf182c) was built to… (cold play) | fixed (19 Nov) | P3 |  |
| AT-01 | The atlas study's Model A (mission-22/atlas-study/report.md §6.3–6.4; the owner, 18 November: "I… | fixed (18 Nov, atlas-model-a): test/small/blue-truthful | P1 |  |
| AT-02 | The atlas study's smallest experiment (§7), after AT-01, behind one flag, off… | bankrupt (29 Nov) | P2 |  |
| AT-03 | An action's words drawn in its Atlas aspect's colour, where the colour… | fixed (19 Nov): test/small/atlas-words-neutral | P1 |  |
| AT-04 | An Explore menu of far too many rows, paged over several screens,… | fixed (19 Nov): test/small/way-companion | P0 |  |
| AT-05 | A lens's indicator (a companion's, a social opportunity's) with no identifiable row… | fixed (19 Nov, atlas-2 on mt-9): test/small/fold | P0 |  |
| AT-06 | An opportunity suggested at a higher menu level with no clear, accessible… | fixed (19 Nov, atlas-2 on mt-9): test/small/opportunity-support | P0 |  |
| AT-07 | The architecture of opportunities and the Color Atlas, a longer-horizon investigation (the… | met (19 Nov) | P0 |  |
| AT-08 | The first choices present in the first quarter hour (the owner's thought,… | bankrupt (29 Nov) | P2 |  |
| AT-09 | The Color Atlas as a semantic design instrument, and a theory of… | bankrupt (29 Nov) | P2 |  |
| AT-11 | An opportunity the Atlas marks outweighs what it does not (the owner,… | fixed (20 Nov): test/small/atlas-outweighs | P1 |  |
| AT-12 | An aim's lead says nothing bears on it from a room a… | closed (20 Nov, a8195ab15): test/features/world/aim-lead.pin | P1 |  |
| AT-13 | A lead's step named in id grammars that are no offered row's… | closed (20 Nov): test/offer-parity | P1 |  |
| AT-14 | Leads that point at each other (s3-r34's barrow walk, 20 November): in… | closed (20 Nov, e60661ef1): test/features/world/aim-lead.pin | P1 |  |
| AT-15 | On the warned barrow walk the cross-chamber's deeper lead still points into… | closed (20 Nov, 0f33b4fb3): test/features/world/aim-lead.pin | P1 |  |
| AU-01 | A bounded, current authoring trail: entry points, examples, the path to play,… | bankrupt (29 Nov) | P2 |  |
| AU-03 | R8: authoring cost drift; cost lint for unbound parameters, weak conjunctions and… | bankrupt (29 Nov) | P2 |  |
| AU-05 | Kyr talk forms: Says again (120 `_again` topics in Quittance); a Topic… | duplicate of R11-02 | P2 |  |
| AU-07 | People, pursuit and inhabitants: pursuit re-planned each watch; hidden ways; a lasting… | bankrupt (29 Nov) | P2 |  |
| AU-12 | The IF review's holistic Kyr remedies (why/trace, typed transformations, affording observations, occasions,… | bankrupt (29 Nov) | P3 |  |
| AU-13 | Wapshott's Circus needs: a moving place, a shared town, rooms named for… | bankrupt (29 Nov) | P3 |  |
| AU-14 | Authorable effects and spell construction (Kyr can teach a spell, not define… | bankrupt (29 Nov) | P3 |  |
| AU-17 | Not reproduced, kept for re-check: a catalog kind in an Observe; two… | not reproduced (19 Nov) | P3 |  |
| AU-18 | An institution lint: a drawn world's offices and institutions checked as it… | duplicate (19 Nov) | P3 |  |
| AU-19 | `kyrie new <id>` scaffolds over an existing module without a word: `pellam`… | closed (20 Nov): test/author-path | P1 |  |
| AU-20 | A scaffold run rewrites web/bundles.generated.json, a shared generated file, in the author's… | closed (20 Nov): test/author-path | P2 |  |
| AU-21 | `kyrie names` checks surnames only: the choirmistress Ysolde passed though The Book… | closed (20 Nov): test/author-path | P2 |  |
| AU-22 | The scaffold's campaign still names the preset party ("Elen gains …"), which… | closed (20 Nov): test/author-path | P2 |  |
| AU-23 | An author cannot see the player's screen: `preview` serves the page and… | bankrupt (29 Nov) | P3 |  |
| AU-24 | An Ending takes no conditional clauses and rules fire before its epilogue,… | bankrupt (29 Nov) | P2 |  |
| AU-25 | A scene of several movements is a measure and eight gated actions… | bankrupt (29 Nov) | P2 |  |
| AU-26 | A `once` rule that only tells needs a write, or lint calls… | closed (20 Nov): test/author-path | P2 |  |
| AU-27 | A Rule's `once says` order is exact and the parse error for… | closed (20 Nov): test/author-path | P3 |  |
| AU-29 | No way to give a person a part in a performance: who… | bankrupt (29 Nov) | P3 |  |
| AU-30 | Talk takes no time, so a deadline's slack is not felt inside… | bankrupt (29 Nov) | P3 |  |
| AU-31 | An Action cannot say why it is withheld, as a Change can:… | bankrupt (29 Nov) | P2 |  |
| AU-32 | `reach` is greedy: it takes the first closing act and says little… | closed (20 Nov): test/author-path | P2 |  |
| AU-33 | An adventure cannot be placed in the shared world without editing countries.json… | bankrupt (29 Nov) | P2 |  |
| AU-35 | `bin/kyrie names` covers people's names only: canonical relations and queries (`yields`, `trusts`,… | closed (25 Nov): test/small/canonical-names | P2 |  |
| AU-36 | A rule that tells is heard wherever the company is unless anchored… | closed (25 Nov): test/everywhere-lint | P2 |  |
| AU-37 | A fate chain with no case for a variant stops the book… | closed (21 Nov): test/small/fate-chain-lint | P2 |  |
| AU-39 | Journey steps are anchored regular expressions and an alternation (`^To the A | bankrupt (29 Nov) | P3 |  |
| AU-40 | Module-local weighted Deem tables, drawn per play, for talk that should vary… | duplicate (25 Nov) | P2 |  |
| AU-41 | Kyr for people acting together and on a schedule: a `Together` action… | bankrupt (29 Nov) | P3 |  |
| AU-42 | A topic that carries a `Seen`/`Heard` anchor, so its effect can be… | bankrupt (29 Nov) | P3 |  |
| AU-43 | A trace kept from a scratch steps file cannot be played anywhere… | closed (16 Dec, au43-1216): test/small/trace-kept-steps | P2 | forms |
| AU-44 | The Warm Wall's own thin parts, as its author lists them (doc/adventures/the-warm-wall/friction.md (archived: docs-compact-2026-12-28),… | bankrupt (29 Nov) | P3 |  |
| AU-45 | No parameterised acts: eleven gifts to the pot are eleven near-identical `put_*`… | bankrupt (29 Nov) | P2 |  |
| AU-48 | A journey's `=until` with a condition of no arguments written by its… | closed (20 Nov): test/journey-driver | P3 |  |
| AU-53 | A Voice for Hexworth's own thin parts, as its author lists them… | bankrupt (29 Nov) | P3 |  |
| AU-54 | `kyrie suggest`: settings suggested from the paintings no place or adventure uses.… | closed (24 Nov): test/small/suggest | P3 |  |
| AU-55 | Dramatic structure an author can declare and a lint can check: a… | closed (24 Nov): test/small/situations | P2 |  |
| AU-56 | Acts that change nothing that matters: an act whose effects no rule,… | closed (24 Nov): test/small/inert-acts | P2 |  |
| AX-01 | `Geography.distances` is all pairs by a linear scan, about 1.2 s of… | fixed | P1 |  |
| AX-02 | Every generated country's module is seeded alike (`["a1","module","region",""]`), so the same person… | fixed | P1 |  |
| AX-06 | A save is 19 MB, 11 MB of it the compiled module… | duplicate (25 Nov) | P2 |  |
| AX-08 | The kernel is not bounded: the compiler imports the catalog, the parser… | bankrupt (29 Nov): P2, filed 2026-11-18, before 2026-11-22; it fits architecture only by its default capability, and nothing champions it. Was: open · 18 Nov (compile-1): not touched by compile-once-plan.md; its undeclared relation read silently is MT-25's Stage 0, closed (25 Nov) | P2 |  |
| AX-09 | The docs disagree with the code (parse-store's browser claim; "6.5 s warm"… | fixed (17 Nov): web/engine/parse-keep.ts | P2 |  |
| AX-10 | An uninterrupted journey leg in under 5 ms (BRIEF §4): every watch… | duplicate (1 Dec, register-1201) | P1 |  |
| BL-01 | The Go lens's "All 33" list of ways runs off the bottom of the fixed screen and cannot be scrolled by wheel, arrows or Tab; the inn the rail pointed to ("a companion,… | fixed | P0 |  |
| BL-02 | In a fight, Charm Person asks "choose whom, on the field" and… | fixed (gb, 14 Nov): test/small/fight-unusable | P1 |  |
| BL-03 | After the Gaffer's fight the way out ("Out to Broadbridge") is barred… | not reproduced as a dead end (gb, 14 Nov): test/small/cleared-hold-led-out | P1 |  |
| BL-04 | The opening's "Your first goal" card is in the page's text but… | fixed | P1 |  |
| BL-05 | The map's "Around Harewater, 25 places" button closes the map | fixed (gb, 14 Nov): test/route-preview-browser | P1 |  |
| BL-06 | Creation against the character: "A battleaxe in hand" set out with a… | closed (20 Nov, tribunal): test/small/creation-armed | P1 |  |
| BL-07 | "You have no light to see by. A torch or a candle… | fixed | P1 |  |
| BL-08 | Every hob fight forecast as "Ander could fall", every one won unhurt… | fixed | P1 |  |
| BL-09 | Said twice: one sentence under "You know now" and "Noted, further off";… | fixed (16 Nov): test/old-names | P1 |  |
| BL-10 | A bound, crying boy greets the company "Now then! A new face. What can I do for you?"; one greeting… | fixed (16 Nov, evidence pass): test/small/greeting-penned | P1 |  |
| BL-11 | The sister's thread is "seen through" on picking up her cloak-pin without… | duplicate of HP-03 (19 Nov, audit) | P1 |  |
| BL-12 | Creation's trade step is still asked after the kind of life (src/creation/creation-flow.ts,… | closed (29 Nov, map-1129): test/features/interface/commit-grammar.pin | P1 | creation |
| BN-01 | (Was "TB-01 / TB-09 / TB-10".) The terminal, the page and the… | duplicate of TB-01 · 16 Nov | P1 |  |
| BN-02 | (Was a second "OPR-05".) "Follow this" is an act among the glance's… | duplicate of OPR-05 | P2 |  |
| BN-03 | (Was "CF-02 (step 1)".) `_u_rats_slept` is offered only to a member who… | duplicate of CF-02 | P1 |  |
| BN-04 | (Was "PB-15 (decision)".) Follow is not offered while a lens (Who, Go,… | duplicate of PB-15 | P2 |  |
| BO-01 | Wonders nobody can find: 0 of 35 met in 20 unguided walks of a first hour,… | closed (20 Nov, tribunal): test/marvels | P1 |  |
| BO-02 | A journey's land told again word for word: "For an hour the… | fixed (17 Nov): test/small/journey-land-once | P2 |  |
| BO-03 | A search that finds nothing says nothing: 13 searches, 2 found anything, the rest… | fixed (17 Nov): test/small/search-told | P2 |  |
| BO-04 | An hour with no new thing the company can do: the shared verbs gained are the rules surfacing in the first town (haggle, buy,… | closed (20 Nov, tribunal): test/lesson-successor | P1 |  |
| BO-08 | Morning told the same every morning: "The sky greys, then lightens. It… | fixed (18 Nov): test/small/mornings-told | P2 |  |
| BO-09 | A rule's line every morning: "From the east point the bell begins…"… | fixed (18 Nov): test/small/rule-words | P3 |  |
| BO-10 | Asking again gives the same answer word for word (Honoria's tea-shop, Hulda's… | fixed (18 Nov): test/small/answers-again | P2 |  |
| BP-01 | A foregone fight ("easily won") is six rounds of clerical clicking: offered… | fixed | P0 |  |
| BP-02 | A fight's telling contradicts itself ("for 9", then "takes 1") and garnishes… | fixed (19 Nov): test/fight-told-once | P1 |  |
| BP-03 | Raw arithmetic beside the prose ("1 on the die, needing 11"): odds… | decided 16 Nov (ruling 1) | P1 |  |
| BP-04 | Warnings the world does not keep (a band that "will not wait" lets the company walk past) · Fixed (the lead, 15 Nov night): the blind playtest's rat… | fixed | P1 |  |
| BP-05 | The starting premise is not pursuable (Greyhold on the map, unroutable; "Enter… | done | P0 |  |
| BP-06 | A distinctive act is acknowledged, not dramatized (the thief's lock "hangs open on its hasp"): a sentence… | fixed (17 Nov): test/small/feat-told | P1 |  |
| BP-07 | The first undertown is stocked, not inhabited (rats, beetles, a centipede, a… | closed (20 Nov): test/small/undertown-inhabited | P1 |  |
| BP-08 | Classificatory labels on the visible page ("to learn", "to gain", "worth a look", "for you", "by the rules", "In play, by the rules"): off the page, kept for screen readers and the colourless… | fixed | P1 |  |
| BP-09 | Press-and-hold to choose a creation card read as the game ignoring the… | superseded (16 Nov) | P0 |  |
| BX-01 | The setting/framework boundary: can another setting define and execute its own game… | bankrupt (29 Nov) | P2 |  |
| BX-02 | The shared rules cannot be taken in part: a world of its… | closed (27 Nov): test/rule-packages | P1 |  |
| C1 | One repeatable unit of play (evidence → plan → resistance → consequence… | reference: lives in FH-01; forward design | — |  |
| C2 | The atlas over-classifies: known, suspected, uninterpreted | reference: lives in forward design A; atlas synthesis | — |  |
| C3 | Character perception must not become class-gated content | reference: lives in R7-02; forward design A | — |  |
| C4 | Approaches from ordinary acts, not isolated commands; a situation checklist | reference: lives in AP-07; forward design (situations) | — |  |
| C5 | Origins create obligation before curiosity | reference: lives in adventure-to-career §1 | — |  |
| C6 | Background revelation bounded, triggered, permanent | reference: lives in adventure-to-career §3 | — |  |
| C7 | Companions as equipment; the protagonist made irrelevant by a warrior | reference: lives in R7-02, CB-02 | — |  |
| C8 | Combat dramatically thin: objectives, pressure, interruptible intentions | reference: lives in CB-02, CB-06, CB-08, R7-02 | — |  |
| C9 | Forecasts as bounded reasoning with causes, calibrated | reference: lives in CB-02 (E14, E110), E139 | — |  |
| C10 | Consequence proportional to prominence | reference: lives in US-02, E111, E118 | — |  |
| C11 | Rewards that enlarge play: means, access, standing, understanding, attachment | reference: lives in US-02 | — |  |
| C12 | Busy rather than alive: relevant agency only | reference: lives in forward design notes (institutional plans) | — |  |
| C13 | Causal dossiers before generated mysteries | reference: lives in forward design notes | — |  |
| C14 | Tonal centres per situation | reference: lives in NP-01, NP-04 | — |  |
| CB-01 | First-hour fights trivial: challenge rated 1–2 in every round, most players lost… | closed (24 Nov): test/features/conflict/fights-cost.pin | P1 |  |
| CB-02 | The fight's reckoning is unreliable: hobs reckoned "hard" never hit (level-one trial… | closed (20 Nov, tribunal): test/small/forecast-honest | P1 |  |
| CB-03 | A lone first-level mage meets 11 of the 14 first-hour bands as… | closed (20 Nov): test/weir-mage-odds | P1 |  |
| CB-04 | Placed road troubles kill any lone novice who stands and fights, a… | decided (16 Nov) | P1 |  |
| CB-05 | A failed check is free to retry; there is no `Resolve …… | closed (20 Nov, tribunal): test/small/check-once | P1 |  |
| CB-07 | Sleep/stun traps drop the company into the warned barrow-dead's room: lying still… | Fixed (E147, test/sleep-warned) | P1 |  |
| CB-08 | Danger thin in ordinary exploration: the silver walker meets one fight in… | duplicate of CB-01 | P1 |  |
| CB-09 | A bare Take in a warned room can start the fight, and… | fixed (19 Nov, audit) | P3 |  |
| CB-10 | Antidote on a poisoned hireling "to no effect" | Fixed (11 Nov night, E137): test/antidote | P2 |  |
| CB-12 | Fight bar seen only in the CI tour; the target-chips row did… | superseded (19 Nov, audit): test/fight-geometry-browser | P2 |  |
| CB-13 | Odds hidden until after committing; techniques (Second Wind) say nothing | Closed (16 Nov, checked): test/fighting-odds | P2 |  |
| CB-14 | A venomous bite has two chances to poison (the damage-triggered save plus… | fixed · 11 Nov: test/one-venom | P3 |  |
| CB-17 | Long fights with nothing to settle them; no morale or surrender | Closed by design (16 Nov): test/rout | P3 |  |
| CB-18 | A won fight kills and never routs, so Pleads never fires | Closed by design (16 Nov): test/rout | P2 |  |
| CB-19 | Climax without weight: XP comes fast, traps are named before found and… | closed (1 Dec, register-1201): test/trap-answer | P2 | fights |
| CB-20 | Balance instruments: an arena, ability "pawn" tournaments, party gauntlets, combat from a… | bankrupt (29 Nov) | P2 |  |
| CB-21 | Challenge table measured against a warrior with the dice as they fell;… | duplicate (19 Nov) | P3 |  |
| CB-22 | Economy: one delve's coin makes every field cost trivial; no field, expedition… | duplicate (20 Nov) | P2 |  |
| CB-23 | OSR mechanics beyond breath and saves (regeneration, monster spells); spell resistance; hit… | bankrupt (29 Nov) | P2 |  |
| CB-25 | Incapacitated/dead states, carrying the fallen; a six-second round shared with the world… | bankrupt (29 Nov) | P3 |  |
| CB-26 | Combat has exactly two teams | bankrupt (29 Nov) | P3 |  |
| CB-29 | A Topic cannot carry a check (Kyr.ohm:141, Topic has no Resolve), so… | duplicate (25 Nov) | P2 |  |
| CB-30 | The weir route end to end not played as one spec: the… | closed (21 Nov): test/weir-route | P1 |  |
| CB-31 | The 14 first-hour bands not reckoned again for the weir route's mage:… | closed (24 Nov): test/weir-mage-bands | P1 |  |
| CB-32 | Lone thieves losing standing fights out of town, unmeasured on any route:… | closed (24 Nov): test/lone-thief-bands | P1 |  |
| CF-01 | The invariant: every authored action that changes the world by magic resolves… | duplicate of CF-05 (20 Nov, tribunal) | P1 |  |
| CF-02 | The undertown's `_u_rats_slept` ("a mage's charm, not the Sleep spell") and `_u_brood_spelled`… | fixed (16 Nov): test/small/casting-audit | P1 |  |
| CF-03 | The shared invocation route cannot take a band: `Resolve invoke(ability, caster, target)`… | fixed (16 Nov): test/small/sleep-band | P1 |  |
| CF-04 | Firebomb and ratsbane actions (`_u_nest_burned`, `_u_brood_burned`, `_u_spiders_burned`, `_u_rats_baited`): the item is named… | duplicate (25 Nov) | P2 |  |
| CL-01 | Cold play 1 (cold-1, human mage, terminal, 6/10): positive on the world… | fixed (28 Nov): test/small/cold-one-heard | P1 |  |
| CL-02 | Cold play 2 (iscoed drove, human warrior, the runner, 6/10): positive on… | duplicate of CL-06, CL-07, CL-09, CL-10, CL-11 (19 Nov, audit) | P1 |  |
| CL-03 | The golden route's proof beat breaks: on return to the customs-house the… (cold play) | fixed (17 Nov, the world agent): test/iscoed-cold-two | P0 |  |
| CL-04 | The aim's next act sits in rest while the four lead elsewhere… (cold play) | fixed (18 Nov): test/iscoed-cold-two | P0 |  |
| CL-05 | A label says one act and its id does another: "Talk to… (cold play) | fixed (18 Nov): test/small/runner-labels | P0 |  |
| CL-06 | Money unseen: what is paid and received is not said, and there… (cold play) | closed (20 Nov, tribunal): test/iscoed-cold-five | P1 |  |
| CL-07 | The rest is a wall: 70–120 items, 30+ asks about far places,… (cold play) | closed (20 Nov, tribunal): test/runner-talks | P1 |  |
| CL-08 | Warrior play: about 12 of 16 swings missed, five against two 1-HP… (cold play) | fixed: test/as-rolled | P1 |  |
| CL-09 | The world forgets: Kynes eyes a crown sold, the factor greets as… (cold play) | closed (20 Nov): test/crown-sold | P2 |  |
| CL-10 | Holyking's end: the crown lifted without a word, led pointing deeper afterwards,… (cold play) | closed (20 Nov, tribunal): test/small/word-failed-told | P1 |  |
| CL-11 | Small: "follow 1" hint refused; fight text contradictions and a frozen turn;… (cold play) | fixed (19 Nov, burn-5): test/small/one-calendar | P2 |  |
| CL-12 | A take starts a fight unwarned: in the sealed vault "Collect a… (cold play) | fixed (18 Nov): test/small/warned-take | P0 |  |
| CL-13 | The vault's keeper undescribed ("The keeper of the vault is here."); the… (cold play) | fixed: test/small/creature-presence | P1 |  |
| CL-14 | No potion offered in a fight: healing potions and the antidote carried,… (cold play) | fixed (18 Nov): test/small/fight-draught | P0 |  |
| CL-15 | The runner's changed lists 68 canTrain(…) facts after one act, breathe_fire and… (cold play) | fixed (18 Nov): test/small/runner-changed | P1 |  |
| CL-16 | The trap mark promises nothing that comes: "Search here" in the nest… (cold play) | fixed (18 Nov): test/small/light-left | P1 |  |
| CL-17 | Fight and care prose: "Wenna winces, and still look round" alone; "Leif… (cold play) | fixed (18 Nov): test/small/every-blow-told | P1 |  |
| CL-18 | A search said twice over: "Nothing is put away or hidden here.… (cold play) | fixed (18 Nov): test/objects | P2 |  |
| CL-19 | Two destinations told by the same route words from the tower (the… (cold play) | fixed (18 Nov): test/vantage | P2 |  |
| CL-20 | The churchyard job paid while its dead still stand in the charnel… (cold play) | fixed (18 Nov) | P1 |  |
| CL-21 | An act refused with no reason: talk_to the boy in the taproom… (cold play) | fixed (18 Nov) | P1 |  |
| CL-22 | Tone: right after the solemn reckoning, "Leif grins before you have said… (cold play) | fixed (18 Nov): test/small/owed-borne | P2 |  |
| CL-23 | Carlin's topics call her "they" ("the road they came by") though her… (cold play) | fixed (18 Nov) | P2 |  |
| CL-24 | Healing's price not in its label (take_healing cost 2 coin unsaid) (cold… (cold play) | fixed (18 Nov): test/small/healing-priced | P2 |  |
| CL-25 | The four do not lead with the pursuit: the very question come… (cold play) | fixed (18 Nov): test/iscoed-cold-three | P1 |  |
| CL-26 | The opening never says who the company is: Owain turns out to… (cold play) | fixed (18 Nov): test/iscoed-cold-three | P1 |  |
| CL-27 | The drove's clues contradict: Mardle shows the tally-book line, then the even-chance… (cold play) | fixed (18 Nov) | P1 |  |
| CL-28 | A clue after the fact: the innkeeper's lodger with grave-dirt on his… (cold play) | fixed (18 Nov) | P1 |  |
| CL-29 | Two tally-sticks in one town: Bran's (origins/drove/origin.kyr) and the dead man's in… (cold play) | fixed (18 Nov): test/neighbours | P2 |  |
| CL-30 | The churchyard's pay says "and who raised them" on the talked-down path,… (cold play) | fixed (18 Nov) | P2 |  |
| CL-31 | A telling has no reason to be led with: "Tell the reeve… (cold play) | closed (1 Dec, cl31-1201): test/features/choice/a-telling-moves.pin | P1 | dungeons |
| CL-32 | The world does not answer the company's deeds (cold play 5, its… | closed (21 Nov): test/drove-answers | P1 |  |
| CL-33 | The offer is a wall where the act that matters is unmarked… (cold play) | closed (21 Nov): test/cl33-four-browser | P1 |  |
| CL-34 | Gold goes stale or loops (cold play 5): the undertaking points out… | fixed (19 Nov): test/riddle-focus | P1 |  |
| CL-35 | Notices and aims say what was not so (cold play 5): reading… | fixed (18 Nov): test/iscoed-cold-five | P2 |  |
| CL-36 | Talk out of step with what has passed (cold play 5): "'I… | fixed (19 Nov, burn-5): test/small/key-in-hand | P2 |  |
| CL-37 | A fight told wrong (cold play 5): foes named twice at once… | closed (9 Dec, defects-1221): test/small/named-once | P2 | dungeons |
| CL-38 | Spells and light unsaid (cold play 5): a Light ran out with… | fixed (18 Nov): test/small/dark-need | P2 |  |
| CL-39 | Prose against the state (cold play 5): "Nothing is put away or… | fixed (19 Nov, burn-5): test/iscoed-cold-five | P2 |  |
| CL-40 | Prices against the world (cold play 5): "Buy a dandelion for Ilse… | fixed (18 Nov): test/iscoed-cold-five | P2 |  |
| CL-41 | The scholar's arrival never says who the company is to the place:… (cold play) | fixed (18 Nov): data/origins/weir/origin.kyr | P2 |  |
| CL-42 | A scene does not say in its own prose, the first time… (cold play) | fixed (18 Nov): test/iscoed-cold-four | P1 |  |
| CL-43 | The chest of the three bosses refuses its own clue: the frieze… (cold play) | fixed (18 Nov): test/small/deep-order | P0 |  |
| CL-44 | The king lets his crown be lifted and the company walk out:… (cold play) | fixed (18 Nov): test/iscoed-cold-four | P1 |  |
| CL-45 | Aims arrive from nowhere and give their answers away (cold play 4):… | fixed (19 Nov): test/iscoed-cold-four | P1 |  |
| CL-46 | Threads dropped (cold play 4): Bran says "Sell, drink, go home" and… | closed (20 Nov): test/crown-sold | P2 |  |
| CL-47 | Said twice or said wrong (cold play 4): Owain's whole speech again… | fixed (19 Nov, burn-5): test/small/one-calendar | P2 |  |
| CL-48 | A fight told against itself (cold play 4): "Ghoul 1 is caught… | fixed (18 Nov): test/iscoed-cold-four | P2 |  |
| CL-49 | In a talk the four stay on other things (cold play 4,… | fixed (19 Nov, burn-5): test/iscoed-cold-four | P2 |  |
| CL-51 | A fight the one who plays had no turn in told only… (cold play) | fixed (18 Nov): test/iscoed-cold-six | P0 |  |
| CL-52 | A deadly fight offered as the four's first row with only a… (cold play) | fixed (18 Nov): test/iscoed-cold-six-vault | P0 |  |
| CL-53 | Death ends the runner's game with nothing to do (cold play 6,… | closed (25 Nov): test/terminal-again | P1 |  |
| CL-54 | Talk that says nothing or takes two steps (cold play 6, its… | fixed (18 Nov, burn-2): test/small/spoken-deed | P1 |  |
| CL-55 | Words in the wrong order or the wrong case (cold play 6,… | fixed (18 Nov, burn-2): test/iscoed-cold-six | P2 |  |
| CL-56 | Threads with no aim or no act (cold play 6, its 16–19):… | fixed (18 Nov, burn-2): test/iscoed-cold-six | P1 |  |
| CL-57 | A thing that needs seeing offered without light (cold play 6): in… | fixed (18 Nov, burn-3): test/iscoed-cold-six | P2 |  |
| CL-58 | Camping on the road ambushed with nothing said of the danger first… (cold play) | fixed (19 Nov, burn-5): test/play-structure | P1 |  |
| CL-59 | "Press on to the end" took a ten-hit-point cleric to death in… (cold play) | fixed (19 Nov): test/small/runner | P1 |  |
| CL-60 | A fight's roll-call names both sides in one line (cold play 7,… | fixed (19 Nov) | P2 |  |
| CL-61 | The death screen's changes a wall of "- brings / + relieves"… (cold play) | fixed (19 Nov): scripts/cold-play/show.py | P2 |  |
| CL-62 | A lantern sold that is never offered as a light (S3-0, 20… | closed (20 Nov, 7c37140ae): test/small/lantern-lit | P1 |  |
| CL-65 | With the crown's aim followed ("Bring the crown of the first king… | closed (20 Nov, e60661ef1): test/features/world/aim-lead.pin | P1 |  |
| CL-66 | The page shows no purse in play: Stage.Me (coin, rations) is drawn… | closed (20 Nov, e1f8dc262): test/small/purse-shown | P1 |  |
| CL-67 | Within one person's talk the asks about far places stand one by… | closed (24 Nov): test/runner-talks | P1 |  |
| CN-01 | Look/Things, People and Places/Explore open as pages: a lens should rerank up to four promoted actions within the one resting scene, take no world time, and keep the rest a predictable expansion beneath Fixed: with CN-08 the whole path is shown in play (test/interior-walk-browser), on main d148ee97 (Was: partly: the page half on main (lenses in the resting column, 2b18f6ca, merged 5345ccb0); the engine's Lens contract held by `small/lenses`; open until CN-08 shows the whole path in play · From T24-03: a place's tile goes there as a portrait opens talk,… | fixed | P0 |  |
| CN-02 | Inside a building the world map opens, with a confusing Back and… | fixed | P0 |  |
| CN-03 | In an enclosed site the Map control should be a local compass:… | fixed | P1 |  |
| CN-04 | World actions drawn in unrelated treatments: raw text links and old buttons on the resting scene and the Wait page; a census of every surface (scene, lenses, talk, look, search, wait, local ways, Pack, things, fight)… | fixed | P0 |  |
| CN-05 | Wait is its own page: a compact time lens (wait a little, watch, listen, rest, wait for something) whose opening… | fixed | P1 |  |
| CN-06 | Combat: legacy controls beside the new; the highlighted menu becomes a horizontal… | fixed for desktop and tablet: test/fight-geometry-browser | P0 |  |
| CN-07 | Personhood drawn with a pink pip close to coral: people need no opportunity colour; atlas colours only for grounded opportunities (knowledge, recruitment…); gold… | fixed: test/small/person-aspects | P1 |  |
| CN-08 | One end-to-end interior scenario shown in the page on desktop and iPad: lens switching, promoted actions, looking at a thing, talking, the way out, back to the town, a fight… | fixed | P0 |  |
| CN-09 | A page with one choice and no stakes drawn as a webapp button ("Go on" after the road… | superseded (16 Nov night) | P1 |  |
| CN-10 | Creation asked for the specific trade within its kind: ask the kind… | duplicate of TB-09 | P1 |  |
| CN-11 | The Encyclopedia as one surface of parchment and ink: its type, rules… | fixed (19 Nov, verified): test/encyclopedia-browser | P2 |  |
| CO-01 | The chosen reason completed off-stage: a hired scholar's one answer set the Marblehollow inscription "read and set down", and the priestess paid it as seen through, with the place never visited. The reason completes only by the player's own act at the place it names; elsewhere it gathers clues… | fixed | P0 |  |
| CO-02 | The sister's trail ("look there, just inside" Darkgate) ends with nothing there:… | fixed | P0 |  |
| CO-04 | The world contradicts itself: a summer temple painted under "snowy"; one inscription spelled two ways (MARMORISCAVUS / MARMORISCAW); a flute pale wood, then a split reed, then playing; "I did not know he was still living" of a namesake standing in the room; an ice elemental with a fire portrait · 14 Nov: the inscription spelled two ways is fixed at its root (a work's old name had been the folk's worn-down form over its way in and the makers' own on its lintel: LAPISTUMUL / LAPISTUMULO; Site.work.made now carries the makers' name), held across a1 and thorn by test/inscriptions-spelled-once, a lint of every capitalised name in the drawn country (mutation-checked). The snowy temple's painting is fixed; the namesake fixed (the order's letter is in 'the old Prior's hand', a title… | fixed | P1 |  |
| CO-05 | A monster told dead ("5 was all it had left") returns with 1 HP and fights… | fixed | P1 |  |
| CO-06 | The death screen says the country goes on, then "Begin again in… | fixed | P1 |  |
| CO-07 | Things that look answerable are not: the road pedlar ("someone is here")… | fixed | P1 |  |
| CO-08 | The reason's own topic is the last of an innkeeper's nineteen ("Ask… | fixed | P1 |  |
| CO-09 | Travel: "No way known" offers only the town's places; on leaving a… | closed (20 Nov, tribunal): test/map-set-out | P1 |  |
| CO-10 | Mechanics in the prose: "gains inspired for 3h", "2 true damage", "under migraine", "You collect a garnet for Hild", raw `*habit*` asterisks in the Story. The engine's side is partly done: a condition's beginning and ending are told from data/voice/conditions.json where the condition has no words of its own (167 of the 184 without them: all but the planes' and the laws' states, whose words belong with the grand tour), and "true" damage is no longer named (test/small/conditions-told). Raw asterisks closed (16 Nov): Typography.curl drops a stress mark and keeps the word on every surface that does not set stress apart (talk,… | fixed (17 Nov) | P1 |  |
| CO-11 | Generated names that break the register: "Hollywood", "Peahgiba", "Lent" | fixed (19 Nov, burn-5): test/place-names | P2 |  |
| CO-12 | A torch or candle burnt out in one search · Diagnosed (the lead, 15 Nov): not the durations (a torch burns about an hour,… | fixed | P2 |  |
| CO-13 | The paintings' seen words are too thin for the fit rules to… | fixed | P1 |  |
| CO-14 | A named band is told by its kind and number in a fight:… | fixed | P1 |  |
| CO-15 | The promise-contract check M20's retrospective recommended, never built: whatever a screen shows… | fixed | P1 |  |
| CO-16 | Gratitude changes words but never a price or a service anywhere in the rules (the remembered-favour pin, playability line: `grateful` exists and the undertown now asserts it, but no shared rule reads it). One small shared rule (a grateful seller asks less; a grateful host lodges free) would make every favour remembered in play, not only in talk… | fixed | P1 |  |
| CO-17 | The prose promises a world the game does not hold (the owner,… | closed (20 Nov): test/named-held | P1 |  |
| CO-18 | Gardens are chosen by habitat alone, so a northern fishing town grows bamboo, cinnamon and amaranth (the prose… | fixed | P1 |  |
| CO-19 | The lexicon is of trades: a concrete thing (a well, a bench,… | duplicate (29 Nov, map-1129) | P1 | narration |
| CP-01 | Paintings that contradict their text (cathedral for a toll-hall, flooded "dry" cave,… | duplicate of OA-13 | P2 |  |
| CP-02 | Paintings the first hour lacks (toll-house hall and counting-house, a warehouse, a… | bankrupt (29 Nov) | P3 |  |
| CP-07 | Items: per-item depth; most magic items, charges, treasure by tier; content inventory… | bankrupt (29 Nov) | P3 |  |
| CP-08 | Generated people thin; settlements texture before drama; two settlements should differ; operational… | bankrupt (29 Nov) | P2 |  |
| CP-09 | Natural history: geology beyond formations; herb-lore or woodcraft telling plants apart ("What… | bankrupt (29 Nov) | P3 |  |
| CP-12 | A stately-home murder mystery as a systems test | bankrupt (29 Nov) | P3 |  |
| CP-14 | The wagoner's ask answerable from the talk, not only from the cart under Look… (every road… | closed (19 Nov) | P3 |  |
| CP-16 | Long aspirations: the Star-Readers' sky, a world that changes on its own,… | bankrupt (29 Nov) | P3 |  |
| CP-17 | Encyclopedia: modules cannot add entries; geography, histories and institutions thin; kept apart… | bankrupt (29 Nov) | P3 |  |
| CP-18 | No danger on the representative route (S3-0, 20 November: the warrior's drove… | closed (20 Nov): test/gate-well-conger | P1 |  |
| CP-20 | Paintings against the world's sky (BRIEF §3.4, "do not depict a sunny… | closed (23 Nov, scenes-1123): test/features/world/the-sky-in-the-painting.pin | P1 |  |
| CR-02 | Two cities of Seven Towers: Gosse's Company builds its own "Dun Rierdan"… | bankrupt (29 Nov) | P2 |  |
| CR-03 | Creation asked who one is after what one did: a man could… | fixed (19 Nov): test/small/creation-ways | P1 |  |
| DC-01 | The handoff is a draft: §4 is empty, and the register is… | fixed · 12 Nov | P1 |  |
| DC-02 | The 74 UNT gap rows were never entered into any mission register,… | fixed | P2 |  |
| DC-03 | R10: a drift review at each closure; a current-invariants appendix; doc freshness… | bankrupt (29 Nov) | P3 |  |
| DC-04 | Undocumented facts: the country marker is unique across provinces; a topic can… | closed (19 Nov) | P3 |  |
| DC-05 | Fixed rows never re-proved after redesigns (PT-09, PRE-03, PT-42, NAV-12, M17's UI… | bankrupt (29 Nov) | P3 |  |
| DC-06 | The builder edited twelve authors' adventures with no notice in their own… | bankrupt (29 Nov) | P3 |  |
| DC-07 | The Living Design Atlas reconciled with the Aesthetic Doctrine, superseded design documents… | bankrupt (29 Nov) | P3 |  |
| DC-08 | inherited.md cannot be regenerated from its sources (the closure table is not… | bankrupt (29 Nov) | P3 |  |
| DN-01 | One turn, one beat in a fight, and three beats at its… | closed (20 Nov, tribunal): test/small/fight-told-once | P1 |  |
| DN-02 | A transition composer above the scene budget: harm or interruption first, then… | bankrupt (29 Nov) | P2 |  |
| DN-04 | Remote clock prose is told only if witnessed: chapter curtains and attended… | duplicate of NP-02 (19 Nov, audit) | P2 |  |
| DN-06 | The owner on the writing: "abhorrent" ("garlands of whatever is in flower",… | duplicate of DN-03, DN-05, OB-13 and FH-01 (19 Nov, audit) | P0 |  |
| DN-07 | Ids in the words: a person's role that names another of their… | fixed (19 Nov, burn-6): test/pans-shared | P2 |  |
| EX-01 | Sample the 292 turns and class them: navigational confusion, repeated rooms, unreachable… | done | P1 |  |
| EX-02 | Three things told apart in the authoritative projection: known progress on the… | done | P1 |  |
| EX-03 | The one exception: an aim that asks to explore or survey an… | fixed (17 Nov, round 7): test/small/aim-lead | P1 |  |
| EX-04 | A small regression: a walker entering the aim's site tells unvisited ways… | done | P1 |  |
| FF-01 | Time and absence matter: something in the undertown moves on without the company, and a returning player finds… | bankrupt (29 Nov) | P2 |  |
| FF-02 | Knowledge enables better decisions: a fact learned above opens a better way… | fixed in the laboratory (16 Nov, evidence pass): test/small/laboratory-knowing | P1 |  |
| FF-03 | Retreat can be satisfying: going back up keeps what was learned, and… | bankrupt (29 Nov) | P2 |  |
| FF-04 | Two materially different solutions genuinely work (force and craft), both paid, and… | fixed in the laboratory (16 Nov, evidence pass): test/small/laboratory-paths | P1 |  |
| FF-06 | Consequences create the next undertaking, in the world's own words | fixed in the laboratory (16 Nov, evidence pass): test/small/laboratory-paths | P1 |  |
| FF-07 | A dead character becomes part of the continuing country: the cairn, the pack… | duplicate (19 Nov) | P2 |  |
| FH-02 | Round 7 cold play on the deployed build not run; handoff §4… | fixed · 11 Nov | P0 |  |
| FH-03 | Opening thin on replay: origin errands lose momentum. Owner directs a dense… | duplicate of CO-03 (19 Nov, audit) | P1 |  |
| FH-05 | Aims pile up (9–10 on day 1), a 27-rumour list, finished things… | closed (20 Nov, tribunal): test/notice-spent | P1 |  |
| FH-06 | Go… from the first place lists five places and not the town;… | not reproduced (19 Nov, re-checked): test/go-sheet-aims | P1 |  |
| FH-07 | The landing's column still runs past the fold with the new aims | closed (29 Nov, monoclean-1129): test/landing-fold-browser | P1 | scene-acts |
| FH-08 | The town's threads not tied (the inn names Seolforfyrd without the hobs) | closed (20 Nov): test/features/world/threads-tied.pin | P1 |  |
| FH-09 | Warrior led to wrench off the corn-store hasp whose key Tuck holds; who unlocks the corn-store is hard to find | fixed (19 Nov, verified): test/small/key-in-hand | P2 |  |
| FH-10 | Creation: the weapon screen's labels are still open | superseded (19 Nov): test/small/creation-armed | P2 |  |
| FH-11 | Bless picked at creation was not among the prepared spells; Mage Armor… | Fixed (15 Nov, OP-05): test/small/mage-casts | P2 |  |
| FH-14 | The pack omits lit lights and oil; waiting does not heal and… | closed (1 Dec, register-1201): test/small/wait-mends | P2 | lodging |
| FH-15 | Talk is topics, not an exchange: the first hour's three or four… | duplicate of R11-02 | P1 |  |
| FH-16 | Topics reorder after every question; key threads hidden under "Something else…", which… | fixed (19 Nov, verified): test/talk-focus | P2 |  |
| FH-17 | Nobody but family can be asked about the main story; greetings copied… | duplicate of R11-02 | P1 |  |
| FH-18 | Generated talk does not know a calling (no fence for a thief,… | duplicate (19 Nov) | P2 |  |
| FH-20 | Nothing can be given: the Gaffer's "pretty", the necromancer's book to Indira,… | closed (9 Dec, defects-1226): test/small/given-what-is-wanted | P2 | markets |
| FH-21 | A talker's gifts (Charm Person, Charisma 21) never matter in talk; no… | duplicate of RI-03 | P2 |  |
| FH-23 | Automation skips the prologue; cold rounds must use `&opening` | decided (16 Nov) | P3 |  |
| FH-24 | a1's inn naming Seolforfyrd without the hobs; the wider remedy is §58's… | closed (24 Nov): test/inn-count-held | P1 |  |
| FH-25 | The Notes still carry what is over, and day 1's load is… (cold play) | closed (24 Nov): test/small/knowledge | P1 |  |
| FM-01 | A: during ancestry selection the whole page faded out and flashed back;… | closed (24 Nov): test/creation-root-steady-browser | P1 |  |
| FM-02 | B: all twelve birth signs at once (a fixed-set instrument's explicit exception… | closed (20 Nov, tribunal): test/sign-zoom-browser | P1 |  |
| FM-03 | C: the roadside vignettes intelligible before the choice: who, what is at… | fixed (28 Nov): test/small/road-meeting-words | P1 |  |
| FM-04 | D: after a consequential act, one fictional account: no heading over it,… | closed (20 Nov, tribunal): test/aim-continuation | P1 |  |
| FM-05 | E: the lens rail shows which lens is focused; a companion/person pip… | fixed (19 Nov, audit): test/small/companion-sensed | P1 |  |
| FM-06 | Ways worded alike in one offer ("Take the way across country to… | fixed | P2 |  |
| FM-07 | An opener's label without its subject ("Make much of" for three animals;… | fixed (18 Nov) | P2 |  |
| FM-09 | After a consequential act: a semantic assertion that green marks only a… | bankrupt (29 Nov) | P2 |  |
| GR-01 | Two rows in gold at once on the way home (S3-0's mage,… | closed (20 Nov, s3-run): test/golden-road-home | P1 |  |
| GR-02 | A journey that stops short says nothing of why (S3-0: s3-0/warrior step… | closed (20 Nov, s3-run): test/golden-road-home | P1 |  |
| GR-03 | The followed aim leads nowhere one room from the way out (S3-0,… | closed (20 Nov, s3-run): test/golden-road-home | P1 |  |
| GR-04 | The dead conger said to be feeding (S3-0, s3-0/warrior step 46): after… | closed (20 Nov, s3-run): test/gate-well-conger | P1 |  |
| GR-05 | A foe's arrival told after the fight is won (S3-0, s3-0/warrior step… | closed (20 Nov, s3-run): test/gate-well-conger | P2 |  |
| GR-06 | One arrival says both night and midday (S3-0, s3-0/warrior step 52, 10:27… | closed (20 Nov, s3-run): test/small/tie-words-timeless | P2 |  |
| GR-07 | A place passed through on a journey told as if stood in… | closed (20 Nov, s3-run): test/golden-road-home | P2 |  |
| GR-10 | "Ilse gains 1 Lantern" (S3-0, s3-0/mage step 48): a count and a… | closed (20 Nov): test/small/gain-told | P3 |  |
| GR-11 | A need of an aim not followed in the status on arriving… | closed (20 Nov): test/golden-road-home | P3 |  |
| GR-15 | A way's row says where it goes and the company is put… (cold play) | closed (9 Dec, defects-1226): test/small/promise-corpus | P2 | gold-thread |
| GR-16 | "Tend Aldith" at Holgar's said only "Holgar claps you on the shoulder.… (cold play) | closed (20 Nov, cold9-fix): test/small/kind-used | P1 |  |
| GR-17 | Fight prose against its numbers (cold play 9, T38, T48, T64): "it… | closed (20 Nov, cold9-fix): test/fight-status-told | P2 |  |
| GR-18 | Owain "is carrying water to them a bucket at a time" after… (cold play) | closed (20 Nov, cold9-fix): data/goings-on/iscoed-drove/situation.kyr | P2 |  |
| GR-19 | "You take your time over it, by feel" when the tinker's daughter… (cold play) | closed (20 Nov, cold9-fix): test/small/feat-told | P2 |  |
| GR-20 | "Call Mardle out to the reeve, and say what you found before… (cold play) | closed (20 Nov, cold9-fix): test/drove-reeve | P2 |  |
| GR-24 | The page cold play's driver (scripts/cold-play/page-runner.ts) cannot work every control the page… | closed (r5) · 29 Nov: test/page-walk-browser | P2 | gold-thread |
| GR-26 | An `Observe … as ambience` whose condition holds is not shown in… | closed (25 Nov): test/ambience-told | P2 |  |
| GT-02 | Plane Shift as an executable effect to a named plane's canonical threshold… | fixed (17 Nov): test/small/planar-laws | P1 |  |
| GT-04 | Thorn's long descent dies to the drowned at the great wheel since… | fixed (818159e2) | P1 |  |
| GT-05 | A lethal band was heard only by a company carrying a light:… | fixed (rules-slice): test/deep-sounds-ambush | P1 |  |
| HP-01 | Opportunity glut before desire: one notice and one question left four held… | closed (20 Nov): test/notice-leads | P1 |  |
| HP-07 | `bin/kyrie adventure --help` took `--help` for a campaign path: ENOENT and a… | fixed | P3 |  |
| IG-01 | The opening (stab, title, creation, first scene, first acts) as one interaction… | fixed | P2 |  |
| IG-07 | The owner, playing: the hold is a mess and does not work:… | superseded (16 Nov) | P0 |  |
| IG-08 | The owner, playing: the cards reshuffle under the hand at every press.… | fixed | P0 |  |
| IG-09 | The owner: the one focus mark as a target reticule, everywhere it… | superseded | P1 |  |
| IG-11 | (superseded by IG-14: the embers return) The owner, on the live title:… | superseded | P1 |  |
| IG-14 | The owner: the still title is not working; put back the simple… | fixed | P0 |  |
| IG-15 | The owner: "target reticule" meant the mouse cursor as a circular reticle… | fixed | P0 |  |
| IG-16 | The owner: buttons should feel much better (clear rest, hover and press… | closed (20 Nov, tribunal): test/small/page-controls | P1 |  |
| IG-17 | The interaction research's repetition test: Enter held on a focused row sent… | fixed | P0 |  |
| IG-18 | The next screen lit the row under a pointer that had not… | fixed | P1 |  |
| IG-19 | The interaction research's two versions of the action control, behind the address… | superseded (19 Nov) | P2 |  |
| IM-01 | An assembler-derived interior map (the owner, 19 November, night; doc/design/directions-2026-11-19.md (archived: docs-prune-2026-12-28) §6): Kyr… | bankrupt (29 Nov) | P3 |  |
| KX-01 | Kyr expressivity, one bounded experiment (the owner, 19 November, doc/design/directions-2026-11-19.md (archived: docs-prune-2026-12-28) §4): a… | closed (20 Nov): test/kx-lodestar | P2 |  |
| KX-03 | Relations and measures as typed exports (the maturity track's step 3 extended;… | closed (20 Nov): test/small/relation-exports | P2 |  |
| LC-02 | The first observation of an unchanged cellar still grows with the world… | bankrupt (29 Nov) | P2 |  |
| LC-03 | Waiting costs about 7 s a game day on a drawn country… | bankrupt (29 Nov) | P2 |  |
| LC-04 | The rest lane made cheaper (the fast line, 15 Nov). Kept times… | bankrupt (29 Nov) | P2 |  |
| MT-01 | The maturity track's step 1 (mission-22/maturity-track.md; the platform maturity study, A): one… | met (19 Nov): test/small/page-controls | P1 |  |
| MT-02 | Step 2 (C): intention lint: an action's site not tied to what… | met (19 Nov): test/small/intention-lint | P2 |  |
| MT-03 | Step 3 (B): typed exports and outcomes: exports are untyped (Record<string, string>),… | met (19 Nov): test/export-roles | P2 |  |
| MT-04 | Step 4 (§7.1): `why` a fact holds and why a placement won,… | met (19 Nov): test/small/why | P3 |  |
| MT-05 | Step 5 (F): a Route form for movement on a clock and… | met (19 Nov): test/small/clock-routes | P2 |  |
| MT-06 | Step 6 (§7.4): a compatibility harness classifying a change to pinned worlds… | met (19 Nov): test/small/compat-kinds | P2 |  |
| MT-07 | Step 7 (E): a bounded projection of generated social facts (person, home,… | bankrupt (29 Nov) | P3 |  |
| MT-09 | The Gathering's riot never breaks: `walk__riot_breaks`, `_c`, `_d` (data/situations/walk/gathering.kyr:262–266) ask `at(mob, ?m)`,… | fixed (19 Nov, mt-6): test/walk-clock | P2 |  |
| MT-10 | An institution lint (the owner, 19 Nov): a drawn world's offices validated,… | closed (20 Nov): test/office-lint | P2 |  |
| MT-11 | Drawn worlds' stairs, shafts and paths that change no level or end… | closed (19 Nov, lead-aim) | P3 |  |
| MT-12 | Two drawn-world aims lead nowhere (kyrie lint --world, target; the obligations audit's… | closed (20 Nov): test/career-world | P2 |  |
| MT-13 | The opportunity profile made mostly automatic by two small inspection additions (the… | fixed (19 Nov, review-roll): test/review-roll | P2 |  |
| MT-14 | Keyed draws (the owner, 19 November, approved): each generated choice drawn by… | closed (20 Nov): test/small/keyed-draws | P1 |  |
| MT-15 | Replays by meaning (the owner, 19 November): mechanical specs pick acts by… (cold play) | closed (20 Nov): test/iscoed-cold-four | P1 |  |
| MT-17 | Closures checked mechanically (the closure review, 19 November: 52 % of closed… (cold play) | closed (20 Nov): test/small/closure-lint | P1 |  |
| MT-18 | One projection, every client a renderer (the owner, 20 November: "I'm surprised… (cold play) | closed (20 Nov): test/offer-parity | P1 |  |
| MT-19 | Closures checked mechanically, the rest (split from MT-17): every numbered cold-play clause… | closed (20 Nov): test/small/closure-lint | P1 |  |
| MT-23 | The drove's reeve as the town's (split from MT-10): iscoed's Reeve Annis… | duplicate of MT-07 (20 Nov) | P3 |  |
| MT-24 | Command atomicity has two coordinators (the architectural review, 20 November, Finding C):… | closed (24 Nov): test/small/one-coordinator | P1 |  |
| MT-25 | TypeScript reads facts by string, permissively (Finding D): a misspelled or undeclared… | closed (25 Nov): test/small/declared-reads | P1 |  |
| MT-26 | Shadowing rewrites Kyr source text before parsing (Finding E): the parser is… | duplicate (25 Nov) | P2 |  |
| MT-27 | Saves carry the compiled module rather than chiefly state (Finding F: a… | bankrupt (29 Nov) | P2 |  |
| MT-28 | Shared structures mutable by convention, and identity in strings (Findings J, K):… | bankrupt (29 Nov) | P2 |  |
| MT-29 | The review's Stage 0 guardrails, together (Finding L): a dependency-cycle baseline beside… | bankrupt (29 Nov) | P2 |  |
| MT-30 | Semantic retention (the Kyr language review, 20 November, §7.2: "lower high-level fiction… | closed (21 Nov): test/semantic-tracing | P2 |  |
| NM-02 | Map panel hierarchy: eyebrow, short title from real data, quiet context, particulars,… | closed (20 Nov, tribunal): test/map-browser | P1 |  |
| NM-04 | A site in the company's own hex: the town-entry and facet case… | Closed (16 Nov, checked): test/small/own-hex | P2 |  |
| NM-05 | Hex crossing as a structured action property (scale, novelty, skills, consequences) in… | bankrupt (29 Nov) | P3 |  |
| NM-06 | Travel as passage: a meeting chance at each hex, what is passed… | bankrupt (29 Nov) | P2 |  |
| NM-10 | Authored countries exempt from the hex rule; to decide country by country… | bankrupt (29 Nov) | P2 |  |
| NM-12 | Play as a world moved through, not a command page | superseded by CN-01..08 (one stable scene) | P1 |  |
| NM-14 | The sea: the harbour inland in most worlds, no vessel or sea… | bankrupt (29 Nov) | P2 |  |
| NM-16 | Transport services (carter, ferry, paid passage) | bankrupt (29 Nov) | P3 |  |
| NP-01 | Prose against the moment: daylight underground or at midnight, lit lanterns in… | closed (20 Nov): test/golden-told | P1 |  |
| NP-02 | Narration not bound to what the company can perceive (parade seen from… | closed (20 Nov): test/golden-told | P1 |  |
| NP-03 | Notes and Story as two projections over different records; own deeds filed… | closed (20 Nov, tribunal): test/small/deed-and-note | P1 |  |
| NP-04 | Generic voices in the wrong mouths: a tied, crying captive greets with… | Fixed in part, verified (15 Nov): test/small/greeting-penned | P2 |  |
| NP-05 | Prose repeated: the cart twice, a creature named five times, the wagoner's… | closed (1 Dec, register-1201): test/terminal-road-in | P2 | narration |
| NP-07 | Engine words left in the fight's telling ("(roll 10)", "Tatterlip"); keys held… | fixed (19 Nov, audit): test/small/fight-words | P2 |  |
| NP-08 | Exceptional events met on arriving told in the ordinary register; exceptional moments… | bankrupt (29 Nov) | P2 |  |
| NP-11 | Generated text tonally varied (ordinary life, humour, hospitality); vivid sensory prose, not… | bankrupt (29 Nov) | P3 |  |
| NP-12 | Names: old-tongue names transparently Latin; Common names from a true common tongue;… | bankrupt (29 Nov) | P3 |  |
| NP-13 | Engine names and masks leak into text: "The raiding party: Fall on… | fixed (17 Nov): test/small/npc-told | P2 |  |
| NP-14 | A companion "binds the hurt" when nobody is hurt | fixed (checked 17 Nov): test/small/care | P3 |  |
| NP-15 | A wait in a room repeats the room's description every hour | fixed (19 Nov, audit): test/small/told-budget | P3 |  |
| NP-17 | Raw museum captions and credits on portraits (Lem) | Fixed (11 Nov night, E152): test/paintings | P2 |  |
| NP-19 | Odo's line after a story (data/goings-on/drover/oxen/situation.kyr:23); the crypt's stone door locked after… | closed (1 Dec, keeps-1201): test/small/light-lint | P1 | narration |
| OA-01 | `test/repertory-2.test.ts`: "leaves the larder early for a company that picks the bar… | fixed (19 Nov, review-roll): test/repertory-2 | P3 |  |
| OA-02 | `test/repertory-2.test.ts`: "ends in a farce of laundry lists when the morning's dice… | fixed (19 Nov, review-roll): test/repertory-2 | P3 |  |
| OA-03 | `test/circus-journeys.test.ts`: "takes the egg home" is `it.skip`, with no reason given, since… | fixed (19 Nov, review-roll): test/circus-journeys | P3 |  |
| OA-04 | `test/circus-journeys.test.ts`: "takes the Society its pair" is `it.skip`, with no reason given,… | fixed (19 Nov, review-roll): test/circus-journeys | P3 |  |
| OA-07 | Review D1, the combat diagnostic: for each first-hour band against starting companies,… | bankrupt (29 Nov) | P2 |  |
| OA-08 | Review D2, every fight reconciled from events: the forecast, the log, the… | bankrupt (29 Nov) | P2 |  |
| OA-09 | Review C1, an interaction contract for foreground people: why they are foregrounded,… | bankrupt (29 Nov) | P2 |  |
| OA-13 | Paintings against state: a painting chosen by a place's kind and the… | closed (20 Nov): test/golden-told | P1 |  |
| OA-14 | Wrong subjects that contradict no state (the drove pens and the Black… | closed (30 Nov, gate-1130): test/small/paintings-fit | P1 | paintings |
| OB-01 | Register scripts skip §49–§50's three-column tables (13 rows, 8 live); PB-15 twice.… | fixed (16 Nov): test/small/register-count | P2 |  |
| OB-02 | Five `it.skip` journeys (OA-01..04, silent-lord-turns with AI-02 closed) and five `it.failing` pins… | fixed (16 Nov): test/silent-lord-turns | P2 |  |
| OB-03 | Unregistered promises: a career rule for how a commoner becomes a warrior,… | bankrupt (29 Nov) | P3 |  |
| OB-04 | The capstone map's absent features (scripts/capstones.ts, regenerated 16 Nov: 51 features, 22… | bankrupt (29 Nov) | P3 |  |
| OB-05 | Gate 1 on the deployed build: the owner's first gate (14 Nov,… | closed (20 Nov, s3-cold8): scripts/cold-play.sh | P1 |  |
| OB-07 | An author-defined item kind cannot be used: Kyr's `Kind` (Kyr.ohm LocalKind; K1… | bankrupt (29 Nov) | P2 |  |
| OB-08 | The debt's creditor promises more than its rule: data/origins/debt/origin.kyr's `called_in` asserts only… | fixed (16 Nov): test/origins | P2 |  |
| OB-09 | test/silent-lord-turns' forged remission is still `it.skip` (its M20 comment: a ford in… | fixed (19 Nov, review-roll): test/silent-lord-turns | P3 |  |
| OB-10 | Three `test.failing` pins in test/small/atlas-perception: an authorable perception reach per facet (a… | duplicate (25 Nov) | P2 |  |
| OB-11 | CB-05's rest, split from its try limit (built): a Topic cannot carry… | closed (26 Nov): test/small/check-measured | P2 |  |
| OB-12 | A party cleric's Raise Dead outside a fight: between fights a raising… | fixed (16 Nov): test/small/raise-afield | P2 |  |
| OB-13 | A deity's epithet made from its domain ("Lord of Nature") rather than… | fixed (19 Nov, burn-5): test/small/shrine-named | P3 |  |
| OB-14 | The full-suite run of 26c14f55 (44011516461): the kept trace wren-tower-climbed stopped at… | fixed (16 Nov): test/traces | P2 |  |
| OB-15 | The same run's long descents: a1's crown of the first king stopped… | fixed (16 Nov): test/descent | P2 |  |
| OB-16 | Diegetic starts: the origin-quest pick removed in favour of a circumstance the… | closed (20 Nov, 933a324b8): test/small/creation-no-why | P1 |  |
| OB-18 | Books and practices as instruments (the owner, 15 November): a bestiary's catalogue… | bankrupt (29 Nov) | P3 |  |
| OB-19 | The middle scale inside a hex (the owner, 15 November): a gallery… | bankrupt (29 Nov) | P3 |  |
| OB-20 | Wander (the owner, 15 November): a deterministic, authoritative exploration policy over known… | bankrupt (29 Nov) | P2 |  |
| OB-21 | A start the page cannot choose is chosen from the terminal and… | closed (1 Dec, ar05-1201): test/set-out-unnamed | P1 | title |
| OP-01 | Creation flickered: "some weird flickering animation that wasn't timed well", taken for… | fixed | P1 |  |
| OP-02 | Text among the acts, "trying to be a category marker": unfolded whole, the talk… | fixed | P1 |  |
| OP-03 | "I could have sworn I clicked fight in two cases and it… | fixed (gb, 14 Nov): test/small/foregone-told | P1 |  |
| OP-05 | P0. "I created a mage, entered combat with rats, and could not… | fixed | P0 |  |
| OPR-01 | Gold loses its thread: on the ways and the looking at once,… | fixed (19 Nov, route-1): test/small/shut-site-means | P0 |  |
| OPR-02 | Choosing a place in the company's own hex walked it out of… | fixed (E155): test/small/own-hex | P0 |  |
| OPR-03 | The route preview no longer shows before setting out | fixed (gb, 14 Nov): test/route-preview-browser | P1 |  |
| OPR-04 | A blue pip with no blue reply; a green Look with no… | fixed (E156): test/small/blue-teaches | P1 |  |
| OPR-05 | Follow this too heavy | fixed (16 Nov, evidence pass): test/action-identity | P2 |  |
| OPR-07 | Creation's order unchanged; the pack has no physical model | bankrupt (29 Nov) | P2 |  |
| OR-01 | The title's lit New game does nothing on a held Enter: it… | fixed on m22: test/opening-browser | P1 |  |
| OR-02 | The fight's kinds unfold: "Spells ›" / "Other ›" open a grid… | fixed on m22: test/small/fight-unusable | P1 |  |
| OR-03 | Talk draws five rows: three topics or two and the pager, Trade,… | fixed on m22: test/talk-numbers | P1 |  |
| OR-04 | The sign page lists twelve rows at once | fixed on m22: test/composed-creation-browser | P2 |  |
| OR-06 | Rows carry two truncated asides ("the way yo… · The rats …… | fixed on m22: test/small/compass-way-out | P2 |  |
| OR-07 | A person with no portrait shows a stray outlined circle behind the… | decided · 5 November | P3 |  |
| OR-08 | Hold on set-out → first page 8.8–10.4 s on a laptop; the… | duplicate of OR-137 (20 Nov, tribunal) | P1 |  |
| OR-09 | Navigation → a usable title 8.9 s by hand, about 12.3 s… | fixed (2d95f5ae) | P1 |  |
| OR-11 | Four press mechanisms in `web/reader/instrument/` (Hold live; Press `?ix`, Touch/Gesture `?touch` unadopted… | closed (20 Nov): web/reader/instrument | P1 |  |
| OR-12 | The way into a band is told only in a room's prose:… | fixed on m22-sites: test/small/indicator-condition | P1 |  |
| OR-13 | The sign chosen at creation reaches no creature: `CompanyChoices.apply` does not carry… | fixed (17 Nov, round 8): test/small/instruments | P2 |  |
| OR-14 | The owner, 16 Nov: creation's rows squashed, no left mark, no space… | fixed on m22 (creation.css): test/composed-creation-browser | P0 |  |
| OR-15 | The owner: the long-press ring on the rows themselves (meant for the… | fixed on m22 | P1 |  |
| OR-16 | The owner: a short press did not select a new card (the… | fixed on m22 | P1 |  |
| OR-17 | The owner: the sky for the birth sign looks rough | closed (29 Nov, map-1129): test/features/interface/sky-drift.pin | P2 | creation |
| OR-18 | Creation's Set out now ran under the life's emblems on the name… | fixed on m22 (frame.css) | P3 |  |
| OR-19 | The deployed recording (e729cf93): in a conversation, an aim seen through was… | fixed on m22 | P1 |  |
| OR-20 | A check's dice told as a line of the conversation ("Nest makes… | fixed on m22: test/small/talk-how | P2 |  |
| OR-21 | test/mage-play "keeps a companion…" fails on main and on the base before… | fixed (16 Nov, diagnosed): test/mage-play | P1 |  |
| OR-22 | A white first frame before the dark studio mark (review-e729 f000) (mission-22/review-e729.md) | fixed on m22 | P2 |  |
| OR-24 | The first scene arrives half-built and then rearranges: loader copy left in… | fixed on m22 | P1 |  |
| OR-25 | Creation's defaults leak across callings: a mage's "before" step lights no row… | fixed (17 Nov): test/creation-flow | P1 |  |
| OR-26 | Creation's summary uses words the player never saw (abjurer, artificer, a sling)… | fixed on m22: src/creation/creation-flow.ts | P2 |  |
| OR-27 | Phone: the × overlaps the location line; Set out now wraps to… | fixed on m22 | P1 |  |
| OR-29 | A check's dice on the opening's prose pages and in a place's… | fixed on m22: test/small/talk-how | P2 |  |
| OR-32 | Empty or redundant space: creation's empty left half; a "More of the… | fixed (reconciled 17 Nov): test/small/offer-four | P2 |  |
| OR-33 | The opening's prose pages have no advance hint; You know now fires… | fixed on m22: test/opening-browser | P2 |  |
| OR-34 | test/sitting-out-the-night failed (since M21's held rest): Hold.props bound app.choose when a row… | fixed on m22 | P2 |  |
| OR-35 | The owner, 16 Nov: world-map routes "chaotic and wrong-seeming (going very far… | fixed | P1 |  |
| OR-36 | The owner, 16 Nov: held presses unpredictable: a tap armed a held… | fixed on m22: test/hold-browser | P1 |  |
| OR-37 | The owner, 16 Nov: a white flash and a long wait before… | fixed (28 Nov): test/small/studio-mark-dark | P1 |  |
| OR-38 | The owner, 16 Nov night: stray "not true action items" drawn by… | closed (20 Nov, tribunal): test/small/page-slots | P1 |  |
| OR-39 | Phone: a finger held on the opening's last Continue, lifted over the… | fixed on m22: test/press-through-browser | P1 |  |
| OR-40 | A conversation's reply that matters (giving the letter) pushed off the top… | fixed on m22: test/reply-in-view-browser | P1 |  |
| OR-41 | The first act of play, Follow, tells nothing: the rows reshuffle and… | fixed on m22: test/follow-offered-browser | P1 |  |
| OR-42 | Creation's controls in four idioms (rows, cards for ancestry and calling, the… | fixed on m22 (17 Nov) | P1 |  |
| OR-43 | A conversation's portrait arrives a second after its page; the opening's text… | fixed (17 Nov): test/opening-browser | P2 |  |
| OR-44 | Slow to reach the game: keys only once the title's reveal is… | duplicate (1 Dec, register-1201) | P2 | startup |
| OR-47 | The menu jumps about 32 px as an act is taken: the… | fixed (17 Nov): test/menu-still-browser | P1 |  |
| OR-48 | Phone conversation: rows half under a mask, a reply's first line faded… | fixed (17 Nov): test/reply-in-view-browser | P1 |  |
| OR-50 | Creation shows a life before it is chosen: the elf and the… | fixed (17 Nov): test/creation-flow | P1 |  |
| OR-52 | The opening's Continue is a third control (centred; boxed on desktop, bare… | duplicate of OR-31 (19 Nov, audit) | P2 |  |
| OR-53 | Small: a greyed magnifier in the rail when there is nothing to… | fixed (17 Nov): test/reader-browser | P3 |  |
| OR-54 | On a phone no reticle at all while holding; the row's fill… | fixed (17 Nov): test/hold-fill-browser | P1 |  |
| OR-55 | A row's mark (the atlas line at its left) changed height under… | fixed (17 Nov): test/hold-fill-browser | P1 |  |
| OR-56 | Rows beyond the four and buttons that are not rows: a "Set… | fixed (17 Nov): test/talk-numbers | P1 |  |
| OR-57 | A lens's icon (companions over Go…) on none of the rows under… | fixed (17 Nov): test/small/companion-sensed | P1 |  |
| OR-58 | The map does not show where the gold is: a gold act… | fixed (17 Nov): test/small/place-facets | P1 |  |
| OR-59 | A riddle is answered by paging: it should be focused as an… | fixed (17 Nov): test/small/lens-focus | P1 |  |
| OR-60 | Play feels shallow: hooks do not onboard, no clear way to do… | closed (20 Nov, tribunal): test/small/hooks-first-step | P1 |  |
| OR-61 | Too much text selectable; a touch hold selects words instead of holding… | fixed (17 Nov) | P1 |  |
| OR-62 | The map: "Travel to" a place not focused should be "View [place]";… | fixed (17 Nov): test/map-browser | P1 |  |
| OR-63 | Interrupted on the map (a local conflict or situation), Put away the… | fixed (17 Nov): test/map-browser | P1 |  |
| OR-64 | A starting mage dies too easily: whoever gives a goal whose fights… | fixed (17 Nov): test/outmatched | P1 |  |
| OR-65 | The title page wants a rethink: the line at its foot naming… | fixed (19 Nov, audit): test/title-geometry-browser | P2 |  |
| OR-66 | Kyr places carry literal coordinates ("room within X at 0, 0") whose… | bankrupt (29 Nov) | P2 |  |
| OR-68 | A lens shows the companion icon and none of its rows has… | fixed: test/small/companion-sensed | P0 |  |
| OR-69 | Narration is too long and piles up as events happen, so the… | closed (20 Nov, tribunal): test/small/told-budget | P1 |  |
| OR-70 | The sky of creation's sign is not majestic as an instrument: wants… | bankrupt (29 Nov) | P2 |  |
| OR-71 | No raw unfold in the telling (the owner, 17 November late: "More… | fixed (28 Nov): test/small/telling-unfolds | P1 |  |
| OR-72 | Act titles short and plain, guaranteed by the engine: no prefixes ("Follow:… | closed (20 Nov, tribunal): test/small/aim-short | P1 |  |
| OR-73 | The lens marks' pips stale or out of step with their rows,… | fixed (18 Nov): test/marks-borne | P0 |  |
| OR-74 | Stories apart from miscellaneous aims, and onboarding to an adventure proper made… | closed (20 Nov, tribunal): test/stories-apart | P1 |  |
| OR-76 | A green pip inside a talk and none outside it: the wagoner's… | fixed (18 Nov): test/small/owed-borne | P0 |  |
| OR-77 | A flash and fade into the introduction: the painting seen, then faded… | fixed (18 Nov) | P1 |  |
| OR-78 | The twelve signs hard to read one by one: better line work… | fixed (18 Nov): test/sign-zoom-browser | P1 |  |
| OR-79 | No hover text anywhere: the title's Continue has a tooltip (the owner,… | fixed (18 Nov): test/small/no-hover-text | P1 |  |
| OR-80 | The Encyclopedia's title row could have a blue icon (knowledge) (the owner,… | fixed (18 Nov) | P2 |  |
| OR-81 | The Options page is a mess in the outdated button style: trace… | fixed (18 Nov): test/small/no-old-button | P1 |  |
| OR-82 | The common tongue is called Westron, not Common, most of the time… | fixed (18 Nov): test/place-names | P2 |  |
| OR-83 | Encyclopedia entries for ancestries and callings too thin: physical description, demographics; for… | fixed (18 Nov): test/small/people-facts | P2 |  |
| OR-84 | Story-shape variety (the owner's commission, 18 November): study done (mission-22/variety-study/report.md): repetition is… | bankrupt (29 Nov) | P2 |  |
| OR-85 | Variability as a direction, with deeper Kyr and Deem interactions (the owner,… | bankrupt (29 Nov) | P2 |  |
| OR-86 | The title's Encyclopedia carries an icon; it was meant to have the… | fixed (18 Nov): test/small/title-ways | P2 |  |
| OR-87 | "Hold" shows on more than one row at once; it should be… | fixed (18 Nov): test/hold-hint-browser | P1 |  |
| OR-88 | Backgrounds paged; show them all on one page, each with what the… | fixed (18 Nov): test/small/creation-ways | P1 |  |
| OR-89 | A star-sign gives nothing and says little: a perk chosen with the… | fixed (18 Nov): test/small/sky-gifts | P1 |  |
| OR-90 | Casters no longer choose a school or domain, and a trade is… | fixed (18 Nov): test/small/creation-ways | P1 |  |
| OR-91 | Every input answered at once, a long press's commitment secure (the owner,… | closed (21 Nov): test/input-answered-browser | P0 |  |
| OR-92 | The encyclopedia not faithfully carried into play and creation: the spell schools'… | fixed (18 Nov): test/small/spell-school-glyphs | P1 |  |
| OR-93 | Explicit starting-spell selection for casters again, even on a page of its… | fixed (18 Nov): test/small/first-spells-chosen | P1 |  |
| OR-94 | The page invents no controls (the owner, 18 November: "the webapp should… | fixed (19 Nov): test/small/page-controls | P0 |  |
| OR-95 | Go… gold over a lens with no gold row in it (the… | fixed (18 Nov): test/marks-borne | P0 |  |
| OR-96 | The sky is laggy in the browser: zooming between constellations takes too… | closed (29 Nov, map-1129): test/features/interface/sky-drift.pin | P1 | creation |
| OR-97 | Relax the rows' interaction states: no visible hover (a long press says… | fixed (18 Nov) | P1 |  |
| OR-98 | The first-spell choice a mess (the owner, 18 November): a multiselect, not… | fixed (18 Nov): test/small/first-spells-chosen | P1 |  |
| OR-99 | Creation's instruments beside the menu impoverished (the owner, 18 November): the entry… | fixed (18 Nov): test/small/creation-entries | P2 |  |
| OR-110 | A gold option first, and never more than one by default (the… | fixed (18 Nov): test/aim-continuation | P1 |  |
| OR-111 | A journey set out on by a long press, as every commitment… | closed (20 Nov, tribunal): test/hold-rule | P1 |  |
| OR-112 | The map lights the cells as the company passes them, not all… | duplicate of TR-21 (20 Nov, tribunal) | P1 |  |
| OR-113 | Navigation still feels chaotic (the owner's play, 18 November) | duplicate (25 Nov) | P1 |  |
| OR-114 | A fight takes a long time to start, and finishing a quest… | fixed (19 Nov, perf-p0) | P0 |  |
| OR-115 | The fight's cards: no opacity to say whose turn it is on… | fixed (19 Nov): test/fight-geometry-browser | P1 |  |
| OR-116 | A fight's acts by an unfolding tree of menus at the foot,… | closed (20 Nov, tribunal): test/fight-geometry-browser | P1 |  |
| OR-117 | Do not make the player choose between a birth sign's gifts: give… | fixed (18 Nov): test/small/sky-gifts | P1 |  |
| OR-118 | One unusual gift per sign, a global effect and not a stat… | bankrupt (29 Nov) | P2 |  |
| OR-119 | The names page flickers (the owner's play, 18 November: "I definitely am… | fixed (18 Nov): test/names-steady-browser | P1 |  |
| OR-120 | Strike out now: the engine rolls a character and the company sets… | closed (20 Nov): test/begin-flow | P1 |  |
| OR-121 | Building the world its own step, before the title: the default world… | closed (20 Nov, tribunal): test/set-out-now | P1 |  |
| OR-127 | OR-91's browser half (split 19 November): creation's answer waiting behind the worker's… | closed (5 Dec, gate0-1205): test/input-answered-browser | P1 | startup |
| OR-128 | One commit path for a row: a digit commits by app.choose in… | closed (20 Nov): test/small/onclick-ratchet | P1 |  |
| OR-129 | The action census walks no fight, no trade and no rest scene,… | bankrupt (29 Nov) | P2 |  |
| OR-130 | Play still shallow at the glance: the glance's four never lead with… | closed (20 Nov, 4c6e7fc0a): test/debt-ironkeep | P1 |  |
| OR-132 | Act titles guaranteed by the engine: no prefix on a played row… | closed (20 Nov, 65b183411): test/small/played-no-prefix | P1 |  |
| OR-134 | The map's Travel to and Go on held (Hold.row) asserted: a plain… | closed (20 Nov): web/reader/map-menu.tsx | P1 |  |
| OR-135 | A fight's kinds (Spells, Items) unfolding to the right as a tree… | bankrupt (29 Nov) | P2 |  |
| OR-136 | Set out now's first wording: under 100 ms from the click to… | bankrupt (29 Nov) | P2 |  |
| OR-138 | Show dice rolls, a setting (the owner, 20 November: "I'd prefer 'how… | bankrupt (29 Nov) | P2 |  |
| OR-142 | A digit in a conversation refused on rows an answer has just… | closed (21 Nov): test/talk-digit-browser | P1 |  |
| OR-143 | The options page is a mess (the owner's playtest, 20 November: "Too… | closed (20 Nov): test/small/options-rows | P1 |  |
| OR-145 | A long press done leaves the page open to more input, and… | closed (29 Nov, map-1129): test/features/interface/committed-press.pin | P1 | rows |
| OR-146 | A fight narrated around (the owner's playtest, 20 November: one of the… | closed (20 Nov): test/pedlar-robbers | P1 |  |
| OR-147 | Fiction that stands in for the rules, linted (the owner, 20 November:… | closed (20 Nov): test/fiction-lint | P2 |  |
| OR-148 | A selectable row with no words (the owner's playtest: "the game displayed… | closed (20 Nov): test/frame-words | P0 |  |
| OR-151 | The map shows the whole country from inside a house and sets… | closed (20 Nov): test/indoors-journey | P1 |  |
| OR-152 | The map's menu rows three places, ranked, and every other place is… | closed (20 Nov): test/map-rows | P1 |  |
| OR-154 | A tarot's major arcana chosen in creation, perhaps only where a perk… | bankrupt (29 Nov) | P3 |  |
| OR-155 | Cards gathered in the world, a collectible game: cards found, won and… | bankrupt (29 Nov) | P3 |  |
| OR-156 | Charms: permanent improvements made to an object that are not "enchant" or… | bankrupt (29 Nov) | P3 |  |
| OR-157 | Lesser and greater (superb) versions of spells, items and creatures, the SRD's… | bankrupt (29 Nov) | P2 |  |
| OR-158 | Creatures composed at generation: a table names the base kind and the… | closed (29 Nov, tide-1129): test/small/species-composed | P2 |  |
| OR-159 | Three "Open the world map" offered at once (the owner: "I think… | closed (20 Nov): test/one-world-map | P0 |  |
| OR-160 | The title's "Build a character / Set out now" rethought: the Westernesse… | closed (23 Nov): test/features/interface/play.pin | P1 |  |
| OR-161 | Gold on both a travel option and "Put away the map" at… | closed (20 Nov): test/one-gold-on-map | P1 |  |
| OR-163 | Engagements: with a live threat the company may only respond to it… | closed (25 Nov): test/features/conflict/engaged.pin | P1 |  |
| OR-164 | A studio for human authors, live: in the first version, the engine-side… | bankrupt (29 Nov) | P2 |  |
| OR-166 | AutoplayRun.situation's `offered` is the campaign's offer, not the engaged frame's: while a… | closed (25 Nov): test/autoplay-engaged | P2 |  |
| OR-167 | A keeper met and drawn back from, the gold back at it:… | closed (21 Nov, maturity-21): test/vault-keeper | P1 |  |
| OR-168 | The lettered flag's aim led into the crypt and lost there: on… | closed (21 Nov): test/porthalen-hall | P2 |  |
| OR-169 | A long press's commitment on creation's pages by touch: the sign and… | closed (23 Nov): test/features/interface/play.pin | P1 |  |
| OR-170 | The engine's own bar under the page's 100 ms: an ordinary act… | bankrupt (29 Nov) | P2 |  |
| OR-171 | Gold that leads where nothing is gold, at Porthalen Hall: on first-quarter's… | closed (21 Nov, porthalen): test/porthalen-hall | P1 |  |
| OR-172 | The old press key's chain untraced: Porthalen Hall's press-door shut (OR-171), the… | closed (21 Nov, porthalen): test/press-key | P1 |  |
| OR-174 | One excellent focused activity proved first: a hand at the window table… | closed (21 Nov): test/features/pleasure/the-window-table.pin | P1 |  |
| OR-175 | What the aim waits on at its place behind a thing the… | closed (21 Nov, porthalen) | P2 |  |
| OR-177 | Focus continuity: a riddle, conversation, performance, card game or other engagement presents… | closed (24 Nov): test/features/pleasure/the-old-womans-riddle.pin | P1 |  |
| OR-178 | Opportunity continuity: every coloured Atlas promise has an authoritative witness and a… | closed (24 Nov): test/features/interface/drawer-truth.pin | P1 |  |
| OR-179 | Undertaking continuity: a pursued goal leads through its resolution and aftermath, the… | closed (24 Nov): test/features/choice/payoff-followed.pin | P1 |  |
| OR-180 | The buttons' three states asserted in a browser (split from IG-20): rest,… | bankrupt (29 Nov) | P2 |  |
| OR-181 | The fight's reach: the actions sit at the bottom left and each… | closed (27 Nov): test/small/whom-in-place | P1 |  |
| OR-184 | The stock opening, stage 1 (BRIEF §3.1; the execution plan's sprint 2;… | closed (23 Nov, adit-1123): test/features/world/under-the-fall.pin | P1 |  |
| OR-185 | Long presses remain in play, against the owner's "No long presses" (23… | closed (24 Nov): test/hold-rule | P1 |  |
| OR-186 | The stock opening, stage 2: on by default for new lives, and… | closed (24 Nov, adit2-1124): test/stock-opening-off | P1 |  |
| OR-187 | Gold where it is no indicator: a gold row pressed flashed gold… | closed (24 Nov): test/small/colour-grammar | P1 |  |
| OR-188 | A row the page made: inside an enclosed place the resting scene… | closed (24 Nov): test/small/compass-way-out | P1 |  |
| OR-189 | Colour beyond the indicators still on the page, as the colour census… | closed (24 Nov): test/small/colour-grammar | P1 |  |
| OR-192 | The gold within a barred way's look stayed on a safe try… | closed (24 Nov): test/speaking-door-business | P1 |  |
| OR-196 | The adit lifted into the Situation and Incident form when it lands… | closed (24 Nov): test/small/situations | P2 |  |
| OR-197 | The inn's bed offered nowhere by the runner: Kynes's "Take a bed… | closed (24 Nov, loop-1124): test/features/world/the-loop-under-porthalen.pin | P1 |  |
| OR-198 | The substantial dungeon under Porthalen, the old workings (34 rooms, thirteen bands,… | closed (24 Nov, loop-1124): test/vault-keeper | P1 |  |
| OR-199 | The notice's job not what its giver leads with: the notice says… | closed (24 Nov): test/press-key | P2 |  |
| OR-200 | One "Light a torch" for two torches: a torch bought for the… | closed (24 Nov) | P2 |  |
| OR-201 | A person's likeness and the talk drawer it opens disagreed: plain likenesses… | closed (24 Nov): test/features/interface/drawer-truth.pin | P1 |  |
| OR-205 | The stair below the vault, under Porthalen and four levels down, is… | closed (24 Nov): test/features/world/the-loop-under-porthalen.pin | P2 |  |
| OR-206 | An act's teaching was read two ways and neither read a rule's:… | closed (24 Nov): test/features/interface/teaching-outcome.pin | P1 |  |
| OR-207 | Every mark on a row an attested indicator or a glyph whose… | bankrupt (29 Nov) | P2 |  |
| OR-208 | The game's own tactics never cast a spell where a blow scored… | closed (24 Nov): test/spell-over-blow | P1 |  |
| OR-211 | M in an enclosed place in the dark (the adit's fall, a… | closed (24 Nov): test/page-walk-browser | P2 |  |
| OR-212 | A conversation held to the focus contract the engaged frame keeps: its… | closed (24 Nov): test/features/interface/talk-focus.pin | P1 |  |
| OR-213 | The talk drawer after replies have been asked held to the same… | bankrupt (29 Nov) | P2 |  |
| OR-215 | The town did not answer what the company brought up from below… | closed (24 Nov): test/features/world/the-loop-under-porthalen.pin | P1 |  |
| OR-216 | Holgar promised thirty coin a lump of star-iron ("Bring me star-iron and… | closed (24 Nov): data/generation/deep/deep.json | P2 |  |
| OR-217 | "Something keeps the sealed vault under the undercroft" stood among the aims… | closed (24 Nov) | P2 |  |
| OR-220 | The first town's frame hardly varied: in fifty draws every first town's… | closed (24 Nov): test/features/world/the-town-frame.pin | P2 |  |
| OR-222 | Porthalen did not answer what the company did: measured on the reference… | closed (24 Nov): test/features/world/the-loop-under-porthalen.pin | P1 |  |
| OR-223 | Only the Delvers' mine answered its town: the barrow every other first… | closed (24 Nov): test/small/deep-answers | P2 |  |
| OR-225 | The corpus's largest control ladder is written out by hand on every… | closed (24 Nov): test/small/during | P2 |  |
| OR-226 | An act that exposes one of the company to a hazard was… | closed (24 Nov): test/exposure-asked | P1 |  |
| OR-231 | A Winter in Carth's testimony of the road changes nothing: "Stand as… | closed (24 Nov): test/winter-in-carth | P2 |  |
| OR-232 | Acts whose words promise a consequence nothing takes up (the AU-56 census):… | closed (24 Nov): test/ombra-bard | P3 |  |
| OR-233 | Seventeen topics write a fact meant to matter that nothing reads (the… | closed (24 Nov): test/patient-star | P3 |  |
| OR-237 | Hessel's Dr Ottery, left unmet at the Beacon by eight, never walked… | closed (24 Nov): test/hessel | P2 |  |
| OR-240 | A row the page led with is gone from the page the… | closed (24 Nov): test/small/lens-kept | P1 |  |
| OR-241 | The retry the scene promises is not led: the sea-gate's windlass, failed… | closed (24 Nov): test/small/tried-again-grown | P1 |  |
| OR-242 | The alternatives of one choice are not led together: after Ifan Rhys… | closed (24 Nov): test/small/ways-of-a-choice | P1 |  |
| OR-243 | A told paragraph is cut off under the rows: at 1280x800 the… | closed (24 Nov): test/told-newest-browser | P1 |  |
| OR-244 | The blind kit misled its player: it listed the controls apart from… | closed (24 Nov): scripts/cold-play/blind-page.ts | P1 |  |
| OR-245 | A change is told twice: arriving at the gatehouse with the pawl,… | closed (24 Nov): test/changed-once | P2 |  |
| OR-246 | A journey's line is a control that does not look like one:… | closed (24 Nov): test/small/came-legs | P2 |  |
| OR-247 | The life's own errand is dropped: the weir life's lease (aunt Tegwen's… | closed (24 Nov): test/weir-errand | P1 |  |
| OR-248 | Aims are given unasked when a question is answered, and their words… | closed (24 Nov): test/aim-unasked | P1 |  |
| OR-249 | Dai still says "There's a beast in the wall. It went for… | closed (24 Nov): test/cold-one-continuity | P2 |  |
| OR-250 | "The sun is warm on the wall" on a rainy morning, Dai… | closed (24 Nov): test/small/sky-lint | P2 |  |
| OR-251 | Ifan Rhys is "mending a trap at his door" and "puts the… | closed (24 Nov): test/cold-one-continuity | P2 |  |
| OR-252 | The gatehouse's look says "beside it an empty socket" while the company… | closed (24 Nov): test/cold-one-continuity | P2 |  |
| OR-253 | Gek is "her" in one line and "They turn it in the… | closed (24 Nov): test/cold-one-continuity | P2 |  |
| OR-254 | The notes say Dreg told you of Black Howe; Dreg was never… | closed (24 Nov): test/cold-one-continuity | P2 |  |
| OR-255 | Creation's preview and choice are one press: pressing an ancestry chose it,… | closed (24 Nov): test/small/creation-how | P2 |  |
| OR-256 | Creation's lists promise what is not there: Commoner among the birdfolk's callings… | closed (24 Nov): test/small/creation-entries | P2 |  |
| OR-257 | The purse at setting out disagrees with creation: 13 coin, the bard's… | closed (24 Nov): test/small/creation-entries | P2 |  |
| OR-258 | The character sheet says "Lamplit eye: Lamplit eye:" (P59) | closed (24 Nov): test/small/sky-gifts | P3 |  |
| OR-259 | The story writes "The fight is won." before the badger bleeds and… | closed (24 Nov): test/small/story-ends-after | P3 |  |
| OR-260 | The promise-fidelity instrument judged a way's companion (the Go mark's someone who… | closed (24 Nov): test/golden-promises | P3 |  |
| OR-261 | With the weir's own aim offered first, the first turn of the… | closed (24 Nov): test/small/charge-situated | P2 |  |
| OR-262 | An item kind named for its owner is said as a kind:… (cold play) | closed (24 Nov): test/small/owned-names | P3 |  |
| OR-270 | The encyclopedia's calling entries say Orsino's gold ("Gold 25" for the bard),… | closed (24 Nov): test/small/encyclopedia-coin | P3 |  |
| OR-291 | Colour on words: the glance's tags set a fight and a trap… | closed (24 Nov): test/small/colour-grammar | P2 |  |
| OR-300 | The title's one row, Play, takes up the game kept there, and… | closed (24 Nov): test/begin-flow | P1 |  |
| OR-301 | An action label too long for its row: "We enter the world… | closed (24 Nov): test/small/label-length | P2 |  |
| OR-302 | An Atlas mark the offered acts contradict: a person or place bears… | closed (24 Nov): test/mark-truth-walk | P1 |  |
| OR-303 | The gold lost across a focus or a lens: the owner, "the… | closed (24 Nov): test/small/lens-kept | P1 |  |
| OR-304 | A party member with no identity: "the boy", a level-one commoner, with… | closed (24 Nov): test/escort-identity | P1 |  |
| OR-305 | One page frame owns the primary action menu: its place, layout and… | closed (24 Nov): test/menu-placement-browser | P1 |  |
| OR-306 | The backstage's tabs as one navigation instrument: a fixed hard top, cycled… | closed (24 Nov): test/backstage-tabs-browser | P2 |  |
| OR-307 | The character sheet simplified, as a folio (perhaps the Encyclopedia's parchment): the… | closed (24 Nov): test/folio-browser | P1 |  |
| OR-308 | The party roster takes about 40% of the backstage to choose among… | closed (24 Nov): test/roster-browser | P1 |  |
| OR-311 | The opening dungeon not unmistakable: from the first town the Atlas leads… | closed (24 Nov): test/features/world/opening-dungeon.pin | P1 |  |
| OR-320 | A quantity gate for symmetry with the quality gate (the owner, 24… | closed (24 Nov): test/small/quantity | P2 |  |
| OR-321 | Fights sparse on the walked runs: the quantity gate's fights per game… | closed (24 Nov): data/generation/wild/roving.kyrt | P2 |  |
| OR-322 | Bands that can end a first-level life met unasked: of the first… | closed (24 Nov): test/mage-play | P2 |  |
| OR-323 | The first day's economy flooded: what a day's reach (six hours' going… | closed (24 Nov): scripts/quantity/purse.ts | P2 |  |
| OR-324 | Treasure lying far exceeds what the markets sell: the worth of valuables… | closed (24 Nov): scripts/quantity/purse.ts | P2 |  |
| OR-325 | Too many turns with no Atlas mark on the gold-follower's walks: of… | closed (24 Nov): scripts/quantity/walks.ts | P2 |  |
| OR-326 | The gold shuttles on thorn: a gold-follower (HonestPlayer, the page's lead every… | closed (24 Nov): test/gold-into-the-dark | P1 |  |
| OR-327 | The first dungeon a day off on thorn: from the first town… | closed (24 Nov): scripts/quantity/dungeon.ts | P2 |  |
| OR-328 | The first dungeon beyond two hexes of the first town: a1's Ironkeep… | closed (24 Nov): scripts/quantity/dungeon.ts | P2 |  |
| OR-341 | Pastimes and pleasures: the capability as its pins hold it (is answered… | closed (24 Nov) | P2 |  |
| OR-348 | Lodging and rest: the capability as its pins hold it (is rented,… | closed (24 Nov) | P2 |  |
| OR-349 | Townsfolk with lives: the capability as its pins hold it (have moved… | closed (24 Nov) | P2 |  |
| OR-350 | A town's own goings-on: the capability as its pins hold it (is… | closed (24 Nov): test/goings-on | P2 |  |
| OR-351 | Threads tying a town to its country: the capability as its pins… | closed (24 Nov) | P2 |  |
| OR-352 | Guilds and crafts: the capability as its pins hold it (Edderwick: a… | closed (24 Nov) | P2 |  |
| OR-353 | Wonders and traps: the capability as its pins hold it (draws only… | closed (24 Nov) | P2 |  |
| OR-357 | Bonds kept and come back to: the capability as its pins hold… | closed (24 Nov) | P2 |  |
| OR-358 | Days, hours and waiting: the capability as its pins hold it (is… | closed (24 Nov) | P2 |  |
| OR-359 | Openings: the capability as its pins hold it (has a drover's lad… | closed (24 Nov) | P2 |  |
| OR-360 | What an act would teach: the capability as its pins hold it… | closed (24 Nov) | P2 |  |
| OR-363 | Paintings and portraits: the capability as its pins hold it (keeps to… | closed (24 Nov) | P2 |  |
| OR-364 | Saving and loading: the capability as its pins hold it (keeps where… | closed (24 Nov) | P2 |  |
| OR-380 | OR-305's remainder: the pages still placing their own menu brought onto the… | closed (24 Nov): test/menu-placement-browser | P2 |  |
| OR-381 | A fallen companion's pack in the scene: one row per thing carried… | closed (24 Nov): test/features/interface/fallen-pack.pin | P2 |  |
| OR-382 | The pages before play as the engine's (the owner's ruling, 24 November:… | closed (24 Nov): test/features/interface/engine-pages.pin | P2 |  |
| OR-400 | The Weather Drove can stall: the Widow called but never turned, the… | closed (24 Nov): test/weatherdrove | P1 |  |
| OR-403 | The lint advises anchoring what cannot be anchored: an ending, a chapter… | duplicate (25 Nov) | P3 |  |
| OR-406 | The Weather Drove's nineteen topics whose words are all they do (Bessie's… | closed (24 Nov): test/small/inert-acts | P3 |  |
| OR-407 | Clear horizons for evaluation (the owner, 24 November: "just testing a tiny… | closed (27 Nov): test/rule-packages | P1 |  |
| OR-411 | Nothing marked in a site gone through: on iscoed's gold-follower, seven turns… | closed (25 Nov): test/small/frontier | P2 |  |
| OR-412 | The page led into a fight that could end the life of… | closed (24 Nov): test/small/no-lead-into-death | P1 |  |
| OR-413 | A combat place quests return a company to does not restock: what… | closed (24 Nov): data/generation/town/undertown.kyrt | P2 |  |
| OR-414 | A second trip below finds nothing the page leads to: the old… | closed (24 Nov) | P2 |  |
| OR-415 | The Weather Drove reached by no world: batch 13 integrated data/adventures/weatherdrove with… | closed (24 Nov): test/weatherdrove-placed | P2 |  |
| OR-416 | A question repeated with nothing changed led again and again: a first-quarter… | closed (24 Nov): test/small/no-question-again | P2 |  |
| OR-417 | A lead goes round: the page leads a walker back and forth,… | closed (24 Nov): test/small/idle-aim | P0 |  |
| OR-418 | Names drawn by install order, not identity: ModuleBundle.apart widens a story's `taken`… | closed (27 Nov): test/drawn-apart | P1 |  |
| OR-420 | Six adventures not provinces of the first country, so no world reaches… | closed (25 Nov): test/small/every-adventure-placed | P1 |  |
| OR-423 | The player knows too much: the first person a new life meets… (cold play) | closed (25 Nov, re-landed): test/small/led-question-askable | P1 |  |
| OR-440 | A Wonder declared in Kyr (the direction's §8, beta proof): a remarkable… | closed (24 Nov): test/features/world/a-wonder.pin | P1 |  |
| OR-441 | The opening's successive revelations (the direction's §7, beta case 1): darkness, then… | closed (24 Nov): test/mark-truth-walk | P1 |  |
| OR-443 | First Aims, one optional nested undertaking (the direction's §9, beta proof): three… | closed (24 Nov): test/features/choice/first-aims.pin | P1 |  |
| OR-444 | `kyrie suggest names` (the owner, 24 November: "a Markov chain for name… | closed (24 Nov): test/small/suggest | P3 |  |
| OR-445 | `kyrie suggest adventure` (the owner, 24 November: "count adventure genres and favor… | closed (24 Nov): test/small/suggest | P3 |  |
| OR-446 | One place's paintings as variants, changed by a slow dissolve: paintings of… | closed (24 Nov): test/small/painting-family | P3 |  |
| OR-447 | The game begun with a season turning: where the first scene's painting… | closed (24 Nov): test/features/character/first-hour.pin | P3 |  |
| OR-461 | A find a fight's end turns up is not led with: the… | closed (24 Nov): test/features/world/under-the-fall.pin | P2 |  |
| OR-462 | "Ask Dai Probert to stay here" is offered twice in the rest… | closed (24 Nov): test/one-act-one-row | P2 |  |
| OR-463 | A wonder met on arriving is told in the terminal and the… | closed (24 Nov): test/features/world/under-the-fall.pin | P2 |  |
| OR-464 | The way out of the adit offered twice among the four once… | closed (24 Nov): test/one-act-one-row | P2 |  |
| OR-466 | Two rows in the same words doing different acts: on the green,… | closed (25 Nov): test/one-act-one-row | P2 |  |
| OR-468 | The First Aims followed: a gold-follower's walk with the undertaking chosen, its… | closed (25 Nov): test/features/choice/first-aims-followed.pin | P2 |  |
| OR-469 | The First Aims' other horizons (the direction's §9: find Dun Rìerdan, explore… | duplicate (1 Dec, register-1201) | P3 |  |
| OR-470 | Two rows in the world map's own words: on the warrior's walk… | closed (24 Nov): test/one-world-map | P1 |  |
| OR-481 | A lead goes round where an aim waits on a keeper in… | closed (25 Nov, leads-1125): test/small/keeper-in-no-site | P1 |  |
| OR-482 | A failed attempt led again and again with nothing changed: in the… | closed (25 Nov, leads-1125): test/small/failed-led-round | P1 |  |
| OR-500 | The anchor glyph: a glyph the owner reads as an anchor drawn… | closed (24 Nov) | P1 |  |
| OR-501 | The title's hero: a huge "Westernesse" in an unceremonious face over the… | closed (24 Nov): test/title-geometry-browser | P1 |  |
| OR-502 | The backstage in more than one theme: the Encyclopedia alone full-bleed parchment,… | closed (24 Nov): src/handbook/folio.ts | P1 |  |
| OR-503 | Things floating over text: page content runs under the menu column, and… | closed (24 Nov) | P1 |  |
| OR-504 | Portraits not true circles: a face drawn in a box that is… | closed (24 Nov): test/portrait-geometry-browser | P1 |  |
| OR-505 | Rows spaced unevenly: lists drawn by more than one row model, each… | closed (24 Nov): test/row-spacing-browser | P1 |  |
| OR-506 | Contrast: scripts/contact-sheet-contrast.ts reports 210 lines below WCAG AA on 47 of 82… | closed (24 Nov): scripts/contact-sheet-ratchet.ts | P1 |  |
| OR-507 | The studio stab: the seven towers lit one by one in different… | closed (24 Nov): test/opening-browser | P2 |  |
| OR-509 | The contact-sheet run's title/handbooks step times out at both sizes (the click… | closed (24 Nov) | P2 |  |
| OR-513 | The Atlas's marks off the action rows: left-border indicators and Atlas colours… | closed (25 Nov): test/small/colour-grammar | P1 |  |
| OR-514 | Travel as an engine question (TB-09's first activity): the terminal planned its… | closed (25 Nov): test/travel-conformance | P2 |  |
| OR-520 | The runtime's ports live process-wide (Conditions, Abilities, Traits, Callings: a static install,… | closed (25 Nov): test/small/installed-alternating | P2 |  |
| OR-524 | Knowledge integrity's negative test, carried as a beta commitment at alpha's close… | closed (25 Nov): test/small/knowledge-noninterference | P1 |  |
| OR-527 | The player knowledge boundary: outside one designated projector, the player, presentation and… | closed (25 Nov): test/small/knowledge-door | P1 |  |
| OR-528 | The studio stab's colours: the seven towers drawn whole in bright pink… | closed (25 Nov, title-1125): test/small/opening-passage | P2 |  |
| OR-529 | The title's identity: Westernesse kept as a tiny eyebrow at the hard… | closed (25 Nov, title-1125): test/features/interface/engine-pages.pin | P2 |  |
| OR-530 | The title's embers as a visual treatment are not there yet (the… | closed (25 Nov, title-1125): test/small/opening-passage | P2 |  |
| OR-531 | What is still installed for the whole process after OR-520 (test/small/process-wide): SettingPort… | closed (27 Nov): test/small/process-wide | P2 |  |
| OR-540 | Drawing the next country fails mid-journey: on kite's eighth journey, in a… | closed (25 Nov, kinds-1125): test/small/kinds-two-modules | P1 |  |
| OR-541 | A generated item's name shows its template unfilled: the debt's purse reads… | closed (27 Nov): test/small/debt-kinds-named | P1 |  |
| OR-590 | With its last light gone under the ground, the page leads on… | closed (25 Nov, leads-1125): test/small/dark-toward-light | P2 |  |
| OR-611 | The first town as the reference game's settlement (the owner, 25 November:… | closed (25 Nov): test/small/reference-settlement | P1 |  |
| OR-620 | A walk keeps some 1.5 MB of heap a step (195 →… | closed (25 Nov): test/small/kept-holds-no-world | P1 |  |
| OR-632 | Every other place the map draws planned on every turn, the map… | closed (25 Nov, routes-1125): test/small/charted-on-demand | P2 |  |
| OR-633 | What is left of routes on demand (step 3): an ordinary turn… | closed (25 Nov): test/small/charted-on-demand | P2 |  |
| OR-641 | The old woods are the same in every weather and do not… | closed (25 Nov): test/small/woods-go-on | P2 |  |
| OR-643 | The deep place under the old woods still speaks of a town… | closed (25 Nov): test/small/reference-settlement | P2 |  |
| OR-644 | A new life begins where it is unclear how to get to… | closed (25 Nov): test/fresh-seeds | P1 |  |
| OR-646 | The deeper levels teach nothing the first did not, said before going… | closed (25 Nov): test/small/reference-settlement | P2 |  |
| OR-651 | Ways to another hex appear only on the map (the owner, 25… | closed (25 Nov): test/features/world/map-crossing.pin | P1 |  |
| OR-652 | The owner's crossing not reproduced: in a fresh life's first town one… (cold play) | closed (9 Dec, cross-1214): test/one-menu-census | P1 | wayfinding |
| OR-655 | Gosse's own telling of the players' trouble was not testimony: in Wending… | closed (25 Nov, red2-1125): test/small/players-told-by-gosse | P2 |  |
| OR-660 | Every checkout carries the tip's 1.7 GB of images in assets/ (about… | closed (25 Nov): test/bg-sources-images | P2 |  |
| OR-675 | Old masters as backgrounds (the owner, 25 November: "I wonder if we… | closed (25 Nov): test/small/backgrounds-commissioned | P1 |  |
| OR-679 | Several hexes crossed without the map (the owner's playtest, 25 November) | superseded (28 Dec, sweep2-1228): obsolete, overtaken by DR-033 (ways to another hex only on the map); the defect is OR-652's | P2 | wayfinding |
| OR-680 | The runner died on the first act of an order's errand in… (cold play) | closed (25 Nov): test/small/two-beds | P0 |  |
| OR-681 | A feat told as done by someone outside the company (cold plays… | closed (25 Nov): test/small/feat-told | P1 |  |
| OR-682 | A "Coming home" life begins outside the reference game (cold plays 2… | closed (25 Nov): test/small/origins-referenced | P1 |  |
| OR-683 | The one who plays dies and the story does not end (cold… (cold play) | closed (25 Nov): test/small/life-lost | P1 |  |
| OR-684 | A dead and buried companion is still offered as present (cold play… | closed (26 Nov): test/small/dead-not-ordered | P2 |  |
| OR-685 | A lantern with oil is never offered to be lit (cold plays… | closed (25 Nov): test/small/lantern-lit | P1 |  |
| OR-686 | An id shown as offered answers "not offered" a turn later (cold… (cold play) | closed (26 Nov): test/small/id-asked-again | P2 |  |
| OR-687 | A buy or a take names one member and another gets it… (cold play) | closed (25 Nov): test/small/carried-together | P1 |  |
| OR-688 | The things lens shows nothing, or the place's goods, never what the… (cold play) | closed (26 Nov): test/small/things-lens-gear | P2 |  |
| OR-689 | The places lens labels a journey by its id (cold play 1,… | closed (25 Nov): test/small/lens-words | P1 |  |
| OR-690 | "Every choice" asked in a fight answers a scene out of the… (cold play) | closed (26 Nov): test/small/fight-asked-whole | P2 |  |
| OR-691 | An ending tells the last blow other than the fight did (cold… (cold play) | closed (26 Nov): test/small/last-blow-told | P2 |  |
| OR-692 | A band of many is told as one, under a clause for… (cold play) | closed (26 Nov): test/small/band-told-many | P2 |  |
| OR-693 | The fight's lead offers a potion to a member at full health… (cold play) | closed (26 Nov): test/small/fight-asked-whole | P2 |  |
| OR-694 | "Talk to Warryn" took a bed and supper and three coin with… (cold play) | closed (25 Nov): test/small/fee-said | P1 |  |
| OR-695 | A brew offered with an ingredient twice that the company has once… (cold play) | closed (26 Nov): test/small/brewed-of-two | P2 |  |
| OR-696 | Coin comes with no line saying why (cold play 3): the purse… | closed (26 Nov): test/small/coin-told | P2 |  |
| OR-697 | A thing told as where it is not (cold plays 3 and… | closed (26 Nov): test/small/after-told | P2 |  |
| OR-698 | Talk to the goblins leads to "Attack the goblins" on a talk… (cold play) | closed (26 Nov): test/small/blow-not-said | P2 |  |
| OR-699 | "Prise the strong-box open by main force" is offered and done with… (cold play) | closed (26 Nov): test/small/force-told | P2 |  |
| OR-721 | A quiet watch on a route computed again what nothing written since… | closed (25 Nov): test/quiet-watches | P2 |  |
| OR-722 | A rule that reads nothing stopped the world's rules (AX-10, the rules… | closed (25 Nov): test/small/idle-for-good | P1 |  |
| OR-723 | An engine exception in a walk read as how the walk ended:… | closed (25 Nov): test/small/walk-error | P1 |  |
| OR-725 | An act was checked against the whole legal list of the world… | closed (25 Nov): test/one-action | P2 |  |
| OR-726 | The player revision's remaining parts (split from OR-740, closed 26 Nov): the… | closed (28 Nov): test/small/player-revision | P1 |  |
| OR-740 | A complete player revision (the fifth review's step 1): one typed, immutable… | closed (26 Nov): test/small/player-revision | P1 |  |
| OR-745 | The page cold play's driver spec red on the nightly of 25… | closed (29 Nov, nightly-1129): test/page-walk-browser | P2 | testing |
| OR-749 | A fight begun by the company's own Attack opens on a line… (cold play) | closed (19 Dec, polish-1219): test/small/fight-onslaught-once | P2 | fights |
| OR-760 | The way back down is the expedition's tax (the cold play of… | closed (25 Nov, down-1125): test/features/world/the-way-down.pin | P1 |  |
| OR-770 | A new life chosen before the engine's seed has come is rolled… | closed (25 Nov) | P2 |  |
| OR-771 | Hessel placed as a city (h14) gave its innkeeper, merchant and priest… | closed (25 Nov): data/adventures/hessel/placed.kyr | P1 |  |
| OR-772 | A world whose first town was founded as a fortress, and drawn… | closed (25 Nov) | P0 |  |
| OR-782 | A journey step not offered said every row that sets a thing… | closed (25 Nov): test/tailrace | P3 |  |
| OR-790 | Campaign isolation at the caches: a parse, a compiled module and the… | closed (26 Nov, kyr-1126): test/small/kind-definition-keys | P1 |  |
| OR-800 | Rows that leave come anywhere among the rest (the owner's playtest, 25… | closed (26 Nov): test/small/leave-last | P1 |  |
| OR-801 | A trader's wares were rows of the place, one Buy and one… | closed (26 Nov): test/small/leave-last | P1 |  |
| OR-802 | An important question's row is cut short with "…" at a phone's… | closed (26 Nov): test/small/question-title | P1 |  |
| OR-803 | The first town knows too much and is busy with strangers (the… | closed (26 Nov): test/small/town-knows-less | P1 |  |
| OR-804 | Two rows open the map on the first town's landing (the owner's… | closed (26 Nov): test/small/one-map-row | P1 |  |
| OR-810 | The world map draws the world's truth, not the character's knowledge (the… | closed (25 Nov): test/small/map-draws-knowledge | P1 |  |
| OR-812 | Wild country named for a town the company has not heard of… | closed (26 Nov): test/small/map-draws-knowledge | P2 |  |
| OR-830 | Pressing on was stopped by rules kept in each client, none reading… (cold play) | closed (26 Nov): test/small/press-on | P1 |  |
| OR-840 | The map's card set out by a derivation of its own, not… | closed (26 Nov) | P1 |  |
| OR-841 | A row's aside cut to a stub on a phone: beside the… | closed (26 Nov) | P2 |  |
| OR-842 | A map card taller than the room above the dock was cut… | closed (26 Nov) | P2 |  |
| OR-843 | The encyclopedia too different from the game (the owner's note, 26 November:… | closed (26 Nov) | P1 |  |
| OR-844 | The map's zoom control (Nearer, Further, back to you) stood in the… | closed (26 Nov) | P2 |  |
| OR-850 | Interlocutors ask the company in turn (the owner, 26 November: "enabling interlocutors… | closed (26 Nov, talk-1126): test/features/choice/asked-in-turn.pin | P1 |  |
| OR-851 | A puzzle posed in talk, in the reference game: the shrine-keeper tells… | closed (26 Nov, talk-1126): test/features/world/the-herb-wife-asks.pin | P1 |  |
| OR-852 | Teaching for a price that changes what the character notices: the herb-wife… | closed (26 Nov, talk-1126): test/features/world/the-herb-wife-asks.pin | P1 |  |
| OR-853 | Put questions in an existing adventure: the Liberty of the Ice's Magister… | closed (26 Nov, talk-1126): test/liberty-of-the-ice-small | P2 |  |
| OR-860 | The chart went through every way of the world for the sites… | closed (26 Nov): test/screen-oracle | P2 |  |
| OR-861 | Every member's sheet on every page asked what a skill would open… | closed (26 Nov): test/screen-oracle | P2 |  |
| OR-862 | A chart kept from an earlier world differed from the same chart… | closed (26 Nov): test/screen-oracle | P2 |  |
| OR-863 | The screen went through every entity of the world, and copied every… | closed (26 Nov): test/screen-oracle | P2 |  |
| OR-864 | What an offered act would teach the company (Outcome.foreseen, Knowing.teaches: the Atlas's… | closed (26 Nov): test/screen-oracle | P2 |  |
| OR-870 | The depth said at the head of the page was wrong below… | closed (26 Nov): test/depth | P2 |  |
| OR-871 | Following an aim that names a site, nothing led toward it: an… | closed (26 Nov): test/town-return | P1 |  |
| OR-872 | Set out now waited the whole drawing of the country, ten seconds,… | closed (26 Nov): test/set-out-now-browser | P1 |  |
| OR-874 | Come back to the sky in creation (Escape from the calling), the… | closed (26 Nov): test/naming-browser | P2 |  |
| OR-880 | The gold led to where someone truly stood, not where the character… | closed (26 Nov): test/small/gold-last-seen | P1 |  |
| OR-881 | Where someone or something an aim names is, still read of the… | closed (26 Nov): test/small/gold-whereabouts | P2 |  |
| OR-882 | OR-741's slice of narration and perception: the narrator (an observation's definition, the… | closed (26 Nov): src/presentation/company-senses.ts | P2 |  |
| OR-890 | What a foe means to do read as the same few words… | closed (26 Nov): test/small/telegraphs | P2 |  |
| OR-891 | A check made in a conversation was told with its dice by… | closed (26 Nov): test/small/talk-roll-said | P2 |  |
| OR-892 | Every fight not authored to end otherwise was fought to the last… | closed (26 Nov): test/small/morale-shaken | P2 |  |
| OR-901 | The purse rose one coin more than a find's total said (cold… (cold play) | duplicate of OR-8007 (17 Dec) | P2 | lodging |
| OR-910 | A question put to someone by what they are, not by the… | closed (26 Nov): test/small/question-title | P2 |  |
| OR-930 | A way out toward the aim, gold on the page, was led… | closed (26 Nov): test/small/led-way-out-last | P1 |  |
| OR-940 | A bridge, ford, wood or pass road told apart from its likes… | closed (26 Nov): test/small/map-draws-knowledge | P1 |  |
| OR-941 | A road's milestone stayed in the Notes for good (OR-810): "The north-west… | closed (26 Nov): test/small/map-draws-knowledge | P2 |  |
| OR-942 | A site's name, as told, named a town not yet seen (OR-812's… | closed (26 Nov): test/small/map-draws-knowledge | P2 |  |
| OR-950 | The gold led no way out toward a town an aim's own… | closed (26 Nov): test/small/gold-last-seen | P1 |  |
| OR-951 | The kin opening's way home was lost (OR-880): the drover's son, never… | closed (26 Nov): test/honest-start | P1 |  |
| OR-952 | Kyr's entry (src/lang/index) throws when it is the first of the language… | duplicate (1 Dec, register-1201) | P3 | layers |
| OR-960 | The page drew its own long words for a talk led with… | closed (26 Nov): test/offer-parity | P2 |  |
| OR-961 | The page's menu drew a way out into the country led in… | closed (26 Nov): test/offer-parity | P2 |  |
| OR-962 | The 26 November nightly's walks stale against OR-801, OR-802 and OR-841: a… | closed (26 Nov): test/journey-receipt | P1 |  |
| OR-970 | A way through wild country was told with a town the company… | closed (26 Nov): test/vantage | P1 |  |
| OR-971 | The gold held the company where it had last seen someone it… | closed (26 Nov): test/gold-riddle-way | P1 |  |
| OR-972 | A town named in a fact the company knows was not on… | closed (26 Nov): test/weir-resumed | P1 |  |
| OR-973 | Walks stale against the map drawing what the company knows (OR-810, OR-811,… (cold play) | closed (19 Dec, defects2-1219): test/lesson-successor | P1 | testing |
| OR-974 | The reader at 390x844: in a fight the company is not seen… | closed (26 Nov): test/reader-browser | P2 |  |
| OR-1001 | A likeness's pip was the page's own fold of the acts the… | closed (26 Nov): test/small/likeness-pip | P1 |  |
| OR-1070 | A companion's portrait is not always drawn, or drops out for one… | closed (26 Nov): test/features/character/company-faces.pin | P1 |  |
| OR-1072 | The title offers exactly Continue, New Game, Options and Quit (the owner:… | closed (26 Nov, title-1126): test/features/interface/title-four.pin | P1 |  |
| OR-1073 | The backstage is still a mess and needs a lift (the owner):… | closed (26 Nov, title-1126): web/reader/folio.css | P2 |  |
| OR-1074 | The starting area is too full (the owner: "ideally in the starting… | closed (26 Nov, start-1126): test/small/reference-start | P1 |  |
| OR-1075 | The company is sent on random, pointless fetch quests with no meaningful… | closed (26 Nov, start-1126): test/features/world/the-start-is-the-dungeon.pin | P1 |  |
| OR-1076 | Four adventure branches held, not integrated (adventure/wet-drusilla, over-exall, windfall, the-going-bank): new world… | superseded (26 Nov) | P3 |  |
| OR-1081 | A new life does not start poor: what it carries and can… | closed (26 Nov, start-1126): test/features/world/the-start-is-the-dungeon.pin | P1 |  |
| OR-1082 | Specific questions about the world are offered before the character has any… | closed (30 Nov, gate-1130): test/first-town-grounds | P1 | grounded-questions |
| OR-1084 | The lenses' rail in the resting scene, folded to one emblem (the… | closed (26 Nov, title-1126): test/small/folded-rail | P2 |  |
| OR-1085 | The page is not scaled for a tablet: at 820x1180 the title… | closed (26 Nov): test/scale-browser | P1 |  |
| OR-1086 | Narration's measure too long on a tablet: full-width paragraphs at 820 px… | closed (26 Nov): web/reader/scale.css | P2 |  |
| OR-1087 | The lenses' dock sits small at the very bottom on a tablet,… | closed (26 Nov): test/scale-browser | P2 |  |
| OR-1088 | Conversation pages lose the speaker: a large, faint name in a black… | closed (26 Nov): test/talk-composed-browser | P2 |  |
| OR-1089 | Creation's Ready page (#13) looks empty: the clouds and the bottom bar,… | closed (26 Nov): web/reader/creation.css | P2 |  |
| OR-1090 | The folio's parchment against the black table is a flashlight in the… | closed (26 Nov): test/small/folio-inks | P2 |  |
| OR-1091 | Contact sheets are hard to read as a review: shots unlabelled beyond… | closed (26 Nov): scripts/contact-sheets.ts | P2 |  |
| OR-1092 | The conversation page looks broken where its speaker has no portrait: its… | closed (26 Nov): test/talk-composed-browser | P1 |  |
| OR-1098 | Slice 0: the censuses: a spec printing every catalog ability as an… | closed (26 Nov): test/small/abilities-said | P2 |  |
| OR-1099 | Slice 1: reading by art: a spell granting lore (Comprehend Languages) reads… | closed (26 Nov): test/features/world/reading-by-art.pin | P2 |  |
| OR-1100 | Slice 2: fire meets things: any fire, a torch's or a spell's,… | closed (26 Nov): test/features/world/fire-meets-things.pin | P2 |  |
| OR-1101 | Slice 3: the spell foreseen: Resolve invoke's world changes given to Outcome… | closed (26 Nov): test/features/world/the-spell-foreseen.pin | P2 |  |
| OR-1103 | Slice 5: open and seal a way: Try opening and Try sealing… | closed (26 Nov): test/small/opened-by-art | P2 |  |
| OR-1118 | The folio's parchment is flat: one solid cream, pure black ink, no… | closed (26 Nov) | P2 |  |
| OR-1119 | Opening the Book from the dark world is a flashlight in the… | closed (26 Nov): test/small/no-flash | P2 |  |
| OR-1120 | Creation reads as a web form: its choices sit in a dark… | closed (26 Nov) | P2 |  |
| OR-1123 | The first scene flickers after setting out: the stock opening's Continue on… | closed (26 Nov): test/first-scene-browser | P1 |  |
| OR-1124 | The economy has no ladder above a poor start: a good day… | closed (27 Nov): test/small/reference-settlement | P1 |  |
| OR-1125 | The ladder's measure: expeditions to afford each rung, read from the gold-follower… | closed (27 Nov): test/small/quantity | P2 |  |
| OR-1127 | Rung-one goods for sale in the first town and its neighbours (mail,… | closed (26 Nov): test/small/reference-settlement | P2 |  |
| OR-1129 | The dungeon's treasure scaled by level to the ladder: the first level's… | closed (27 Nov): test/small/quantity | P2 |  |
| OR-1130 | A room kept at the inn (the long haul): rented by the… | closed (27 Nov): test/features/world/the-loft-kept.pin | P3 |  |
| OR-1132 | A question's talk row cut to its asker alone: the gold leads… | closed (19 Dec, polish-1219): test/small/question-title | P2 | talk-focus |
| OR-1133 | A fight's state cannot be read at a glance: from its frame… | closed (26 Nov): web/reader/fight.css | P1 |  |
| OR-1135 | Choice rows sometimes read as decoration: their selected and focused states are… | closed (26 Nov): web/reader/row.css | P2 |  |
| OR-1136 | Creation's steps look alike: Calling, Specialty, Learn, Before and Trade are indistinguishable… | closed (26 Nov) | P2 |  |
| OR-1140 | Open country drawn as a room: where no painting of a place's… | closed (9 Dec, defects-1222): test/small/open-never-a-room | P2 | paintings |
| OR-1150 | "Ask … for news" takes seconds to resolve (the owner: "multiple seconds… | closed (26 Nov): test/world-kept-once | P1 |  |
| OR-1180 | Talk from the resting scene with the lenses folded (OR-1084): a builder's… | closed (26 Nov): test/talk-reached-browser | P1 |  |
| OR-1181 | Two browser specs red on main: test/row-spacing-browser found Options' rows 16 and… | closed (26 Nov): web/reader/folio.css | P2 |  |
| OR-1182 | The interaction contract red on main: the folded lenses' diamond (OR-1084, data-action… | closed (26 Nov) | P2 |  |
| OR-1183 | Creation's rows run under its foot on a phone: a caster's hand… | closed (26 Nov): web/reader/creation.css | P2 |  |
| OR-1219 | A kept reading of a guarded room can outlive mutable fight state:… | closed (26 Nov) | P1 |  |
| OR-1221 | The effect language aimed at the world (L1, L2 of the research… | closed (26 Nov): test/small/abilities-touch-the-world | P2 |  |
| OR-1230 | A bestiary deployment census: how many of the catalog's 135 kinds the… | closed (26 Nov): test/small/deep-bestiary | P2 |  |
| OR-1232 | Dungeons deeper where shallow, in generated and intrinsic places alike (the owner,… | closed (26 Nov): test/small/deep-depth | P2 |  |
| OR-1234 | Far more fighting in the deep (the owner, 26 November: "add 3x-10x… | closed (26 Nov): test/small/deep-fights | P1 |  |
| OR-1235 | Danger at night, a little (AGENTS.md's starting world: "danger is genuine; roads… | closed (26 Nov): test/small/night-rovers | P2 |  |
| OR-1236 | Gnolls as the tenants of a combat place near the first town… | closed (26 Nov): test/small/gnoll-incomers | P2 |  |
| OR-1237 | A band told by a made-up plural of its kind: "The wolves… | closed (26 Nov): test/small/creature-presence | P1 |  |
| OR-1238 | The walks never went down into the deep, so the gate's walked… | closed (26 Nov): scripts/quantity/delver.ts | P1 |  |
| OR-1240 | Surfaces are earned: the kernel's fact earned(group, surface) (data/rules/core.kyr: the lenses, the… | closed (26 Nov, earn-1126): test/small/surfaces-earned | P1 |  |
| OR-1241 | The lenses and their diamond absent until earned (act II): the rail's… | closed (26 Nov, earn-1126): test/small/folded-rail | P1 |  |
| OR-1242 | The world map hidden while compactification holds, with no map row and… | closed (26 Nov, earn-1126): test/small/one-map-row | P1 |  |
| OR-1243 | The encyclopedia hidden until a library has been visited | closed (26 Nov, earn-1126): test/small/surfaces-earned | P2 |  |
| OR-1244 | One backstage page: while the journal is not earned the Book is… | closed (26 Nov, earn-1126): test/small/surfaces-earned | P2 |  |
| OR-1245 | The earned stage: every surface earned at once, the oracle's and a… | closed (26 Nov, earn-1126): test/small/surfaces-earned | P2 |  |
| OR-1248 | Place-marks horizontal and coloured, wherever a place is named | closed (26 Nov, earn-1126): test/small/place-marks | P2 |  |
| OR-1249 | The Atlas's colour only in its three marks: place-marks (horizontal), action-marks (vertical)… | closed (26 Nov, earn-1126): test/small/colour-grammar | P2 |  |
| OR-1253 | A lookout climbed shows its own neighbourhood, told once in words, without… | closed (26 Nov, earn-1126): test/vantage | P1 |  |
| OR-1271 | New Game's "Map (your saved game's)" choice is unintelligible: it is called… | closed (27 Nov): test/begin-flow | P1 |  |
| OR-1272 | Creation shows identity choices such as ancestry and gender as already chosen… | closed (27 Nov): test/small/creation-ways | P2 |  |
| OR-1274 | "Roll again" over a list shown in alphabetical order ("What did you… | closed (27 Nov): test/small/creation-ways | P1 |  |
| OR-1295 | Outside a fight, a row unfolds rows of its own ("Look at… | closed (27 Nov, flat-1126): test/small/one-flat-level | P0 |  |
| OR-1296 | Choosing a target in a fight extends a copy of the menu… | closed (27 Nov, flat-1126): test/small/whom-in-place | P1 |  |
| OR-1297 | The start still sends the company to the map: compactification's unity of… | closed (30 Nov, gate-1130): test/features/world/the-start-is-the-dungeon.pin | P1 | country |
| OR-1300 | Before the look lens is earned, the things at hand were out… | closed (26 Nov, flat-1126) | P1 |  |
| OR-1301 | A riddle's focus (the speaking door's words under the question it reads… | closed (9 Dec, riddle-1214): test/riddle-focus | P1 | rows |
| OR-1320 | The effect language cannot say what a resisted roll does to a… | closed (27 Nov): test/small/abilities-said | P1 |  |
| OR-1321 | The effect language cannot say what a successful save does beyond negating… | closed (27 Nov): test/small/abilities-said | P1 |  |
| OR-1322 | The effect language cannot filter its targets by a trait ("to each… | closed (27 Nov): test/small/abilities-said | P2 |  |
| OR-1323 | The effect language cannot say a removal by pattern (remove.pattern: every curse,… | closed (27 Nov): test/small/abilities-said | P2 |  |
| OR-1333 | One statement grammar: an ability's effect and an act's consequence are both… | closed (28 Nov, if-1128): test/small/if-in-consequences | P1 |  |
| OR-1337 | A skill check in conversation earns experience (the compactification's third stage: doc/design/direction-2026-11-26-compactification.md… | closed (27 Nov): test/features/character/creation-and-checks.pin | P2 |  |
| OR-1345 | A road's roll was keyed by time, not stable identity (AGENTS.md: random… | closed (27 Nov): test/small/road-fortune | P1 |  |
| OR-1346 | The Lull and the Banns at Hessel walked in by night: since… | closed (27 Nov) | P2 |  |
| OR-1347 | Hessel's chair runs at seven, and Mrs Cherrett is put to bed… | closed (9 Dec, defects-1221): test/small/hessel-chair-at-eight | P2 | dungeons |
| OR-1348 | A toll talked down came out otherwise in Larch: its customs-men no… | closed (27 Nov) | P3 |  |
| OR-1349 | A journey set upon on the way had no witness once a… | closed (27 Nov): test/small/set-upon | P1 |  |
| OR-1351 | A fight's blow spikes where several foe turns resolve in one request… | closed (27 Nov, spikes-1127): test/small/fight-reckoned-after | P2 |  |
| OR-1352 | A fight told one line per actor, cause then effect (the owner,… | closed (27 Nov, combat-1127): test/small/fight-line | P2 |  |
| OR-1353 | Foes in their likenesses, taking most of the fight's left side (the… | closed (27 Nov, spikes-1127): test/small/fight-portraits | P2 |  |
| OR-1360 | A relation written to what it already holds still counts as a… | closed (27 Nov): test/small/fact-unwritten | P1 |  |
| OR-1361 | A journey leg costs 53–96 ms against its 5 ms: each leg… | closed (27 Nov, legs-1127): test/journey-receipt | P1 |  |
| OR-1362 | The screen is built whole on every turn: itineraries across the region… | closed (1 Dec, register-1201): test/screen-oracle | P1 | incremental |
| OR-1363 | A world's assembly is quadratic: ModuleInstallations.populate tests every actor's goals and every… | closed (8 Dec, kept-1214): test/small/populate-newcomers | P1 | startup |
| OR-1366 | The 131 wrong-way layer edges fall in three clusters: direct Canon reads… | closed (27 Nov) | P2 |  |
| OR-1391 | Difficulty is bimodal: many trivial fights and a sudden lethal one (a… | closed (30 Nov, gate-1130): test/features/conflict/fights-foretold.pin | P1 | engagements |
| OR-1392 | The first dungeon's levels share one conflict grammar: each of its first… | closed (27 Nov) | P1 |  |
| OR-1395 | A cleared level changes, but unseen and costless: when the company leaves,… | closed (27 Nov) | P2 |  |
| OR-1400 | Three terminal walk specs depended on the runner's terminal settings: headless narration… | closed (27 Nov) | P2 |  |
| OR-1410 | The handbook and the player form a layer cycle: `src/handbook` imports presentation… | closed (27 Nov): test/small/layers | P2 |  |
| OR-1411 | The player reads voice, emblem and painting JSON or setting implementations directly,… | closed (27 Nov): test/small/layers | P2 |  |
| OR-1412 | Runtime, campaign and player condition queries read Canon and condition sense directly… | closed (27 Nov): test/small/conditions-port | P2 |  |
| OR-1430 | A fight a first-level company cannot win is said so before it… | closed (27 Nov, witness-1127): test/features/conflict/fights-foretold.pin | P1 |  |
| OR-1431 | A dangerous fight offers a response that is no attack beside the… | closed (27 Nov, witness-1127): test/small/fight-way-out | P1 |  |
| OR-1432 | The fight's first frame says what a skill or a look tells… | closed (27 Nov, foe-lore-1127): test/small/foe-lore | P2 |  |
| OR-1433 | The fight's first frame offers parley before a blow, the place's own… | closed (27 Nov, foe-lore-1127): test/features/conflict/words-before-blows.pin | P2 |  |
| OR-1435 | The experience gate's journey leg times the runner's path (Travel.step through PlaySession.leg),… | closed (27 Nov, legs-1127): scripts/quality/walk-timings.ts | P2 |  |
| OR-1436 | Most of a journey leg is the world's own act: on the… | closed (1 Dec, or1700-1201): test/reads-oracle | P1 | incremental |
| OR-1438 | A rule held idle on a part that asks of one thing… | closed (27 Nov, wakes-1127): test/rule-wakes-watches | P1 |  |
| OR-1441 | The corpse-lights (three wisps, OR-1230's addition to the barrow's halls) lay in… | closed (27 Nov) | P1 |  |
| OR-1443 | The robbers' captain, the reference dungeon's thinking inhabitant (the passage-grave, its first… | closed (27 Nov): test/features/conflict/parley.pin | P1 |  |
| OR-1444 | The king's door, the reference dungeon's maintained mechanism (between the halls and… | closed (27 Nov): test/features/world/kings-door.pin | P1 |  |
| OR-1445 | The five expeditions (OR-1390) answered what they met below in four ways… | closed (27 Nov): test/small/expedition-answers | P2 |  |
| OR-1448 | A deep level already known, with nothing changed on it, was crossed… | closed (27 Nov): test/features/world/known-way.pin | P2 |  |
| OR-1449 | What changed below while the company was away went unseen until it… | closed (27 Nov): test/features/world/delay-costs.pin | P2 |  |
| OR-1450 | The three clients (the page's engine, the terminal's session, the runner) are… | closed (27 Nov, parity-1127): test/focus-parity | P1 |  |
| OR-1451 | A conversation is the clients': whom the company is talking with, what… | closed (27 Nov, focus1-1127): test/focus-parity | P1 |  |
| OR-1460 | A process below cost nothing for being left: the newcomers stayed as… | closed (27 Nov): test/features/world/delay-costs.pin | P2 |  |
| OR-1462 | Abilities slice 2 (64647e63e) put a close look among every thing's tries… | closed (27 Nov): test/features/world/fire-meets-things.pin | P1 |  |
| OR-1480 | A proud creature with no authored tribute offers "Pay the price named",… | closed (19 Dec, polish-1219): test/small/tribute-named | P2 | engagements |
| OR-1490 | Several menus on one resting page, its items drawn from several sources… | closed (27 Nov): test/one-menu-census | P1 |  |
| OR-1491 | Lenses, the map and the rail without a find (the owner's playtest… | closed (27 Nov): test/one-menu-census | P1 |  |
| OR-1492 | The backstage is more than your character (the owner's playtest of 27… | closed (27 Nov): test/small/surfaces-earned | P1 |  |
| OR-1493 | Ovals for opponents' portraits in a fight (the owner's playtest of 27… | closed (27 Nov): test/small/fight-portraits | P2 |  |
| OR-1494 | The terminal and the runner do not draw the place's question (OR-1490):… | closed (27 Nov): test/small/one-projection | P2 |  |
| OR-1495 | A big place's question runs to many pages (Iscoed's green: the four… | closed (27 Nov): test/one-menu-census | P2 |  |
| OR-1501 | The reference game's first dungeon was hard to find: the fallen stones… | closed (27 Nov): test/features/world/the-stones-in-sight.pin | P1 |  |
| OR-1502 | Points of interest are not legible everywhere a company stands: after the… | closed (27 Nov): test/small/frontier | P2 |  |
| OR-1503 | The first town's one job was a fetch that ended where it… | closed (27 Nov): test/features/world/the-burners-bench.pin | P2 |  |
| OR-1504 | The page led round: a debtor's gold led to selling the torch,… | closed (27 Nov): test/small/debt-purse | P1 |  |
| OR-1505 | Three of the reference town's first-hour aims open nothing later play reads:… | closed (27 Nov): test/features/world/finds-open-the-deep.pin | P2 |  |
| OR-1506 | The first hour met only gold and blue above ground (the median… | closed (27 Nov): test/features/world/the-stones-in-sight.pin | P2 |  |
| OR-1520 | The five expeditions bring too little home to climb the ladder: on… | closed (27 Nov): test/small/quantity | P2 |  |
| OR-1560 | The keys' labels showed to a finger and hid from a keyboard:… | closed (27 Nov): test/small/key-labels | P2 |  |
| OR-1561 | A move aimed from a kind opened in a fight (a spell… | closed (27 Nov): test/small/whom-in-place | P2 |  |
| OR-1563 | Whom to strike stood away from the menu on a wide screen:… | closed (27 Nov): test/small/whom-in-place | P1 |  |
| OR-1564 | test/fight-geometry-browser holds nothing on main: its walk to the rats pressed Bask's… | closed (r5) · 27 Nov: test/fight-geometry-browser | P2 | fights |
| OR-1580 | The kernel still declares the two acts of conflict (split from BX-02) | closed (28 Dec, conflict-1228): test/rule-packages | P1 | architecture |
| OR-1600 | A move re-grounds most of what the company may do to find… | closed (27 Nov, perf2-1127): test/small/grounding-by-place | P1 |  |
| OR-1601 | The screen's chart is worked out again on 44 of the golden… | closed (27 Nov, perf2-1127): test/small/chart-kept-here | P2 |  |
| OR-1620 | The five expeditions' delver took up nothing but coins: its policy took… | closed (27 Nov): test/small/expedition-answers | P1 |  |
| OR-1621 | Trader 2 keeps a chest of the SRD's wonders "come up out… | closed (27 Nov): test/small/reference-settlement | P2 |  |
| OR-1622 | The reference dungeon is spent by the fourth expedition: on s0 the… | closed (27 Nov): test/features/world/the-deep-renewed.pin | P2 |  |
| OR-1680 | A fresh life was offered questions it had no grounds for, and… | closed (27 Nov): test/features/choice/grounded-questions.pin | P1 |  |
| OR-1681 | A row's words were cut short: the one choice row held one… | closed (27 Nov): test/small/row-words-whole | P1 |  |
| OR-1682 | The opening had no act of the engine's: its way on was… | closed (27 Nov): test/small/opening-goes-on | P1 |  |
| OR-1683 | New Game stood under Continue on the title wherever a game was… | closed (27 Nov): test/features/interface/title-four.pin | P2 |  |
| OR-1684 | Creation showed choices as made that the player had not made, with… | closed (27 Nov): test/small/creation-unsuggested | P1 |  |
| OR-1685 | With no surface earned the company's own page could not be reached… | closed (27 Nov): test/small/character-within-reach | P1 |  |
| OR-1687 | The first frame told the road's meeting twice: the opening said the… | closed (27 Nov): test/reference-opening | P1 |  |
| OR-1688 | The reference opening said one place and the aim another: come over… | closed (27 Nov): test/reference-opening | P2 |  |
| OR-1689 | The first aim could not be followed from the road: "Go to… | closed (27 Nov): test/reference-opening | P1 |  |
| OR-1690 | An aim's words carried a stranger's whole description: "Ask Finnan, woodwright at… | closed (27 Nov): test/reference-opening | P2 |  |
| OR-1700 | Of the schemas a move grounds again, most still come to nothing,… | closed (1 Dec, or1700-1201): test/small/query-proposals | P1 | incremental |
| OR-1740 | A world's first frame keeps the life it was told of past… | closed (28 Nov, heap-1128): test/life-let-go | P2 |  |
| OR-1741 | Deem keeps every expression it has parsed as its whole ohm MatchResult,… | closed (28 Nov, perf3-1128): test/small/cache-keys | P2 |  |
| OR-1742 | The caches of what was parsed and compiled are keyed by whole… | closed (28 Nov, perf3-1128): test/small/cache-keys | P2 |  |
| OR-1744 | The shared rules' parses copied whole for every install: ModuleBundle.loading read each… | closed (27 Nov): test/frozen-modules | P2 |  |
| OR-1745 | A country beyond a march leaves out every scenario already placed in… | closed (27 Nov): test/beyond-either-order | P2 |  |
| OR-1760 | A new life's first steps were unpainted one frame in five (171… | closed (27 Nov): test/features/world/painted-for-the-sky.pin | P1 |  |
| OR-1761 | A talk in a new life's first steps opened in type, with… | closed (27 Nov): test/features/character/a-portrait-for-anyone-met.pin | P1 |  |
| OR-1762 | Painting misses in a new life's first steps were not measured: the… | closed (27 Nov): scripts/quantity/painted.ts | P2 |  |
| OR-1764 | A country holds more people than the corpus has commoners of a… | closed (27 Nov): test/features/character/a-portrait-for-anyone-met.pin | P2 |  |
| OR-1781 | A company of one is offered what it gathers, takes or is… | closed (19 Dec, polish-1219): test/small/gather-unnamed | P2 | narration |
| OR-1782 | The Empty Seat could be placed only as a second city (ES-F01:… | closed (27 Nov): test/frontier | P1 |  |
| OR-1785 | The conversation census took a `said_` or `tried_` latch for no consequence… | closed (27 Nov, on the branch): test/small/conversation-consequence | P2 |  |
| OR-1786 | A chosen Mathematician could lose the perk that defines it (ES-F17): the… | closed (27 Nov, on the branch): test/small/mathematical-proof | P1 |  |
| OR-1787 | The Empty Seat's and the corpus vignettes' content defects (ES-F05, F08, F10):… | closed (27 Nov, on the branch): test/small/theemptyseat-conversations | P2 |  |
| OR-1800 | Creation stood on the country's painting, low in resolution, far, dark and… | closed (27 Nov): test/features/interface/creation-curtain.pin | P1 |  |
| OR-1801 | The first page of creation was a menu of ancestries that the… | closed (27 Nov): test/features/character/ancestry-cards.pin | P1 |  |
| OR-1802 | The encyclopedia's ancestry entries told how a people looks and lives together,… | closed (27 Nov): test/features/character/peoples-told.pin | P1 |  |
| OR-1803 | The title stood still but for embers going straight up: "Why isn't… | closed (27 Nov): test/features/interface/embers-wind.pin | P2 |  |
| OR-1804 | "Studio stab could be more interesting" (the owner's play, 27 November) | closed (27 Nov): test/features/interface/identity-stabs.pin | P2 |  |
| OR-1821 | A far story's words are told to a company that is nowhere… | closed (28 Nov, horizons-1128): test/lazy-placements | P2 |  |
| OR-1822 | Lazy placements' remainder (SP-02's second slice): a story whose people act on… | closed (29 Nov): test/lone-thief-bands | P2 |  |
| OR-1830 | The encyclopedia changes register when it opens (the owner, 27 November, late:… | closed (28 Nov, folio-1128): test/small/encyclopedia-register | P1 |  |
| OR-1832 | The fight's "Against you" set in ember (fight.css .side.foes::before), words in a… | closed (28 Nov, folio-1128): test/small/colour-grammar | P2 |  |
| OR-1841 | `If` beyond an act's consequences: a guard in a Topic's `On discuss`,… | closed (29 Nov, lang-2-1129): test/small/if-in-effects | P2 |  |
| OR-1842 | The corpus's ladders written with `If`, where it reads better: a census… | closed (29 Nov, lang-7-1129): test/small/kyr-modern | P3 |  |
| OR-1850 | The cold-play page runner's driver (test/support/mono-driver.ts, MonoDriver.act) times out clicking a thing's… | closed (r5): test/page-walk-browser | P1 | testing |
| OR-1851 | The barrow's rats are offered as "Attack the rats · Easily won:… | closed (28 Nov): test/small/foe-intents | P1 |  |
| OR-1852 | A trader's Trade lists a Haggle row for every ware (21 at… | closed (28 Nov): test/small/haggle | P2 |  |
| OR-1854 | The barrow's forecourt zombies attack as the company enters, and the row… | closed (28 Nov): test/small/foreboding | P2 |  |
| OR-1855 | A fight with five rats took about ten rounds of letting the… | closed (28 Nov): test/small/morale-shaken | P2 |  |
| OR-1856 | The brothers' errand is split over two places and two orders: the… | closed (28 Nov): test/features/world/the-writing-copied-where-cut.pin | P2 |  |
| OR-1857 | An act whose consequence brings a fight says nothing of it in… | closed (28 Nov): test/small/wandering | P2 |  |
| OR-1858 | A fight the company cannot hurt is a slog: three banshees resisting… | closed (28 Nov): test/small/expedition-caution | P2 |  |
| OR-1859 | A way into the dungeon is named as a way out: at… | closed (28 Nov): test/features/world/the-stair-both-ways.pin | P2 |  |
| OR-1860 | The world gate's five expeditions on the reference seed (s0) end at… | closed (28 Nov): test/small/expedition-caution | P1 |  |
| OR-1862 | A way out of a dungeon the company has secured (a rope… | closed (28 Nov): test/descents | P3 |  |
| OR-1863 | A fight's telegraphs and warnings in words the kind does not have:… | closed (9 Dec, defects-1222): test/small/telegraphs | P2 | engagements |
| OR-1864 | The first band of each of the deep's levels fights to the… | closed (28 Nov): test/features/world/the-deep-renewed.pin | P2 |  |
| OR-1870 | A pile of finds is taken up one act at a time:… (cold play) | closed (28 Nov): test/features/interface/routine-in-one-act.pin | P2 |  |
| OR-1873 | Who goes first is asked of every hazard on a way, one… | closed (28 Nov): test/small/goes-first | P2 |  |
| OR-1880 | The rail as the owner set it (27 November, late, refining one… | closed (28 Nov, rail-1128): test/small/folded-rail | P1 |  |
| OR-1882 | A perk chosen at creation was never held in play: CompanyChoices, which… | closed (28 Nov, rail-1128): test/small/folded-rail | P1 |  |
| OR-1883 | Climbing to a high spot told the view as a fold-out of… | closed (28 Nov, rail-1128): test/panorama | P1 |  |
| OR-1890 | A careful company makes no headway in the reference dungeon: the five… | closed (28 Nov): test/small/expedition-caution | P1 |  |
| OR-1900 | A new world's Kyr that templates write is still filled as text… | closed (28 Nov, tmpl-1128): test/generated-ir | P2 |  |
| OR-1901 | A module compiled before is kept by its texts, and its semantic… | closed (28 Nov): test/small/compiled-files | P2 |  |
| OR-1910 | Each expedition after the first walked the same woods and rooms down… | closed (28 Nov): test/descents | P2 |  |
| OR-1920 | The reference seed's careful company (s0) makes one fight a trip in… | closed (28 Nov): test/small/expedition-caution | P1 |  |
| OR-1921 | A fight reckoned fair is lost twice running: s4's adit goblins (three… | closed (28 Nov): test/small/expedition-caution | P2 |  |
| OR-1940 | The Delvers' mine under the old woods is told by its hillside:… | closed (28 Nov): test/small/deep-wooded | P2 |  |
| OR-1950 | The page refused to draw a room next to which two bands… | closed (28 Nov): test/small/drawn-first | P1 |  |
| OR-1951 | The careful company, whole, draws out what it cannot reckon and loses… | closed (28 Nov): test/small/heard-every | P2 |  |
| OR-1971 | The fight's turn (OR-1858) never came in a real slog: on the… (cold play) | closed (28 Nov): src/fight-turn.ts | P1 |  |
| OR-1972 | A life begun through creation is given an origin whose first goal… (cold play) | closed (28 Nov): data/generation/town/woods.kyrt | P1 |  |
| OR-1973 | The ancestry cards that turn to encyclopedia pages show demographics and sociology… | closed (28 Nov): test/features/character/ancestry-cards.pin | P1 |  |
| OR-1974 | A turned ancestry card cannot be paged to the next: to compare… | closed (28 Nov): test/features/character/ancestry-cards.pin | P2 |  |
| OR-1975 | Creation's consequential choices are made blind on touch: a single tap commits… | closed (28 Nov): test/small/creation-press | P1 |  |
| OR-1976 | The astronomy instrument cannot be browsed: the skies cannot be looked across… | closed (28 Nov): test/small/creation-press | P2 |  |
| OR-1991 | An aim toward a place under the ground is gilded only from… | closed (9 Dec, defects-1224): test/small/aim-below-gilded | P2 | journeys |
| OR-2010 | The Kyr lint read a question put as an act with nothing… | closed (28 Nov): test/small/put-question-lint | P2 |  |
| OR-2011 | The Empty Seat's unvisited station wing (theemptyseat__station_offstage) had no place in the… | closed (28 Nov): test/small/theemptyseat-expedition | P2 |  |
| OR-2012 | Creation's perk step drew its five perks (one of each Atlas family)… | closed (28 Nov): test/small/creation-question | P2 |  |
| OR-2013 | The long descents' records of a1 (the king-barrow) and d4 (the Stone-Singers'… | closed (28 Nov): test/descent | P2 |  |
| OR-2017 | Moves with nothing worth going to in reach in the first hour… | closed (18 Dec, blank-1218): test/features/character/first-hour.pin | P2 | looking |
| OR-2018 | The nightly's browser lane is red wide: 27 of 55 in shard… | duplicate (16 Dec) | P2 | testing |
| OR-2030 | A blue question named what only its answer tells: in Finnan's house,… | closed (28 Nov): test/atlas-epistemology | P2 |  |
| OR-2031 | A blue question asked after its own answer: "Ask Thea about the… | closed (28 Nov): test/atlas-epistemology | P2 |  |
| OR-2032 | A fellow's calling question named a particular the company had never met:… | closed (28 Nov): test/atlas-epistemology | P3 |  |
| OR-2033 | Every coloured claim carries its justification: for each aspect of each act,… | closed (28 Nov): test/small/atlas-grounds | P2 |  |
| OR-2036 | The followed aim had no gold for seventeen steps of the census's… | closed (28 Nov, matrix-1128): test/atlas-epistemology | P2 |  |
| OR-2054 | The instruments are stale where they summarise: STATUS.md still dates itself 23… | closed (30 Nov, status-1130): test/small/status-page | P1 | docs |
| OR-2060 | The screen, the glance, the narrator's leaf and the menu tree derived… | closed (28 Nov): test/small/player-revision | P1 |  |
| OR-2070 | A rule that reads through a query is woken by every write… | closed (1 Dec): test/small/rule-solve-held | P2 | layers |
| OR-2071 | A timer on the watch is solved every watch it waits: hunger,… | closed (29 Nov, perf-1129): test/small/rule-timers | P2 | layers |
| OR-2080 | A thing at hand that holds one act is listed by its… | closed (30 Nov, gate-1130): test/small/key-acts-reached | P1 | pastimes |
| OR-2081 | Disclosures left in the telling (OR-71's remainder): How it fell in a… | closed (1 Dec): test/small/talk-roll-said | P1 | narration |
| OR-2083 | The studio's mark in a browser (OR-37's remainder): the first frame painted… | closed (29 Nov, nightly-1129): test/studio-first-frame-browser | P1 | startup |
| OR-2090 | The reference game's core (the owner, 28 November, "really dialing things back":… | closed (28 Nov): test/features/character/the-core.pin | P1 |  |
| OR-2091 | The page leads a light calling to its death at a coin's… | closed (28 Nov, survive-1128): test/features/conflict/words-at-a-cost.pin | P1 |  |
| OR-2092 | The world gate's five careful expeditions (scripts/quantity/expeditions.ts, the gold-follower that fights only… | closed (28 Nov, survive-1128) | P1 |  |
| OR-2093 | A thief's locks never came up in the reference game's first hour:… | closed (28 Nov): test/features/character/the-thief-first-hour.pin | P2 |  |
| OR-2094 | A monk's tumbling came up nowhere in a generated world: only authored… | closed (28 Nov): test/features/character/the-monk-first-hour.pin | P2 |  |
| OR-2095 | A thief's stealth never comes up in the reference game's first hour:… | closed (29 Nov, barrow-1129): test/features/conflict/going-in-unseen.pin | P2 |  |
| OR-2096 | The page leads round in the barrow's first level: on s0, come… | closed (29 Nov): test/porthalen-hall | P2 |  |
| OR-2100 | `scripts/support health` printed its evidence to a person: every source's blob hash,… | closed (28 Nov): test/small/project-health | P2 |  |
| OR-2101 | The instruments have no shared terminal face: health, the planning views, the… (cold play) | closed (29 Nov): test/small/stats-page | P3 |  |
| OR-2103 | A turn of speech in a talk runs long and is told… | closed (28 Nov): test/features/interface/speech-in-turns.pin | P1 |  |
| OR-2104 | A page of the beginning does not say what to do: the… | closed (28 Nov): test/features/interface/the-beginning-says-how.pin | P1 |  |
| OR-2107 | The SRD peoples' ability modifiers are not the SRD's: the catalog's elf,… | closed (28 Nov, srd-1128): test/small/people-facts | P3 |  |
| OR-2108 | A rail mark with no pip lights on hover as if it… | closed (28 Nov): test/small/folded-rail | P1 |  |
| OR-2109 | From the owner's own path (the page, a life begun through creation,… | closed (30 Nov, gate-1130): test/features/world/gold-to-the-deep.pin | P1 | gold-thread |
| OR-2120 | A placement taken up by the command that brings the company onto… | closed (28 Nov, horizons-1128): test/lazy-placements | P2 |  |
| OR-2130 | The gold stopped short of the stair for four of the five… | closed (28 Nov, matrix-1128): test/features/world/gold-to-the-deep.pin | P1 |  |
| OR-2132 | Lambert on the ledge says "If we find him, we bring him… | closed (10 Dec, bugs-1219): test/ledge-companion | P2 | dungeons |
| OR-2134 | A Kyr template written beside a generated deep place cannot name its… | closed (29 Nov, lang-13-1129): test/small/deep-beside | P2 |  |
| OR-2151 | The adventures share shapes written again each time: about fifteen of those… | closed (28 Nov): test/features/world/silent-bell-staged.pin | P2 |  |
| OR-2152 | A situation cannot be invoked from Kyr: it is installed only by… | closed (28 Nov): test/small/stagings | P2 |  |
| OR-2155 | The engine writes scenario Kyr as text: 60 files of src emit… | closed (29 Nov, lang-9-1129): test/small/kyr-writers | P2 |  |
| OR-2157 | The engine's commands are strings no Kyr grammar reads (`field_spell(a,b,c)`, `use_item(x,y)`), and… | closed (29 Nov, lang-5-1129): test/small/mercy-commands | P2 |  |
| OR-2162 | The Ash's Count is written forty times: count.kyr in 40 of the… | closed (29 Nov, tide-1129): test/ash-count-replay | P2 |  |
| OR-2164 | A staging's bindings are not in Kyr's symbol table as references: the… | closed (29 Nov, lang-11-1129): test/small/kyr-symbol-table | P3 |  |
| OR-2210 | Gosse's Company's mage hears nothing at the old step unless keen-eyed: voice_step… | closed (29 Nov, tide-1129): test/gosses-company-voices | P3 |  |
| OR-2223 | A row says one thing at one depth: its label is its… | closed (28 Nov): test/small/row-depths | P2 |  |
| OR-2224 | The page's periodic background highlightings flatten it where depth and texture are… | closed (28 Nov): test/features/interface/embers-particles.pin | P1 |  |
| OR-2225 | An accepted long press does not visibly commit: the row does not… | closed (28 Nov): test/features/interface/committed-press.pin | P1 |  |
| OR-2226 | The engine takes the same command twice back to back: a duplicate… | closed (28 Nov): test/small/repeat-refused | P2 |  |
| OR-2227 | Creation's "what did you do" step asks a question that must be… | closed (29 Nov, map-1129): test/features/interface/commit-grammar.pin | P1 | creation |
| OR-2228 | Within one segment the commit varies between a tap and a long… | closed (29 Nov, map-1129): test/features/interface/commit-grammar.pin | P1 | creation |
| OR-2240 | The generic runtime and player read the fantasy domain's rule constants from… | closed (28 Nov): test/small/canon-ports | P2 |  |
| OR-2250 | Four callings offered to every new life, in every drawn country (the… | closed (28 Nov): test/creation-conformance | P1 |  |
| OR-2251 | The calling chosen by its figure (the owner, 28 November, evening: "little… | closed (28 Nov): test/calling-figures-images | P2 |  |
| OR-2252 | The studio's stab, Kyr's own, shown only where there is useful work… | closed (28 Nov): test/features/interface/identity-stabs.pin | P2 |  |
| OR-2253 | The game's own stab, tiny, after the studio's (the owner: "then the… | closed (28 Nov): test/features/interface/identity-stabs.pin | P2 |  |
| OR-2256 | Creation's last page used the menu to tell the life made: a… | closed (28 Nov): test/features/interface/creation-stages.pin | P1 |  |
| OR-2260 | The Kyr corpus wrote by hand what the language says plainly: a… | closed (28 Nov, modern-1128): test/small/kyr-modern | P3 |  |
| OR-2270 | A row's second look on a touch screen: the page says a… | closed (28 Nov): test/small/press-hold | P2 |  |
| OR-2271 | Three of the golden walk's intents are still wider than one of… | closed (28 Nov): test/small/row-depths | P3 |  |
| OR-2280 | A world's compiled modules were kept in the process beside the disk's… | closed (28 Nov, memory-1128): test/small/cache-keys | P2 |  |
| OR-2281 | The parses of a world's texts were kept in the process beside… | closed (28 Nov, memory-1128): test/small/cache-keys | P2 |  |
| OR-2282 | What each act's check looked up was kept as it was made:… | closed (28 Nov, memory-1128): test/small/checked-actions | P2 |  |
| OR-2283 | ModuleBundle's own caches were still keyed by whole texts (OR-1742's remainder): a… | closed (28 Nov, memory-1128): test/small/cache-keys | P2 |  |
| OR-2286 | Whether a world needs its initial facts after it is built: module.initial… | closed (28 Nov, memory-1128): test/author-lint | P3 |  |
| OR-2287 | A world's memory was held by no gate: the experience gate's heap… | closed (28 Nov, memory-1128): scripts/quality | P2 |  |
| OR-2290 | A long press held past its take and let go over the… | closed (28 Nov): test/features/interface/committed-press.pin | P1 |  |
| OR-2310 | Openings: several confined beginnings, each a staging (the undercroft beneath the shrine,… | closed (29 Nov, openings2-1129) | P1 |  |
| OR-2320 | The undercroft, the first opening (OR-2310's first part): shut in under the… | closed (29 Nov, undercroft-1128): test/features/world/the-undercroft.pin | P1 |  |
| OR-2321 | A life begun in the dark was shown what it could not… | closed (29 Nov): test/features/world/the-undercroft.pin | P2 |  |
| OR-2322 | The strict Atlas grounds failed on two ordinary rows: a way toward… | closed (29 Nov): test/features/world/the-undercroft.pin | P2 |  |
| OR-2324 | A person's row drawn by the act within it opens their talk,… | closed (7 Dec, talk-1213): test/small/question-asked-at-a-press | P1 | talk-focus |
| OR-2326 | The aim's way was worked out through a passage the company has… | closed (9 Dec): test/small/aim-by-known-ways | P2 | gold-thread |
| OR-2340 | One of the four is titled with its person's name doubled and… | closed (19 Dec, polish-1219): test/small/question-title | P2 | rows |
| OR-2350 | The rule of what the world keeps is not stated where authors… | closed (29 Nov): doc/authoring | P2 |  |
| OR-2360 | No one page shows what the instruments last measured: the experience gate's… | closed (29 Nov): test/small/stats-page | P2 |  |
| OR-2361 | `kyrie stats` did not exist (AU-11): an author could not see the… | closed (29 Nov): test/small/corpus-counts | P3 |  |
| OR-2362 | `scripts/support health` printed every tree in full by default (each part, its… | closed (29 Nov): test/small/stats-page | P2 |  |
| OR-2391 | test/opening-browser's "begins a life with who you are" red on main since… | duplicate (1 Dec, register-1201) | P2 | peoples |
| OR-2393 | The pack's last tile stands past the safe zone's foot at 1180… | closed (19 Dec, defects-1219): test/safe-zone-browser | P2 | rows |
| OR-2394 | The company's faces in a fight are square: the parchment fight's plates… | closed (r5) · 29 Nov: test/portrait-geometry-browser | P2 | rows |
| OR-2395 | test/foreground-browser's a1 walk cannot press the rail's explore mark once the lenses'… | closed (29 Nov, nightly-1129): test/one-menu-census | P3 | testing |
| OR-2396 | The nightly's browser lane spent its minutes waiting out limits and beginning… | closed (29 Nov, lower-1129): test/map-set-out | P2 |  |
| OR-2400 | A game kept with placements held back held the machine's paths: PendingPlacements… | closed (29 Nov, horizons2-1129): test/drawn-replay | P2 |  |
| OR-2401 | A module joined under way kept the one before it alive for… | closed (29 Nov, horizons2-1129): test/rule-wakes-watches | P2 |  |
| OR-2410 | A page's row before play carries no act: OpeningPages' PageRow (the title's,… | closed (29 Nov, arch2-1129): test/small/page-acts | P2 | typed |
| OR-2411 | Creation's paging and its edge are the page's: a step's cards are… | closed (29 Nov, arch2-1129): test/small/creation-pages | P2 | creation |
| OR-2413 | What the scene tells is composed by each client: the painted page… | closed (29 Nov, arch4-1129): test/small/scene-told | P2 | scene-acts |
| OR-2416 | The Spectrum leaves the end of a life (Stage.mode 'fallen', BookStage.Ending) to… | closed (29 Nov, arch-1129): test/small/ending-page | P2 | spectrum |
| OR-2417 | Opened from its files (playing needs no server), the Spectrum shows its… | closed (29 Nov, zxclean-1129): test/spectrum-browser | P3 | spectrum |
| OR-2418 | The four's words differ between the clients: the painted page draws the… | closed (29 Nov, spectrum2-1129) | P2 |  |
| OR-2420 | The hole, the second opening (OR-2310's part): "it began the morning an… | closed (29 Nov): test/features/world/the-hole.pin | P1 |  |
| OR-2421 | The ravine, the third opening (OR-2310's part): fallen into a ravine in… | closed (29 Nov): test/features/world/the-ravine.pin | P1 |  |
| OR-2422 | The dark frame said the dark three times over the one sentence… | closed (29 Nov): test/small/dark-told | P2 |  |
| OR-2423 | A place with no way out to be seen was not shut… | closed (29 Nov): test/features/world/the-ravine-opening.pin | P2 |  |
| OR-2429 | A species written `like` another is drawn as the other: the ravine's… | closed (9 Dec, defects-1221): test/small/species-own-looks | P2 | creatures |
| OR-2430 | Lead rules that point at each other in the reference game's first… | closed (1 Dec, start2-1201): test/gold-rounds | P3 | journeys |
| OR-2440 | The mystic, the sixth of the owner's callings, has no calling under… | closed (29 Nov): test/small/power-mind-thrust | P2 |  |
| OR-2441 | The owner's six calling figures (the owner, 29 November: a new assets/classes.png,… | closed (29 Nov): test/calling-figures-images | P2 |  |
| OR-2460 | The corpus's pairs of acts that differ only by one condition (some… | bankrupt (29 Nov) | P3 |  |
| OR-2480 | The making's steps shown as phases (the owner, 29 November: "Incidentally let's… | closed (29 Nov): test/features/interface/creation-phases.pin | P2 |  |
| OR-2481 | The calling as an instrument, and its figure the life's tiny indicator… | closed (29 Nov): test/features/character/calling-instrument.pin | P2 |  |
| OR-2482 | Creation's lists laid out unalike: a caster's art, the trade and what… | closed (29 Nov) | P3 |  |
| OR-2483 | The jump in brightness from the dark stage to the parchment (the… | closed (29 Nov): test/small/folio-inks | P3 |  |
| OR-2484 | The ready page on an upright tablet drew the life made over… | closed (29 Nov) | P2 |  |
| OR-2485 | A place's head (its name, where and when, the purse) stood over… | closed (29 Nov): test/small/contrast-measure | P2 |  |
| OR-2486 | A strengthened title lockup (the external design review, 29 November) | decided (29 Nov) | P3 |  |
| OR-2487 | The sign step's stars toned down (the external design review, 29 November) | decided (29 Nov) | P3 |  |
| OR-2488 | Controls moved to the foot of the screen for the thumb's reach… | decided (29 Nov): test/scale-browser | P3 |  |
| OR-2489 | The stages' rail on an upright tablet wrapped its last stage (Set… | closed (29 Nov) | P2 |  |
| OR-2490 | A world's views of a list it had written were built again… | closed (29 Nov): packages/kyr-lang/src/fact-lineage.ts | P2 |  |
| OR-2491 | A kept reading's comparison went through both worlds' whole lists of a… | closed (29 Nov): packages/kyr-lang/test/fact-lineage.test.ts | P3 |  |
| OR-2492 | A journey projected the whole of the player's company again on every… | closed (29 Nov): test/projection | P2 |  |
| OR-2493 | A watch's rules were gone through whole twice a watch, and the… | closed (29 Nov): packages/kyr-lang/test/fact-lineage.test.ts | P3 |  |
| OR-2500 | A speaker's turn says more than three things: three sentences carried five… | closed (29 Nov): test/features/interface/speech-latch.pin | P1 |  |
| OR-2501 | Words told after what the speaker does were never held to a… | closed (1 Dec, cl31-1201): test/features/world/the-herb-wife-asks.pin | P1 | talk-focus |
| OR-2502 | No prose rule reads what people say: the first-hour ratchets (clause load,… | closed (29 Nov): test/small/speech-prose | P2 |  |
| OR-2503 | The first hour's speakers break the prose rules: the shrine's keeper "will… | closed (29 Nov): test/first-hour-speakers | P2 |  |
| OR-2510 | Animated lights on creation, the title, the stabs and in play: the… | closed (29 Nov): test/small/no-flash | P1 |  |
| OR-2511 | The sign's sky whipped between viewports: the lens 480 ms eased out,… | closed (29 Nov): test/features/interface/sky-drift.pin | P1 |  |
| OR-2512 | The callings' figures as design-system elements, one tick larger (the owner, 29… | closed (29 Nov, callport-1129): test/features/character/calling-figure-mark.pin | P1 |  |
| OR-2513 | A calling's encyclopedia entry a page deep: an SRD statbox and definition,… | closed (29 Nov, callport-1129): test/features/character/calling-pages.pin | P1 |  |
| OR-2514 | The encyclopedia brought back subtly: a book link from the title, and… | closed (29 Nov, callport-1129): test/small/title-ways | P2 |  |
| OR-2515 | The making's rail drew each step as a short horizontal dash, the… | closed (29 Nov): test/features/interface/place-mark-places.pin | P0 |  |
| OR-2516 | Highlights and backlights behind the title and creation: the curtain's light from… | closed (29 Nov): test/small/no-flash | P0 |  |
| OR-2517 | The sky as the sky: its turn still too fast and its… | closed (29 Nov): test/features/interface/sky-drift.pin | P0 |  |
| OR-2533 | A generated set is not checked by simulated play: Verdigris generated a… | closed (29 Nov): test/support/window-table.ts | P3 |  |
| OR-2538 | The creation stages rail draws the horizontal place-mark for a step in… | closed (29 Nov, map-1129): test/features/interface/place-mark-places.pin | P1 | rows |
| OR-2542 | The Spectrum's making draws two More… rows on one screen: ZxCreation folds… | closed (29 Nov): test/features/interface/spectrum-making.pin | P2 | spectrum |
| OR-2543 | The Spectrum draws no committed row and no held page: a long… | closed (29 Nov, zxclean-1129): test/features/interface/spectrum-committed.pin | P2 | spectrum |
| OR-2544 | On a phone the Spectrum's statbox cuts its names to four letters… | closed (29 Nov, zxclean-1129): test/features/interface/spectrum-statbox.pin | P3 | spectrum |
| OR-2550 | Hovering a row of the Spectrum flickered for ever and could not… | closed (29 Nov, spectrum2-1129): test/spectrum-browser | P0 |  |
| OR-2551 | Trade's question carries no prices and no pages: a trade's row carries… | closed (29 Nov, arch-1129): test/small/trade-question | P2 | spectrum |
| OR-2552 | Trade broke the Spectrum (the owner's play, 29 November: "Trade broke the… | closed (29 Nov, spectrum2-1129): test/features/interface/spectrum-trade.pin | P1 |  |
| OR-2553 | The Spectrum's sound (the owner, 29 November: "a tiny tracker and synthbox… | closed (29 Nov, spectrum2-1129): test/features/interface/spectrum-sound.pin | P3 |  |
| OR-2554 | The Spectrum's frame, as the owner asked having played it (29 November:… | closed (29 Nov, spectrum2-1129): test/features/interface/spectrum-frame.pin | P1 |  |
| OR-2559 | The Spectrum the default rendering, and its virtual console themed (the owner,… | closed (29 Nov, spectrum2-1129): test/spectrum-hour-browser | P1 |  |
| OR-2561 | Kyr's reference interpreter is the oracle for two examples only (door.kyr and… | closed (29 Nov, lang-15-1129): scripts/kyr-oracle.ts | P2 |  |
| OR-2580 | The black cards: the owner's three forbidden cards (assets/cards.png: a mask above… | closed (29 Nov): data/catalog/items/arcana.json | P2 |  |
| OR-2581 | The character's book has no tiers a charm can be set in:… | closed (29 Nov) | P2 |  |
| OR-2582 | No card game is played in the first town: the window table's… | closed (29 Nov): data/generation/town/neighbours.kyrt | P2 |  |
| OR-2587 | The arcana are not drawn in the Spectrum: the black cards are… | closed (29 Nov): web/reader/spectrum/zx-cards.tsx | P3 |  |
| OR-2600 | A shape the adventures write again and again has no way to… | closed (29 Nov, lang-14-1129): test/small/mercy-macros | P2 |  |
| OR-2601 | An act's preamble is written out by hand in nearly every act:… | bankrupt (29 Nov) | P2 |  |
| OR-2602 | 21 of the corpus's 155 calling voices are still written out (OR-2600's… | bankrupt (29 Nov) | P3 |  |
| OR-2603 | 507 of the fragment corpus's 808 tiny worlds are still outside the… | bankrupt (29 Nov) | P3 |  |
| OR-2620 | Items defined twice: the catalog wrote the dagger again as the Jeweled… | closed (29 Nov, lizardfolk-1129): test/small/item-overlays | P2 |  |
| OR-2622 | A people had no size: the SRD's Small and Large peoples (goblin,… | closed (29 Nov, lizardfolk-1129): test/the-eye | P2 |  |
| OR-2624 | No playable people spoke a tongue of its own, nor was named… | closed (29 Nov, lizardfolk-1129): test/small/lizardfolk-home | P1 |  |
| OR-2627 | No body had natural armour: a lizardfolk's scales were nothing, a hide… | closed (29 Nov, lizardfolk-1129): test/small/hide | P2 |  |
| OR-2628 | A lizardfolk fought with its weapon alone: the SRD lizardfolk's full attack… | closed (29 Nov, lizardfolk-1129): test/small/bite | P2 |  |
| OR-2630 | A fight had no ground: a place's stair, ladder or ledge was… | closed (29 Nov, lizardfolk-1129): test/small/high-ground | P2 |  |
| OR-2632 | No one had a tongue: a band of kobolds, which the SRD… | closed (29 Nov, lizardfolk-1129): test/small/tongues | P2 |  |
| OR-2660 | A bare-handed commoner lays out a warrior in ring mail: the hole's… | closed (29 Nov, wield-1129): test/features/conflict/bare-hands.pin | P2 | engagements |
| OR-2661 | Every calling led past the hole's straggler: after OR-2091, a company the… | closed (29 Nov, openings3-1129): test/features/world/the-hole.pin | P1 |  |
| OR-2662 | The mystic's first hour falls before the barrow's stair: Character › Each… | closed (29 Nov, barrow2-1129): test/features/conflict/heard-below.pin | P1 | callings |
| OR-2690 | The Spectrum's weather and night, the engine's hint drawn on the painting's… | closed (29 Nov, atmosphere-1129): test/features/interface/spectrum-weather.pin | P3 |  |
| OR-2691 | The Spectrum's weather heard on the AY: rain and wind on the… | closed (29 Nov, atmosphere-1129): test/features/interface/spectrum-weather.pin | P3 |  |
| OR-2692 | The Spectrum's sound validated mechanically as safe to hear (the owner, 29… | closed (29 Nov, atmosphere-1129): test/features/interface/spectrum-audio.pin | P2 |  |
| OR-2693 | The Spectrum's soundtrack harsh and painful on headphones (the owner, 29 November:… | closed (29 Nov): test/features/interface/spectrum-soft.pin | P1 |  |
| OR-2694 | Music by place, diegetic where it can be (the owner, 29 November:… | closed (29 Nov, atmosphere-1129): test/features/interface/spectrum-audio-places.pin | P3 |  |
| OR-2710 | A world made ahead: a start is deterministic by its seed and… | closed (29 Nov, start-1129): test/start-snapshot-world | P2 |  |
| OR-2711 | The page's start from a world made ahead: the site carried no… | closed (29 Nov, start-1129): test/engine-ahead | P2 |  |
| OR-2760 | "The old dead" named a place: the barrow under the beeches was… | closed (29 Nov, barrow2-1129): test/small/reference-settlement | P1 | deep-sites |
| OR-2821 | A grave act is done at one touch where the page makes… | closed (29 Nov): test/small/grave-made | P1 | honest-interface |
| OR-2822 | The world gate's "What the fifth expedition brings home" read the difference… | closed (29 Nov) | P2 | testing |
| OR-2825 | From the name to setting out, creation's page is made again: ComposedGo… | closed (29 Nov): test/creation-root-steady-browser | P2 | creation |
| OR-2826 | The company's faces in a fight are drawn square on the parchment:… | closed (29 Nov): test/portrait-geometry-browser | P2 | fights |
| OR-2827 | Asking someone to go on (SpeechOwed, a list of its own above… | closed (29 Nov): test/row-spacing-browser | P3 | rows |
| OR-2828 | The character's page (the folio's leaf) runs to the screen's foot, past… | closed (29 Nov): test/safe-zone-browser | P2 | the-book |
| OR-2829 | Creation's sign rows are 40 px on a wide screen where every… | closed (29 Nov): test/action-census-browser | P3 | creation |
| OR-2830 | The nightly's browser lane is cut off at its thirty-minute limit in… | closed (29 Nov) | P2 | testing |
| OR-2831 | test/press-guard-browser fails "under a still hand": a row under a hand that… | closed (29 Nov) | P2 | testing |
| OR-2834 | Someone met of another people is met by their emblem, a talk… | closed (29 Nov) | P2 | paintings |
| OR-2835 | Creation's likeness in the corner is made again at every letter of… | closed (29 Nov) | P3 | creation |
| OR-2842 | Two browser specs of grave acts are red on main's code, unwatched:… | closed (r5) · 29 Nov: test/grave-browser | P2 | rows |
| OR-2844 | The Spectrum's frame pages any page's rows itself (ZxScreen.paged: four, then a… | closed (29 Nov): test/features/interface/spectrum-making.pin | P2 | spectrum |
| OR-2861 | The Spectrum's keys line is cut at its right ("… D why… | closed (29 Nov, zxclean-1129): test/features/interface/spectrum-keys-line.pin | P3 | spectrum |
| OR-2862 | The Spectrum's scene ignores the engine's repeat hold (Frame.repeat, OR-2226): the act… | closed (29 Nov, zxclean-1129): test/features/interface/spectrum-repeat.pin | P3 | spectrum |
| OR-2890 | A grave sale unasked in the runner: in a trader's talk the… | closed (29 Nov, wield-1129): test/features/conflict/recruit-arms.pin | P2 | companions |
| OR-2891 | The soldier says she has a sword and carries a battleaxe: the… | closed (29 Nov, wield-1129) | P3 | companions |
| OR-2910 | test/opening-browser's "begins a life with who you are, not why you came,… | closed (r5) · 29 Nov: test/opening-browser | P2 | creation |
| OR-2962 | A row's intent is taken down into words that do not say… | closed (11 Dec, ui-sprint): test/small/row-depths | P2 | rows |
| OR-2965 | A fight's log tells the foes' coming twice, on every page of… | closed (29 Nov, combat-1129): test/small/fight-onslaught-once | P3 | fights |
| OR-2967 | The cold-play page runner said each distinct line of a page once… | closed (29 Nov, cold-1129): test/small/cold-page-lines | P2 | testing |
| OR-2969 | No cold round could read the default client: the page runner asked… | closed (29 Nov, cold-1129): test/small/cold-page-lines | P2 | testing |
| OR-4280 | A fight runs past the window's right edge with a company of… | closed (29 Nov, fightlayout-1129): test/fight-fit-browser | P1 | rows |
| OR-4281 | A member of the company's round face runs past their card's foot… | closed (29 Nov, fightlayout-1129): test/fight-fit-browser | P1 | rows |
| OR-4284 | The Spectrum's foes squeezed out of sight by what is coming: at… | closed (29 Nov, fightlayout-1129): test/features/interface/spectrum-fight.pin | P2 | spectrum |
| OR-4440 | The runner gives a talk's first inner row its opener's whole set… (cold play) | closed (9 Dec): test/small/runner-talk-own-aspects | P2 | gold-thread |
| OR-4571 | The aristocrat's first aim (Hire a crew, at the house where those… | closed (9 Dec, defects-1226) | P2 | standing-start |
| OR-4700 | "Ambiguous public command: an action label hides a parameter that distinguishes choices"… | closed (30 Nov): test/small/means-apart | P0 | rows |
| OR-4701 | The pair of offers behind the sev-0 (OR-4700) is not reproduced: at… | closed (1 Dec, p1-1201): test/small/offers-apart | P1 | rows |
| OR-4702 | The gold goes round at a site's mouth: on s0 a warrior… | closed (9 Dec): test/escape-walks | P2 | gold-thread |
| OR-4703 | A fallen foe's sized weapon cannot be taken: on s4, at w9's… | closed (30 Nov): test/small/gear-ids | P0 | belongings |
| OR-4731 | A phone's field holds three foes whole: at 390 by 844 the… | duplicate (1 Dec, register-1201) | P2 |  |
| OR-4852 | The title's reveal faded the page up and then raised its name,… | closed (30 Nov, title-1130): test/features/interface/first-seconds.pin | P1 | title |
| OR-4854 | The rest ground (OR-1135), one rule of the same weight set after… | closed (30 Nov, title-1130): test/small/row-states | P1 | rows |
| OR-4910 | A Person's `Device <kind>.` parses and checks, and nothing executes it: the… | closed (1 Dec, lang2-1201): test/small/device-claimed | P3 | forms |
| OR-4911 | A Topic's `once only` parses and checks, and the parser lets `only`… | closed (1 Dec, lang2-1201): test/once-only | P3 | forms |
| OR-4940 | The rain fell indoors on the Spectrum: in Levan's store and Finnan's… | closed (1 Dec, zx-1201): test/features/interface/spectrum-weather.pin | P1 | spectrum |
| OR-4941 | The Spectrum's screen stood in a border about the viewport, under a… | closed (1 Dec, zx-1201): test/features/interface/spectrum-frame.pin | P2 | spectrum |
| OR-4942 | Five acts on one page, against the four: a store's trade drew… | closed (1 Dec, zx-1201): test/small/trade-question | P1 | rows |
| OR-4943 | Two different portraits shown in quick succession for one subject on the… | closed (1 Dec, zx-1201): test/features/interface/spectrum-portrait-held.pin | P2 | spectrum |
| OR-5000 | A full projection of the creature facts (every actor read again, as… | closed (1 Dec, leg-1201): test/small/bearing-equal | P1 | incremental |
| OR-5001 | An act settled in the browser is over its budget at p95… | closed (1 Dec, settle-1201): test/small/world-keying | P1 | rows |
| OR-5030 | A save, a saved game or a game's record of another shape… | closed (1 Dec, integrity-1201): test/small/kept-refused | P1 | state-refused |
| OR-5031 | An act whose frame cannot be told is done and kept anyway:… | closed (1 Dec, integrity-1201): test/small/fault-boundary | P1 | layers |
| OR-5032 | The monk's first hour on s0 led round in the barrow's first… | closed (1 Dec, p1-1201): test/features/world/the-first-level-led-on.pin | P1 | wayfinding |
| OR-5060 | The way into the country beyond settles in seconds, against 300 ms… | closed (1 Dec, beyond-1201): test/small/install-batched | P1 | incremental |
| OR-5140 | A notice faded in as if it were narration: the opening's last… | closed (1 Dec, enc-1201): test/features/interface/notices-to-the-log.pin | P1 | openings |
| OR-5141 | Notes incomprehensible: the first row was "Follow this" with several things on… | closed (1 Dec, enc-1201): test/features/interface/your-encyclopedia.pin | P1 | notes |
| OR-5142 | The backstage did not own the page: the Book's pages (the character,… | closed (1 Dec, enc-1201): test/features/interface/backstage-owns-the-page.pin | P1 | rows |
| OR-5143 | The character page busy yet too spacey: a name at 52 px,… | closed (1 Dec, enc-1201): test/features/interface/backstage-owns-the-page.pin | P2 | the-book |
| OR-5144 | A companion on an authored campaign's company page was changed by three… | closed (1 Dec, enc-1201): test/features/interface/type-and-affordance.pin | P2 | creation |
| OR-5170 | Iscoed's reeve claims a consequence her topic does not write: "Tell the… | closed (1 Dec, consequence-1201): test/iscoed-reeve-book | P2 | choices |
| OR-5200 | (split from AR-05, 1 December) The page and the engine still read… | closed (2 Dec, types-1202): test/small/text-inference-ratchet | P1 | layers |
| OR-5201 | (split from OR-5200, 2 December) The page and the engine still read… | closed (21 Dec, typed-1221): test/small/text-inference-ratchet | P1 | layers |
| OR-5203 | (split from OR-5201, 2 December) Narration.tidy and shared still rewrite, merge and… | closed (19 Dec): test/small/update-typed | P1 | layers |
| OR-5204 | (split from OR-5201, 2 December) What is seen from up high is… | closed (10 Dec, sights-1210): test/small/text-inference-ratchet | P2 | layers |
| OR-5260 | A new life's first way settles over beta's 300 ms in every… | closed (1 Dec, first-1201): scripts/performance/first-ways.ts | P1 | rows |
| OR-5261 | test/input-answered-browser's FEEL line reads two acts, not eleven: after the first way… | closed (1 Dec, first-1201): test/input-answered-browser | P2 | rows |
| OR-5262 | A game the worker could not keep leaves the page taking no… | closed (1 Dec, p1-1201): test/small/keep-failed | P1 | state-refused |
| OR-5351 | At 390×844 with touch, test/input-answered-browser fails on settle-1201's head (30b04efa9) and on… | closed (r5) · 1 Dec: test/input-answered-browser | P2 | rows |
| OR-5410 | What a crossing adds is checked twice, as each module is composed… | closed (1 Dec, spine2-1201): test/small/check-evidence | P1 | incremental |
| OR-5411 | Composing a module instantiates and validates it afresh at every install, though… | closed (10 Dec): test/small/check-packs | P2 | incremental |
| OR-5412 | A journey leg where something is said grounds every act the player… | closed (1 Dec, spine-1201): test/reads-census | P1 | incremental |
| OR-5444 | A place's fixture and what was said at a door are told… | closed (1 Dec, boredom2-1201): test/brief-returns | P2 | narration |
| OR-5903 | The gold goes nowhere on the map opened over a barred way:… | closed (1 Dec, gold-1201): test/small/gold-at-the-bar | P2 | gold-thread |
| OR-6001 | The gold leaves a life on the road north to Sennow: led… | duplicate (2 Dec, gold2-1202) | P1 | gold-thread |
| OR-6020 | The gold is not taken up again where a fight stopped a… | closed (2 Dec, gold2-1202): test/small/gold-standoff | P1 | gold-thread |
| OR-6099 | A perk's or a trait's quality holds in a fight and nowhere… | closed (1 Dec, yard-1201): test/small/sheet-census | P2 | perks-unlock |
| OR-6128 | The march-stone as the world's end | superseded (15 Dec): ruled out by the infinite hexcrawl, DR-057 and DR-258; moved 28 Dec, sweep2-1228 | P2 | country |
| OR-6160 | A soft-lock at Morwen Ashlock's table (Fog, the reference town's card game):… | closed (1 Dec, cards-1201): test/no-throw-s0 | P0 | engagements |
| OR-6180 | Each hex lit as the journey's mark passes it (BoardKnowing.along, OR-112) is… | closed (9 Dec, defects-1224): test/small/board-lit-along | P1 | wayfinding |
| OR-6186 | Lighting a lantern is told in three near-identical lines | closed (19 Dec, polish-1219): test/small/lantern-told-once | P2 | narration |
| OR-6187 | The pack omits lit lights and oil | closed (19 Dec, polish-1219): test/small/pack-alight | P2 | lodging |
| OR-6188 | Herbs are unexplained: what a herb is for is not said where… | closed (19 Dec, polish-1219): test/small/herb-said | P2 | lodging |
| OR-6189 | Rest and food are opaque: what eating does is not said, and… | closed (19 Dec, polish-1219): test/small/rest-and-food-said | P2 | lodging |
| OR-6200 | "Look closely" says nothing in place | closed (19 Dec, polish-1219): test/small/look-closely-says | P2 | atlas |
| OR-6302 | A fight drew all its dice from one sequential stream, against the… | closed (1 Dec, yard-1201): test/small/fight-draws | P2 | fights |
| OR-6306 | A fight pressed on to its end does not tell its last… | closed (1 Dec, pedlar2-1201): test/small/fight-last-blow-told | P1 | fights |
| OR-6307 | A fight's reckoning near its line reads too few fights to say… | duplicate (2 Dec, the lead) | P2 | fights |
| OR-6400 | Stand up to the robbers on the opening's road did nothing, then… | closed (1 Dec, pedlar-1201): test/small/fight-takes-the-question | P0 | openings |
| OR-6401 | The opening's meeting drew whoever was met as a portrait in the… | closed (1 Dec, pedlar-1201): test/small/opening-meeting-prose | P1 | narration |
| OR-6402 | A fight won on the opening's road said only "The fight is… | closed (1 Dec, pedlar2-1201): test/small/road-fight-told | P1 | openings |
| OR-6403 | A press while a command was under way was refused by the… | closed (1 Dec, pedlar2-1201): test/small/road-fight-told | P1 | openings |
| OR-6600 | Hovering a row moves every row of how a new game begins:… | closed (1 Dec, firstpage-1201): test/hover-holds-browser | P1 | rows |
| OR-6601 | The opening's way on stood before its words: on the painted page… | closed (1 Dec, firstpage-1201): test/hover-holds-browser | P1 | openings |
| OR-6602 | The first scene after the opening tells nothing: in both dresses the… | closed (1 Dec, firstpage2-1201): test/small/scene-never-empty | P2 | narration |
| OR-6690 | A line of the telling drawn with its kind for its class… | closed (1 Dec, keeps2-1201): test/small/line-kinds-apart | P1 | rows |
| OR-6691 | Gosse asleep in the wood at Pentrice "with his hat over his… | closed (1 Dec, keeps2-1201): test/small/gosses-hat | P3 | narration |
| OR-6692 | The `hour` contact-sheet walk broke after its first page ("No choice what… | closed (1 Dec, keeps2-1201): scripts/contact-sheet-hour.ts | P2 | testing |
| OR-6802 | The ravine's opening leads nowhere once its aim is taken up: the… | duplicate (2 Dec, the lead) | P2 | journeys |
| OR-6803 | The gold-follower on the reference world stalls in the first dungeon: on… | closed (2 Dec, reckon-1202): test/features/world/the-ravine.pin | P1 | journeys |
| OR-6805 | The reference loop's second descent is a coin toss: the newcomers on… | closed (2 Dec): test/features/world/the-reference-loop.pin | P2 | dungeons |
| OR-6900 | The aim to take up was a row labelled by the aim's… | closed (2 Dec, aimrow-1202): test/small/aim-row-act | P1 | rows |
| OR-6901 | The aim to take up stood beside the way it leads by,… | closed (2 Dec, aimrow-1202): test/small/aim-row-act | P1 | rows |
| OR-6902 | A talk with a warning threat is led as the danger's way… | closed (2 Dec, aimrow-1202): test/small/threat-bearing | P2 | engagements |
| OR-7000 | The repetition census read a hand of cards as nothing new: main… | closed (2 Dec, censusfix-1202): test/repetition-census | P1 | breathing-pace |
| OR-7001 | Asking a companion to stay tells nothing: on s0, below in the… | closed (11 Dec, bugs-1219): test/small/stay-here-told | P2 | companions |
| OR-7002 | Town news told to a company still below as if it had… | closed (10 Dec, bugs-1219): test/small/second-expedition | P2 | news |
| OR-7100 | The deployed site's health smoke (pages.yml: scripts/health-smoke.ts on /health) has said "nothing… | closed (2 Dec, health-1202): test/health-walk | P1 | testing |
| OR-7111 | An aim across the hex walked on foot while the map is… | superseded (25 Dec) by DR-409: test/small/aims-past-the-edge | P2 | adventures |
| OR-7113 | The first dungeon's only way in on s7 is through a band… | closed (2 Dec, entry-1202): test/secure-entry | P1 | dungeons |
| OR-7120 | The walk out of iscoed's old adit (riddle-engaged at 1280 and 390,… | closed (19 Dec, defects4-1219): test/riddle-engaged-browser | P1 | testing |
| OR-7121 | A pack tile stands past the safe zone's foot at 1180×820 ("A… | duplicate (7 Dec) | P3 | scene-acts |
| OR-7123 | The Spectrum's walks from Play are red: the first hour at five… | closed (2 Dec, heap-1202): test/set-out-origin | P1 | spectrum |
| OR-7124 | The fight page's layout red in the browser lane: at 1366×650, larger… | closed (2 Dec): test/fight-fit-browser | P2 | fights |
| OR-7126 | The experience gate's heap a turn kept doubled: 921 KB → 1976–1981… | closed (2 Dec, heap-1202): test/small/joined-check-held | P1 | incremental |
| OR-7127 | The experience gate's prose ratchets are red on every night since 29… | closed (r5) · 2 Dec | P2 | narration |
| OR-7129 | The Spectrum's opening walker (zx-walk's opening) stops on some openings drawn from… | closed (19 Dec, defects5-1219): test/spectrum-browser | P1 | spectrum |
| OR-7130 | At 390×844 the title's menu stands in a column of its own,… | closed (2 Dec, rows2-1202): test/menu-placement-browser | P2 | title |
| OR-7160 | On a phone a fight never shows what just happened: the telling… | closed (2 Dec, fight3-1202): test/fight-rows-clear-browser | P1 | fights |
| OR-7161 | On a wide screen the fight's log stayed at round 1: each… | closed (2 Dec, fight-1202): test/fight-rows-clear-browser | P1 | fights |
| OR-7162 | A fight over still said each foe's intent: on the frame that… | closed (2 Dec, fight-1202): test/small/fight-over-no-intent | P2 | fights |
| OR-7163 | The fight unplayable in the painted page: the foes' portraits gone from… | closed (2 Dec, fight-1202): test/fight-rows-clear-browser | P0 | fights |
| OR-7164 | The fight a light parchment page in a dark app: "Why are… | closed (2 Dec, fight-1202): test/fight-fit-browser | P1 | fights |
| OR-7165 | A foe's likeness on its card too small to carry it: the… | closed (2 Dec, fight2-1202): test/fight-rows-clear-browser | P1 | fights |
| OR-7180 | The sky instrument begins zooming toward a sign and then returns to… | closed (2 Dec, sky-1202): test/features/interface/attention-lifecycle.pin | P0 | creation |
| OR-7181 | The sky's zoomed signs are misplaced and cut off: "Zoomed targets are… | closed (2 Dec, sky-1202): test/sky-focus-browser | P1 | creation |
| OR-7182 | The menu's actions do not keep a clean rhythm from attention to… | closed (2 Dec, sky-1202): test/look-held-browser | P1 | rows |
| OR-7183 | Split from OR-7182: whether the menu's rhythm now feels precise and satisfying… | closed (2 Dec, rhythm-1202): test/press-place-browser | P1 | rows |
| OR-7190 | The class page's material discontinuity: attending to a calling lays a parchment… | closed (2 Dec, classes-1202): test/class-page-browser | P1 | creation |
| OR-7191 | The class page is cut off at the side of the screen… | closed (2 Dec, classes-1202): test/class-page-browser | P1 | creation |
| OR-7192 | The title's ways in are too large: "The buttons are too large.… | closed (2 Dec, classes-1202): test/title-restraint-browser | P2 | title |
| OR-7225 | A passage taken by water is told in the road's voice: crossing… | closed (9 Dec, defects-1223): test/small/ferry-told | P2 | journeys |
| OR-7226 | A speech broken off with a dash curls its closing mark as… | closed (9 Dec, defects-1223): test/small/typography-dash | P2 | narration |
| OR-7233 | the Brackmoor (overexall) is entered by a life led from the first… | closed (23 Dec, census-1223): test/adventures-played-census.json | P3 | adventures |
| OR-7241 | Lantana Cay (raingourd) is entered by a life led from the first… | closed (23 Dec, census-1223): test/adventures-played-census.json | P3 | adventures |
| OR-7251 | the Saltings (windfall) is entered by a life led from the first… | closed (3 Dec, wiring-1203): test/small/curious-bounds | P3 | adventures |
| OR-7253 | the Sere country (weatherdrove) is entered by a life led from the… | closed (23 Dec, census-1223): test/adventures-played-census.json | P3 | adventures |
| OR-7255 | the Gape country (goingbank) is entered by a life led from the… | closed (23 Dec, census-1223): test/adventures-played-census.json | P3 | adventures |
| OR-7257 | the Woadsel vale (woadsel) is entered by a life led from the… | closed (23 Dec, census-1223): test/adventures-played-census.json | P3 | adventures |
| OR-7260 | A trader in their own shop is not among its four: in… | closed (3 Dec, four-1203): test/small/trader-in-shop | P1 | rows |
| OR-7261 | A question asked by one of the speaker's names is titled garbled:… | closed (2 Dec, rhythm-1202): test/small/question-title | P2 | rows |
| OR-7265 | A line told twice on one page: on the stair under the… | closed (9 Dec, defects-1222): test/small/life-told-once | P2 | narration |
| OR-7266 | A row with no verb, in lower case: "the marks on the… | closed (9 Dec, defects-1224): test/small/thing-row-verb | P2 | rows |
| OR-7267 | The pedlar bleeding in the ditch "sets down what he is doing"… | closed (9 Dec, defects-1224): test/small/pedlar-hurt | P2 | narration |
| OR-7268 | The Spectrum's status line cuts a long place name mid-word on a… | closed (2 Dec, rhythm-1202): test/small/spectrum-busy-place | P2 | spectrum |
| OR-7269 | The opening's first page flashes by: "says something but I completely miss… | closed (2 Dec, rhythm-1202): test/opening-read-browser | P1 | openings |
| OR-7280 | A row no client draws was offered: with no map carried, an… | closed (2 Dec, hexmap-1202): test/small/undrawn-never-offered | P1 | wayfinding |
| OR-7281 | is bought of one who draws them, for five coin, once | superseded (25 Dec) by DR-409: test/small/map-earned | P1 | wayfinding |
| OR-7284 | The first town's surveyor found by play, and the map bought… | superseded (25 Dec) by DR-409: test/small/hex-edge | P2 | wayfinding |
| OR-7285 | Libraries where a map is copied, placed in the first hex… | superseded (25 Dec) by DR-409: test/small/map-earned | P2 | wayfinding |
| OR-7320 | A fight reckoned before it is joined costs more than its bound… | closed (3 Dec, forecast-1203): test/small/forecast-time | P1 | fights |
| OR-7348 | Scene treasure written to the world, the design id in the 3… | duplicate of OR-7743 (r5) | P2 |  |
| OR-7350 | The gold handed to a companion is drawn plain: a lone company… | closed (3 Dec, gold-1203): test/features/world/gold-to-help.pin | P0 | gold-thread |
| OR-7351 | No gold inside the barrow for the crown: a life come with… | closed (3 Dec, gold-1203): test/features/world/gold-in-the-barrow.pin | P0 | gold-thread |
| OR-7352 | The debt's gold ends in the barrow and at the creditor's counter:… | closed (3 Dec, gold-1203): test/features/world/gold-to-the-creditor.pin | P0 | gold-thread |
| OR-7360 | The fight's foe cards far too large, their paintings cut, the guards… | closed (3 Dec, pagefix-1203): test/fight-rows-clear-browser | P0 | fights |
| OR-7361 | The sky instrument after OR-7180 and OR-7181 were closed: "I seemed to… | closed (3 Dec, pagefix-1203): test/sky-focus-browser | P0 | creation |
| OR-7365 | Selling a sized ware (a small dagger, a small shortbow taken from… | closed (3 Dec, soakbugs-1203): test/small/sized-ware-sold | P1 | prices |
| OR-7366 | A fight foreseen (DangerSense.trial, a battle built to reckon the odds) throws… | closed (3 Dec, soakbugs-1203): test/small/item-uses-known | P1 | engagements |
| OR-7367 | Resting at the shrine (rest(region__s1_shrine)) and lodging with the priest (take_lodging, take_lodging_guest)… | closed (3 Dec, soakbugs-1203): test/small/mystic-levels-at-rest | P1 | healing-ways |
| OR-7410 | The character page says each quality by its word and its number… | closed (4 Dec, sheet-1204): test/small/sheet-word-or-number | P1 | sheet-kinds |
| OR-7411 | The character page's "Worn and in hand" heading measured 3.2:1 when a… | closed (4 Dec, sheet-1204): test/company-faces-browser | P3 | sheet-kinds |
| OR-7412 | The company's portraits sit badly in their frames on the character page:… | closed (4 Dec, sheet-1204): test/small/sheet-word-or-number | P1 | paintings |
| OR-7455 | The gold led to a seller and Trade bore nothing: where the… | closed (4 Dec, play-1204): test/features/world/gold-to-the-counter.pin | P1 | gold-thread |
| OR-7456 | Foes were named by their place in the band, "The First Beetle",… | closed (4 Dec, play-1204): test/features/conflict/foes-by-kind.pin | P2 | fights |
| OR-7457 | The fight page used red for what is no Atlas indication: its… | closed (4 Dec, play-1204): test/features/conflict/fight-head.pin | P2 | fights |
| OR-7458 | The first page showed five rows: the place's four and "Something else…"… | closed (4 Dec, play-1204): test/features/interface/four-controls.pin | P1 | rows |
| OR-7530 | An act that lies by its handle: at Levan's the person's own… | closed (5 Dec, rl1fix-1205): test/iscoed-cold-three | P1 | talk-focus |
| OR-7531 | The robbers' captain talked round at T51 ("taken at your word") attacked… | closed (5 Dec, rl1fix-1205): test/iscoed-cold-three | P1 | engagements |
| OR-7532 | "Claim the bounty from Finnan" read as the tally-stick job's pay, offered… | closed (5 Dec, rl1fix-1205): test/iscoed-cold-three | P2 | talk-focus |
| OR-7533 | A wrong press of the chest's bosses gave no warning of what… | closed (5 Dec, rl1fix-1205): test/iscoed-cold-three | P2 | deep-sites |
| OR-7534 | Weary in town with no way to rest shown: the shrine's "take… | closed (5 Dec, rl1fix-1205): test/iscoed-cold-three | P2 | lodging |
| OR-7535 | "The way you know has changed" undid the known route through the… | closed (5 Dec, rl1fix-1205): test/iscoed-cold-three | P2 | deep-sites |
| OR-7537 | At Finnan's, weary, the gold still leads to the aim's journey and… | closed (10 Dec, gold-1215): test/small/gold-waits-weary | P1 | lodging |
| OR-7538 | At a chest or casket a "Put in X" row for every… | closed (19 Dec, polish-1219): test/small/put-in-held | P2 | scene-acts |
| OR-7630 | Gate 3 leaves callers that still accept an unphased module after text… | closed (4 Dec, gate3-1206): test/small/declaration-parses | P1 | architecture |
| OR-7631 | Cache recovery or save restore can lose inference, source sites or a… | closed (4 Dec, gate3-1206): test/small/declaration-parses | P1 | architecture |
| OR-7632 | Gate 3 is not held by a budget: compile or bind can… | closed (4 Dec, gate3-1206): test/small/phase-budgets | P1 | startup |
| OR-7633 | No prototype has yet measured a replacement for World.solve, Operators.bindings, KeptGroundings, RuleWakes… | closed (4 Dec, gate6-1206) | P2 | architecture |
| OR-7634 | done(<act>) is represented as a private done_<id> relation latch rather than a… | closed (8 Dec, receipts-1214): test/small/act-bound-identity | P2 | persistence |
| OR-7700 | An act that lies: following "Put the spider down the pump room",… | closed (7 Dec, gold-1207): test/features/world/gold-to-help.pin | P1 | gold-thread |
| OR-7701 | One act took up the aims of eleven modules at once (a… | closed (7 Dec, gold-1207): test/features/world/gold-to-help.pin | P1 | gold-thread |
| OR-7728 | In the oubliette the gold never reaches free_miller or rope_to_wenna, so Wenna… | closed (7 Dec, allies-1207): test/features/world/the-contested-opening.pin | P1 | gold-thread |
| OR-7735 | A walker that cannot answer a fight hangs: GoldFollower and the errand… | closed (7 Dec, small-1207): test/small/walker-fights | P2 | testing |
| OR-7767 | The gold ends in the adit, one level short of the pump-room's… | closed (7 Dec, adit-1207): test/features/world/gold-to-help.pin | P1 | gold-thread |
| OR-7769 | In the oubliette's untied yard, after two bouts lost to Morrow and… | closed (7 Dec, told-1207): test/small/a-bout-fall-stands | P1 | engagements |
| OR-7770 | The oubliette's mill_won tells Aled opening the toll-chest and speaking of Wenna… | closed (7 Dec, told-1207): test/features/world/the-contested-opening.pin | P2 | openings |
| OR-7771 | A company at 1 HP is offered the attack on Morrow again… | closed (9 Dec): test/features/world/the-contested-opening.pin | P2 | openings |
| OR-7772 | "To the road into Oakhythe" is offered while Morrow still holds the… | closed (14 Dec): test/features/world/the-contested-opening.pin | P2 | openings |
| OR-7783 | The weapons' list mixes variants (fine, ironglass, jeweled) and singular blades (Tirion's… | closed (8 Dec, cyclo-1208): test/small/encyclopedia-kinds | P2 | lore |
| OR-7784 | The Locatah, a sentient people (the fishfolk's ancestry made from them), are… | closed (8 Dec, cyclo-1208): test/small/encyclopedia-kinds | P2 | lore |
| OR-7785 | A creature's abilities are pushed into its see-also as bare links, its… | closed (8 Dec, cyclo-1208): test/small/encyclopedia-kinds | P2 | lore |
| OR-7786 | The encyclopedia's chapters' rail spills onto two rows at 1280, and the… | closed (8 Dec, cyclo-1208): test/small/encyclopedia-kinds | P2 | lore |
| OR-7787 | Creatures bereft of description: a paragraph naming the making of the game… | closed (8 Dec, cyclo-1208): test/small/encyclopedia-kinds | P2 | lore |
| OR-7789 | The encyclopedia goes deeper | duplicate of OR-8508 (10 Dec) | P3 | lore |
| OR-7793 | Kyr rules fire by declaration order within a turn: a rule depending… | closed (8 Dec): test/small/rule-fixed-point | P1 | rules-meet |
| OR-7794 | The bought loft's page promotes only "Search here": sleeping, the chest, the… | closed (8 Dec, loft-1208): test/features/world/the-loft-kept.pin | P1 | lodging |
| OR-7795 | One projection broken by the viewport: at 1280 the loft's page tells… | closed (8 Dec, loft-1208): test/features/world/the-loft-kept.pin | P1 | lodging |
| OR-7797 | One projection broken by the viewport, again: on a phone the page… | closed (8 Dec, phone-1208): test/features/world/the-loft-kept.pin | P1 | lodging |
| OR-7798 | At 390 the bought loft's column holds more than fits: its first… | closed (8 Dec, phone-1208): src/campaign/action-schemas.ts | P2 | lodging |
| OR-7810 | Flee and defend are shown on every creature, though nearly every kind… | closed (8 Dec, cyclo-1208): test/small/encyclopedia-kinds | P3 | lore |
| OR-7813 | A client with no view of its own falls back into another… | closed (5 Dec, map-1208): test/features/interface/spectrum-draws-the-map.pin | P1 | spectrum |
| OR-7814 | Under compactification the map still opens: a life begun with a dead… | closed (5 Dec, map-1208): test/features/world/gold-to-the-deep.pin | P1 | wayfinding |
| OR-7826 | `bin/kyrie verify` counted an adventure's own topics, acts and observations from its… | closed (9 Dec, raise-1209) | P2 | forms |
| OR-7827 | scene-raise writes a Thing whose name holds a comma as `THING id:… | closed (8 Dec, raise-1214): test/small/scene-raise-shapes | P2 | forms |
| OR-7828 | scene-raise carries a topic's `once only` / `once` into its condition, which… | closed (8 Dec, raise-1214): test/small/scene-raise-shapes | P2 | forms |
| OR-7829 | A raised Give of a catalog item does not bind in the… | closed (8 Dec, raise-1214): test/small/scene-raise-shapes | P2 | forms |
| OR-7830 | scene-raise's raised speech lowers to `said_<id>()` calls the module never declares, so… | closed (9 Dec): test/small/adventures-raised | P2 | forms |
| OR-7831 | scene-raise renames observations: windfall's orchard_2…orchard_4, orchard_still and orchard_fire come back as orchard_0_2…orchard_0_7,… | closed (8 Dec, raise-1214): test/scene-raise-ids | P2 | forms |
| OR-7833 | scene-raise writes forms its own lowering refuses: a person placed nowhere (thrume… | closed (8 Dec, raise-1214): test/small/scene-raise-shapes | P2 | forms |
| OR-7834 | scene-raise writes acts and guards that read two ways in data/rules/scene.mercy, so… | closed (9 Dec): test/phrase-collisions | P2 | forms |
| OR-7845 | doc/architecture/features.json conflicted on nearly every rebase: each branch adds "OR-NNNN": "<feature>" lines… | closed (9 Dec, tools-1209): test/small/features-merge | P1 | testing |
| OR-7861 | A find set on the loft's shelf is told twice, the second… | closed (9 Dec, defects-1223): test/features/world/the-loft-kept.pin | P2 | lodging |
| OR-7875 | A raise to scene scripts must keep every declaration's stable id: scripts/scene-raise.ts… | closed (9 Dec, ids-1209): test/scene-raise-ids | P1 | forms |
| OR-7919 | A speech inside an event's narration is not read as speech when… | closed (6 Dec, pulp-1211): test/small/said-by | P2 | openings |
| OR-7963 | A spec that begins reference worlds costs about 3 GB of memory… | closed (7 Dec, r3-1213): test/features/world/gold-to-help.pin | P1 | testing |
| OR-7975 | A module's rules are not fired at its start by the host,… | closed (8 Dec, rest-1213): test/lazy-placements-s0 | P2 | rules-meet |
| OR-7976 | test/first-scene-browser.test.ts:97 (OR-1123's proof: one painting and one fade from a life set… | closed (9 Dec, flash-1214): test/first-scene-browser | P1 | openings |
| OR-7978 | At a desk, a sign drawn up in the sky instrument does… | closed (9 Dec, sky-1214): test/sky-focus-browser | P1 | creation |
| OR-7979 | test/title-geometry-browser.test.ts:72 is red at all four sizes. To make a kept game… | closed (11 Dec, ui-sprint): test/title-geometry-browser | P2 | title |
| OR-7983 | test/spectrum-browser.test.ts:52 ("is asked by the address, and played by touch to the… | closed (19 Dec, defects5-1219) | P2 | spectrum |
| OR-7984 | At 390×844 the newest telling of the weir's first page, or of… (cold play) | closed (19 Dec, layout-1219): test/told-newest-browser | P2 | narration |
| OR-7985 | The gold cannot be turned from the first aim taken up, and… | met again by the phone cold round (7 Dec; cold/results/2026-12-07-impatient-presser-1/audit.md §3); closed (7 Dec: test/small/gold-follows-the-job | P1 | gold-thread |
| OR-7986 | The gold leads to an aim's place when the act that advances… | closed (7 Dec, gold-1213): test/small/gold-waits-weary | P1 | gold-thread |
| OR-7987 | The Bonfire's gift, "you never want for light", is not kept in… | closed (8 Dec, bonfire-1214): test/features/character/standing-commoner.pin | P1 | belongings |
| OR-7989 | A held aim's way is folded four presses deep while new ways… | closed (9 Dec, menu-1214): test/small/place-one-page-after | P1 | rows |
| OR-7999 | The character page contradicts itself on the mind. It says `INTELLIGENCE dense`… | closed (19 Dec, sheet1-1219): test/features/interface/character-body.pin | P3 | temperament |
| OR-8002 | N1. A bounty taken up has no thread: the gold loops the… | closed (7 Dec, bounty-1213): test/bounty-lead | P1 | gold-thread |
| OR-8003 | N2. A follow row is worded as a deed in the world:… | closed (9 Dec, follow-1214): test/small/aim-row-resolve | P1 | gold-thread |
| OR-8004 | N3. On a phone every fight's newest lines are drawn twice, and… | closed (8 Dec, fight-1213): test/small/fight-fresh-once | P2 | fights |
| OR-8006 | N5. Every place of the settlement is a way from every place,… | closed (9 Dec, menu2-1214): test/small/place-one-page-after | P2 | rows |
| OR-8008 | N7. The character page says `Torchlit · 30 min left` in daylight,… | closed (20 Dec, sheet4-1220): test/features/interface/character-carries.pin | P3 | expedition-economy |
| OR-8017 | (split from OR-2324, 7 December) A willing person beside a creature whose… | closed (9 Dec, defects-1225): test/small/join-beside-a-warning | P2 | talk-focus |
| OR-8021 | Setting out, a painting of forest flashes on the page and then… | closed (9 Dec, flash-1214): test/opening-players | P1 | openings |
| OR-8024 | The fight page's head is incoherent: one rail holds the round, the… | closed (8 Dec, head-1214): test/small/fight-head-one-line | P1 | fights |
| OR-8041 | [defect] A warned threat answered by "Stand your ground" carries no danger… | closed (9 Dec, witness-1214): test/small/stand-witness | P1 | genuine-danger |
| OR-8042 | [defect] The death page names an act the player did not choose.… | closed (9 Dec, witness-1214): test/small/stand-witness | P2 | death-leaves |
| OR-8045 | [defect] A status lost in a fight is never told, and the… | closed (19 Dec, polish-1219): test/small/hidden-seen | P2 | fights |
| OR-8046 | [defect] After a beast yields, a bare "Attack" is offered with the… | closed (11 Dec, ui-sprint): test/small/blow-not-said | P2 | rows |
| OR-8059 | At 390×844 the fight's telling heading ("THE FIGHT · Whole fight", head-1214)… | closed (9 Dec): test/small/fight-fresh-scrolls | P1 | fights |
| OR-8069 | An aim to ask someone stands as its own "Resolve to ask… | closed (9 Dec, defects-1221): test/small/aim-row-resolve | P2 | gold-thread |
| OR-8072 | Lowering a scene script costs about 0.25 to 2 s an adventure,… | closed (9 Dec): test/small/scene-lowerings-kept | P2 | forms |
| OR-8077 | `Rules settle.` settled only the rules of the file that said it.… | closed (8 Dec, orderfree-1214): test/small/rule-fixed-point | P2 | forms |
| OR-8080 | The terminal lists the flat page after the four (menu-1214, OR-7989) without… | closed (9 Dec, wait-1214): test/features/interface/terminal-draws-the-question.pin | P3 | scene-acts |
| OR-8081 | On a1's landing the flat page holds rows labelled "Make much of"… | closed (9 Dec, menu2-1214): test/small/one-menu | P2 | scene-acts |
| OR-8082 | The core contact-sheet walk (`scripts/contact-sheets.ts --core`) times out on main: a1's life… | closed (14 Dec, sheet-1214) | P2 | testing |
| OR-8092 | The oubliette is still walked out of, with no door broken and… | closed (9 Dec, oubliette-1214): test/features/world/the-contested-opening.pin | P1 | openings |
| OR-8093 | An Atlas indicator's brightness changes on hover. The owner, 9 December: hovering… | closed (9 Dec, glint-1214): test/small/row-states | P2 | atlas |
| OR-8094 | Gold paths that go round or peter out on the deployed page.… | closed (26 Dec): test/small/gold-rests-hurt | P1 | gold-thread |
| OR-8095 | The company's limit is not held. The owner, 9 December: "I don't… | closed (9 Dec, limit-1214): test/small/company-limit-held | P1 | companions |
| OR-8096 | `bin/kyrie lint <campaign>`, an author's own adventure linted as a check before… | closed (8 Dec, lint-1214): test/lint-outside | P1 | testing |
| OR-8097 | The script dialect does not read as a script. The owner, 9… | closed (21 Dec): test/small/opening-scene | P1 | forms |
| OR-8098 | More than four rows, and "Something else…" opening tens of acts. The… | closed (21 Dec, four3-1219): test/one-menu-census | P1 | rows |
| OR-8100 | The fight fixtures no longer reach their fight: every browser spec that… | closed (r5) · 9 Dec: test/fight-geometry-browser | P2 | fights |
| OR-8101 | The talk walkers wait for a topic the talk no longer opens… | closed (r5) · 9 Dec: test/frame-browser | P2 | talk-focus |
| OR-8102 | Talk from the resting scene leaves the page in explore: test/talk-reached-browser.test.ts, by… | closed (r5) · 9 Dec: test/talk-reached-browser | P2 | talk-focus |
| OR-8104 | One gesture is two receipts in a talk: test/input-answered-browser.test.ts:337 ("one gesture, one… | closed (r5) · 9 Dec: test/input-answered-browser | P2 | rows |
| OR-8105 | The specs of a life's first minutes on the page are red… | closed (r5) · 9 Dec: test/mono-hour-browser | P2 | openings |
| OR-8106 | The health page has not been committed since 4 December: the nightly's… | closed (9 Dec, defects-1224): doc/architecture/health.md | P2 | testing |
| OR-8120 | The mind's arts as a feat track the monk may take | duplicate of OR-8166 (10 Dec) | P3 | callings |
| OR-8123 | No perk is selected in play. The owner, 9 December: "We don't… | closed (21 Dec, perks-1221): test/features/character/a-perk-at-rest.pin | P1 | progression |
| OR-8131 | What an act did is not told. The owner, 9 December: "it… | closed (18 Dec, floor-1218): test/small/act-consequences-told | P1 | honest-interface |
| OR-8133 | The item focus page draws apart, and coins take five presses with… | closed (21 Dec): test/small/coins-gathered-at-once | P1 | belongings |
| OR-8135 | An act that moves the company is told by the page and… | closed (9 Dec): test/small/act-told-parity | P1 | terminal |
| OR-8148 | Options in parchment, and the book's overleaf switching to parchment. The owner,… | closed (10 Dec): test/small/no-parchment | P1 | title |
| OR-8149 | The encyclopedia bookish by a frame on the dark glass, its overleaf… | duplicate (10 Dec): of OR-8503 and OR-8507 | P2 | lore |
| OR-8150 | A module's place in a town still opens off the green. A… | closed (topo-1216): test/one-menu-census | P2 | rows |
| OR-8151 | A way about a town takes a watch where it says no… | closed (topo-1216): test/small/quarters-topology | P2 | rows |
| OR-8165 | Content gated on the mystic, which a reference life can no longer… | closed (17 Dec, mystic-1217): test/small/calling-guards | P2 | callings |
| OR-8201 | One of the four reading "Talk to Oswy Hart" asks a question… | closed (9 Dec, defects-1222): test/small/four-asks-what-it-says | P1 | talk-focus |
| OR-8202 | An open place painted as a passage under the ground: "the first… | closed (9 Dec, defects-1223) | P3 | paintings |
| OR-8203 | The row that sets a find on the loft's shelf says "Put… | closed (9 Dec, defects-1225): test/reads-census | P3 | lodging |
| OR-8204 | The gold goes round at w5's wheel room on s4: a warrior… | duplicate (9 Dec, defects-1224) | P2 | gold-thread |
| OR-8260 | A reference life's walk reaches its second level within the first hour's… | closed (9 Dec, defects-1224): test/features/world/the-loop-under-porthalen.pin | P1 | progression |
| OR-8261 | The experience awards are a tenth of the SRD's, and with the… | closed (21 Dec, srd-1221): test/advancement | P1 | progression |
| OR-8300 | A conversation on a phone scrolls under the game's mark. At 390×844… | closed (11 Dec, ui-sprint): test/small/talk-how | P1 | rows |
| OR-8301 | The handbooks are parchment. The player's handbook, the referee's guide and the… | superseded (16 Dec): test/small/folio-inks | P2 | rows |
| OR-8303 | Talking to the reeve is drawn green and gives nothing. "Talk to… (cold play) | closed (9 Dec, defects-1226): test/small/promise-kept-through | P1 | atlas |
| OR-8304 | The starstone seam is drawn violet and wakes nothing. In the adit's… | closed (9 Dec, defects-1226): test/small/promise-kept-through | P1 | atlas |
| OR-8306 | The fight's hand has no room for its four. At 820×1180 and… | closed (13 Dec, frame-1224): test/fight-hand-room-browser | P1 | rows |
| OR-8307 | The narrative drawn over the place's head at 1280. In the hall… | closed (13 Dec, frame-1225): test/small/head-beside-telling | P1 | rows |
| OR-8308 | Two marks of one row read as drawn over each other. "Could… | closed (13 Dec, frame-1225): test/small/sheet-geometry | P2 | rows |
| OR-8333 | The SRD's missing conditions: dazzled, blinded, fascinated, shaken, frightened, confused, sickened, nauseated,… | duplicate (12 Dec): split into OR-8344 to OR-8347 | P2 | spellcasting |
| OR-8409 | A parse kept by its Kyr keeps the files its first reader… | closed (10 Dec, places-1210): test/small/kept-parse-places | P3 | layers |
| OR-8425 | test/frame-browser's 1440 by 900 and 390 by 844 cases fail on main:… | closed (13 Dec): test/frame-browser | P2 | testing |
| OR-8435 | A strict walk left the whole process strict: PlayTool.start's --strict-atlas set the… | closed (10 Dec, leak-1210): test/small/atlas-grounds | P1 | testing |
| OR-8442 | The README's nightly status badge gone: dropped when the README became an… | closed (13 Dec) | P2 | testing |
| OR-8478 | The way out of a building toward an aim planned a journey… | closed (13 Dec): test/features/interface/way-out.pin | P1 | travel |
| OR-8562 | One world: every adventure a place in the home hex | duplicate of OR-8125 (14 Dec) | P1 | adventures |
| OR-8564 | A fight the company begins and ends inside one act is told… | closed (14 Dec, fight-1211): test/small/fight-outcome | P1 | narration |
| OR-8565 | The long descents' wren and thorn records no longer reach their hearts:… | closed (19 Dec, mainred-1219): test/descent | P2 | testing |
| OR-8566 | A grave act chosen from the look lens is not armed: pressing… | duplicate (19 Dec, defects2-1219) | P1 | page-ui |
| OR-8568 | The rail's marks at 820 and 390 are 40 by 40 px… | closed (19 Dec, rail-1219): test/scale-browser | P2 | page-ui |
| OR-8569 | test/follow-offered-browser opens the map after Rail.earn and never finds the company's mark… | closed (19 Dec, defects4-1219): test/small/opening-told-once | P3 | page-ui |
| OR-8570 | A room a light reveals is told whole on the screen where… | closed (18 Dec, prose-1218): test/small/relit-room | P1 | narration |
| OR-8574 | A recruit's joining is no typed consequence: recruit writes travelsWith(recruit, company), not… | closed (14 Dec, spine-1214): test/small/joining-and-lessons-told | P1 | honest-interface |
| OR-8575 | A spell learned from a wonder is told by nothing: at the… | closed (14 Dec, spine-1214): test/small/joining-and-lessons-told | P1 | honest-interface |
| OR-8576 | Lighting a torch makes the adit's badger yield, and nothing says so:… | closed (18 Dec, floor-1218) | P2 | honest-interface |
| OR-8577 | A milestone achieved on a recruit or an arrival is witnessed by… | closed (18 Dec, floor-1218): test/small/milestone-earned | P2 | honest-interface |
| OR-8578 | Nothing worn can be taken off: belongings.kyr has acts to equip, give,… | closed (14 Dec, pack-1214): test/small/inventory-alone | P1 | belongings |
| OR-8610 | The knowledge door counts the screen's reads of the world only in… | closed (15 Dec, doorscope-1215): test/small/knowledge-door | P2 | architecture |
| OR-8611 | A world of its own chosen at the door or in New… | closed (15 Dec, nightly-1215): test/world-door-browser | P1 | startup |
| OR-8612 | An aim's row was cut inside a question it had begun: "Resolve… | closed (15 Dec, nightly-1215): test/small/aim-short | P2 | first-aims |
| OR-8613 | A scene's condition read a thing's word as a person by a… | closed (15 Dec, nightly-1215): packages/kyr-lang/test/scene-names.test.ts | P1 | authored-patterns |
| OR-8614 | An ending written before what brings it about came a watch late:… | closed (15 Dec, nightly-1215): test/skerrow | P1 | authored-patterns |
| OR-8618 | A world of its own named in the address (Tethys from the… | closed (15 Dec, nightly-1215): test/world-door-browser | P1 | startup |
| OR-8626 | No rail in act I | superseded (28 Dec, sweep2-1228): obsolete, overtaken by DR-267 (every lens out from the start) | P2 | rows |
| OR-8627 | Pages draw more than four menu action items on an ordinary long… | duplicate of OR-8098 (15 Dec) | P1 | rows |
| OR-8630 | The gold ends at the deep's mouth: on talirawe, a wandering mage… | duplicate of OR-8094 (15 Dec) | P1 | atlas |
| OR-8631 | Scattered coins take a look and a focus page before they can… | duplicate of OR-8133 (15 Dec) | P2 | holdings |
| OR-8636 | A speaker declared in a module's own Kyr has no pronoun in… | closed (15 Dec, nightly2-1215): test/hold-one-season | P1 | authored-patterns |
| OR-8646 | The mystic's and the monk's decisions reconciled into one record | decided (15 Dec): the owner, the original mapping is fine; OR-8166, OR-8168, OR-8169 stand | P3 | callings |
| OR-8655 | The encyclopedia's individual pages are gone: since the navigation of 14 December… | closed (15 Dec): test/small/encyclopedia-depth | P1 | lore |
| OR-8659 | Helping Wenna in the oubliette, chosen and committed, opens a talk with… | closed (16 Dec, talk-1216): test/features/interface/talk-focus.pin | P1 | rows |
| OR-8660 | Creation's "Learn these three" stands below the fold on the spells step,… | closed (19 Dec, defects-1219): test/composed-creation-browser | P1 | creation |
| OR-8669 | Focus takes the company out of the resting scene: looking at cards… | closed (21 Dec, exit2-1221): test/small/thing-focus-one-frame | P1 | rows |
| OR-8676 | Where a generated declaration was written is lost since the values path.… | closed (17 Dec, why-1217): test/office-lint | P2 | testing |
| OR-8677 | corpus-aftercare stitches a world from authored fragments that have moved. test/corpus-aftercare builds… | closed (17 Dec, aftercare-1217): test/corpus-aftercare | P2 | testing |
| OR-8678 | The page words a store's wares apart from the engine. Parity (test/offer-parity,… | closed (17 Dec, store-1217): test/offer-parity | P1 | rows |
| OR-8679 | Rules solved over the warrior's walk rose 4,023 → 4,029 (test/reads-census, red… | closed (17 Dec, reads-1217): test/reads-census | P2 | bounded-cost |
| OR-8680 | The Encyclopedia cannot be reached from the title's book link. An outside… | closed (17 Dec): test/features/interface/encyclopedia-four.pin | P1 | page-ui |
| OR-8691 | Another World is offered in Creation, and Tethys opens in the Mono… | closed (17 Dec): test/begin-flow | P1 | opening |
| OR-8700 | A second assault announced during a fight is never fought: on the… | closed (18 Dec): test/small/second-assault | P1 | engagements |
| OR-8701 | Since OR-8700 a command can hold several fights, and its telling read… | closed (18 Dec): test/small/second-assault | P1 | engagements |
| OR-8702 | Campaign isolation broken by two process-wide caches over an installation's answers: the… | closed (18 Dec, day-1218): test/small/installed-caches | P2 | architecture |
| OR-8708 | `bin/kyrie lint --help` prints no help: it runs the whole repository's lint… | closed (18 Dec): test/small/kyr-lint-help | P3 | authoring |
| OR-8709 | The aim the company follows is written by presentation: `current.following` and `current.resume`… | closed (18 Dec): test/small/presentation-writes-nothing | P2 | architecture |
| OR-8712 | Whether a set-aside aim is gone back to is decided by building… | closed (19 Dec): test/small/presentation-writes-nothing | P2 | architecture |
| OR-8713 | Kyr has no form for a kind of person: ancestries and callings… | closed (18 Dec): test/small/boundary-leaks | P2 | architecture |
| OR-8715 | A thing's act pressed in the look lens does nothing on the… | closed (19 Dec): test/small/lens-act-armed | P0 | look |
| OR-8716 | Reloading a game opened from `?campaign=` starts it over at the quay:… | closed (19 Dec, day7-1219): test/small/reload-at-address | P1 | persistence |
| OR-8718 | On mono-hour's first turn "Strike a match" is drawn past the window's… | closed (19 Dec, defects2-1219): test/mono-hour-browser | P1 | rows |
| OR-8719 | Two rulings disagree on the phone rail's marks: OR-8198 made them 40… | closed (19 Dec, rail-1219): test/scale-browser | P2 | rail |
| OR-8720 | test/press-guard-browser is flaky: green on the first dispatch, red on the second,… | closed (19 Dec, defects2-1219): test/press-guard-browser | P2 | testing |
| OR-8721 | The oubliette does not hold together: Wenna tells all her exposition at… | closed (21 Dec): test/opening-players | P1 | openings |
| OR-8722 | The first hex still has names that are not Common: plainly Westron… | closed (19 Dec): test/small/first-hex-common | P1 | names |
| OR-8724 | The rail still shows a Back mark, and Yourself as a glyph… | closed (19 Dec, rail-1219): test/small/way-back-on-the-compass | P2 | rail |
| OR-8726 | A fallen protagonist can still cast: at zero hit points, fallen, her… | duplicate of OR-8730 (18 Dec) | P1 | fight |
| OR-8730 | The oubliette's bout with Captain Morrow is told and settled against itself:… | closed (19 Dec, tell-1219): test/small/bout-comes-round | P1 | fight |
| OR-8731 | The oubliette's attack on Captain Morrow took 6,365 ms in the engine… | closed (18 Dec): test/small/fight-time-apart | P1 | performance |
| OR-8736 | Explore… worked out | duplicate of OR-8126 (19 Dec) | P1 | looking |
| OR-8739 | The command's result still written into after it is made by the… | closed (19 Dec, tell-1219): test/small/command-result-open | P2 | architecture |
| OR-8741 | AimContinuity still decides four of the aim's frontiers by the page's rows,… | closed (19 Dec, frontier2-1219): test/weir-route | P2 | architecture |
| OR-8742 | Who sits for which painting depends on when people enter the world:… | closed (19 Dec): test/lazy-placements-s0 | P1 | paintings |
| OR-8744 | A game kept in the deep does not open again (lost state):… | closed (19 Dec, facts-1219): test/small/joined-life-projected | P1 | persistence |
| OR-8745 | On the first place of a1's kin a menu's rows stand 10… | closed (19 Dec, layout-1219): test/row-spacing-browser | P2 | rows |
| OR-8746 | The company's roster in the character's head is no longer a small… | closed (19 Dec, layout-1219): test/roster-browser | P3 | page-ui |
| OR-8747 | On a phone no row of a1's first place shows its second… | closed (19 Dec, layout-1219): test/second-look-browser | P2 | rows |
| OR-8748 | The Spectrum's first hour cuts its words at every one of its… | closed (19 Dec, defects3-1219): test/spectrum-hour-browser | P2 | rows |
| OR-8749 | A fight at 390×844 shows the newest line of the telling only… | closed (19 Dec, layout-1219): test/fight-rows-clear-browser | P2 | rows |
| OR-8770 | The end of a life cuts Back to the title at the… | closed (19 Dec, defects3-1219): test/ending-reach-browser | P1 | page-ui |
| OR-8771 | test/small/install-batched failed under load in test:small's shared process (twice on 18 December:… | closed (19 Dec, defects4-1219) | P2 | incremental |
| OR-8772 | On a phone a fight's onset is never told before the company… | closed (19 Dec, defects4-1219): test/small/fight-fresh-once | P2 | fight |
| OR-8773 | test/press-place-browser's painted case waits out the talk with the boy (press-place-browser.test.ts:90): a1's… | closed (19 Dec, defects4-1219) | P3 | testing |
| OR-8774 | The page cold play's driver falls back to the page's automation leaving… | closed (19 Dec, defects4-1219) | P3 | testing |
| OR-8790 | Specs in test:small's shared process (--no-isolate) are not isolated: an engine host… | closed (19 Dec, defects5-1219): test/small/host-let-go | P2 | architecture |
| OR-8802 | Aled, cut loose after Morrow was penned and his riders had ridden… | closed (19 Dec, open-1219): test/small/opening-scene | P1 | openings |
| OR-8803 | The oubliette's lines of noon stand after noon: at 12:00 and 12:08… | closed (19 Dec, open2-1219): test/opening-players | P2 | openings |
| OR-8804 | The match lead burns the matches: all three bots struck at "unlikely"… | closed (19 Dec, open2-1219): test/opening-players | P2 | openings |
| OR-8805 | A pickup in the wheel-race cellar began the rats' fight unbidden: the… | closed (19 Dec, open2-1219): test/opening-players | P2 | openings |
| OR-8821 | A turn kept 1.5 to 1.8 MB of heap, against the experience… | closed (19 Dec, night-1219): test/small/readout-reads | P1 | incremental |
| OR-8822 | The experience gate's "Sentences of no sense" reads 224 to 232 against… | closed (19 Dec, regress-1219) | P2 | narration |
| OR-8823 | A new life's first five steps in the hole are painted as… | closed (19 Dec, regress-1219): test/scenery-kinds | P1 | paintings |
| OR-8824 | The situations and kits a new life begins with fell from 20… | closed (19 Dec, regress-1219) | P2 | openings |
| OR-8825 | The page's first act pays for what was held back: its press… | closed (19 Dec, regress-1219): test/kept-at-receipt | P1 | journeys |
| OR-8826 | While a new world is made the page no longer shows the… | closed (19 Dec, regress-1219): test/opening-read-browser | P2 | opening |
| OR-8827 | A game kept is not opened again by Continue at 390×844: test/ways-in-browser… | closed (19 Dec, regress-1219): test/ways-in-browser | P1 | persistence |
| OR-8828 | s7's led lives enter no adventure in 200 moves, where the corpus's… | closed (19 Dec, regress-1219): test/adventures-entered | P2 | adventures |
| OR-8840 | The gold says a dead end where a way is open: an… | closed (19 Dec, regress-1219): test/small/gold-read-by-another | P1 | undertakings |
| OR-8850 | A commoner chose a heroic calling: on pufopude the owner's life was… | closed (20 Dec, defects10-1219): test/features/character/standing-chosen.pin | P1 | creation |
| OR-8851 | Someone is advertised as a companion who cannot be asked: on pufopude… | closed (20 Dec, defects10-1219): test/small/companion-priced | P1 | undertakings |
| OR-8852 | The gold peters out at a lead to a place's thing the… | closed (20 Dec, defects10-1219): test/small/map-sought | P1 | undertakings |
| OR-8860 | The gold toward the barrow goes round between the green and the… | closed (19 Dec, regress-1219): test/small/gold-known-way-on | P1 | journeys |
| OR-8902 | The oubliette's Kell, bound with his own belt in the pit and… | closed (19 Dec, shapes2-1219): test/features/world/the-contested-opening.pin | P1 | openings |
| OR-8921 | Thorn's long descent no longer reaches the cisterns' heart (split from OR-8565):… | closed (21 Dec, defects16-1221): test/descent | P2 | testing |
| OR-8922 | Two of the four's intents wider than a line on a phone… | closed (19 Dec, mainred-1219): data/openings/adit/opening.scene | P2 | openings |
| OR-8923 | The continuity census's gold walk committed four changes no class tells, the… | closed (19 Dec, mainred-1219) | P1 | honest-interface |
| OR-8924 | The page walks no longer come out of the adit: test/page-walk-browser (both… | closed (21 Dec, defects15-1221): test/page-walk-browser | P1 | openings |
| OR-8960 | The terminal and the runner list a lens's acts flat, not its… | closed (21 Dec, four3-1219): test/small/lens-pages-clients | P2 | rows |
| OR-8980 | At Cloudtower's foot the gold says nothing bears on the aim while… | closed (20 Dec, defects11-1219): test/small/tower-foot-means | P1 | undertakings |
| OR-8981 | The gold leads a commoner into a fight that ends her: on… | closed (20 Dec, defects11-1219): test/gold-rounds | P1 | undertakings |
| OR-9020 | A riddle, a talk's leave and the Spectrum's trade stand apart from… | closed (21 Dec, exit2-1221): test/riddle-focus | P1 | rows |
| OR-9021 | A lens drawn only where the place's four are asked. At the… | closed (21 Dec, four3-1219): test/small/lens-pages-clients | P1 | rows |
| OR-9040 | A site painted by the kind the map knows it for falls… | closed (20 Dec, defects11-1219): test/small/site-own-painting | P2 | paintings |
| OR-9060 | The world gate's careful company runs from fights the page says it… | closed (16 Dec, vary10-1219): test/small/expedition-caution | P2 | engagements |
| OR-9160 | The oubliette's Captain Morrow is no real danger and his confrontation touches… | closed (21 Dec): test/opening-players | P1 | openings |
| OR-9161 | No ratchet holds the Kyr written in script folders: the oubliette is… | closed (21 Dec): test/small/script-kyr | P2 | forms |
| OR-9162 | The script dialect is proved in one adventure only: the adit (Under… | closed (24 Dec): test/small/opening-scene | P2 | forms |
| OR-9180 | In the oubliette the gold, under the aim to take the gear… | closed (21 Dec, defects14-1221): test/features/world/the-contested-opening.pin | P2 | gold-thread |
| OR-9181 | A plain line under a talk page (`SCENE backer-talk with storekeeper`, `[when… | closed (21 Dec, defects14-1221): test/small/scene-traps | P2 | forms |
| OR-9182 | Coming up into the oubliette's yard with Aled cut loose, the told… | closed (21 Dec, defects14-1221): test/features/world/the-contested-opening.pin | P2 | openings |
| OR-9200 | The game unresponsive at the very end of character creation, after setting… | closed (21 Dec, not reproduced): test/standing-set-out-browser | P0 | creation |
| OR-9201 | A way down skips floors: from the first level to the fourth.… | closed (21 Dec, defects12-1221): test/small/depth-steps | P1 | world |
| OR-9209 | Tethys draws paintings and portraits against its setting: from the moon to… | closed (21 Dec, defects14-1221): test/boundary-coexist | P2 | art |
| OR-9212 | The world map shows one place and goes to another of the… | closed (21 Dec, defects12-1221): test/small/one-stonegate | P1 | travel |
| OR-9213 | Worlds hold two places of one name at the world level (the… | closed (21 Dec, defects13-1221): test/small/places-named-apart | P2 | world |
| OR-9215 | The diamond does not take the colours of the pips of the… | closed (21 Dec, defects13-1221): test/small/diamond-takes-pips | P2 | page-ui |
| OR-9216 | More than one lens can be selected at once | closed (21 Dec, defects13-1221): test/small/one-lens-on | P2 | page-ui |
| OR-9220 | The shipped Tethys took two of Imbar's leaks the platform had repaired:… | closed (21 Dec, exit-1221): test/boundary-coexist | P2 | other-genres |
| OR-9221 | The exit conditions read stale and lenient evidence (scripts/health/exit.ts): conditions 4 and… (cold play) | closed (21 Dec, exit-1221): test/small/mission-exit | P1 | testing |
| OR-9222 | The health page's cold reading and the meter's acceptance score read only… (cold play) | closed (20 Dec, r5-health-9222): test/small/cold-play-health | P1 | testing |
| OR-9440 | The experience gate's "Sentences of more than one sense, four first hours"… | closed (21 Dec, defects16-1221): test/small/screen-economy | P2 | narration |
| OR-9500 | Dialogue narrativized. What a person says to the company told by an… | closed (23 Dec, speech-1223): test/consequence-census | P1 | talk |
| OR-9501 | The gold cannot lead within a conversation: a topic whose answer the… | closed (21 Dec, talkgold-1221): test/features/world/gold-to-help.pin | P1 | talk |
| OR-9503 | Commanded is not yet the public lifecycle: the browser calls session.perform() and… | closed (24 Dec, commanded-1224): test/small/commanded-movement | P1 | persistence |
| OR-9504 | A command's projection could show a later command's world: CommandProjection captured the… | closed (21 Dec, fg2-1221): test/small/commanded | P1 | persistence |
| OR-9505 | The command result carries the world's change as strings, which runtime and… | closed (24 Dec, delta-1224): test/small/event-delta | P2 | persistence |
| OR-9506 | The script dialect cannot say one incident waits on another, so the… | closed (24 Dec): test/small/situations | P2 | authoring |
| OR-9507 | Wenna's plan is an act of the pit, not a topic of… | closed (21 Dec, talkgold-1221): test/features/world/the-contested-opening.pin | P1 | talk |
| OR-9508 | The inner loop is slow: `bun run check:fast`, said to take about… | closed (22 Dec, loop-fast-1221): test/small/lint-changed | P1 | architecture |
| OR-9512 | The crystal ball did not account for an act's wait: an early… | closed (21 Dec, wait-1221): test/small/crystal-ball-slow | P1 | architecture |
| OR-9513 | A first click waits behind what the world held only through the… | closed (22 Dec, due-1222): test/lazy-placements | P1 | architecture |
| OR-9518 | A kernel relation can be declared with no telling class, found only… | closed (21 Dec, guard-1221): test/small/kernel-relations-classified | P2 | testing |
| OR-9540 | The town's leads sent the company across the map to a place… | closed (21 Dec, reach2-1221): test/small/town-leads | P1 | adventures |
| OR-9542 | The gold loops at a way within the hex: an adventure entered… | closed (r5, CI 50699158898) · 22 Dec: test/features/world/the-town-leads-out.pin | P1 | adventures |
| OR-9560 | The parse store a worktree is seeded with (scripts/machine/cache-seed.sh, 610 MB of… | closed (22 Dec, monolith-1221): test/small/kept-lowerings-edition | P2 | architecture |
| OR-9561 | The landing gate stops on a kept trace's checksums: a change that… | closed (22 Dec, repin-1221): test/traces | P2 | architecture |
| OR-9565 | The world-starters census does not see a world begun by the automated… | closed (22 Dec, lower-1222): test/small/world-starters | P2 | testing |
| OR-9566 | A journey built every step's page (the screen, then the narrator's leaf… | closed (22 Dec, paged-1222): test/small/step-page | P2 | testing |
| OR-9567 | A journey's row matching builds the whole page's screen (ScreenModel.build, Itineraries.charted) to… | closed (22 Dec, rows-1222): test/small/rows-screen | P2 | testing |
| OR-9568 | A journey keeps its pages unless its spec says it reads them… | closed (22 Dec, rows-1222): test/small/pages-unread | P3 | testing |
| OR-9569 | A placement taken up late keeps more than twice the heap it… | closed (23 Dec, late-1223): test/taken-up-lets-go | P2 | performance |
| OR-9570 | A step's choice found off the screen's rows still lays every row… | closed (23 Dec, heap-1223): test/small/rows-screen | P3 | testing |
| OR-9572 | A search for the known ways asked with an option unset and… | closed (23 Dec, heap-1223): test/small/ways-kept | P3 | performance |
| OR-9574 | A journey led was never counted as taken where its first leg… | closed (23 Dec, entered-1223): test/small/journey-led-round | P1 | gold-thread |
| OR-9575 | Two aims held lead to each other's places while the aim followed… | closed (26 Dec): test/small/idle-after-wait | P1 | gold-thread |
| OR-9581 | The gold leads the Rì's commission round between the first town's green… | closed (r5) · 22 Dec: test/career-world | P2 | gold-thread |
| OR-9582 | A province entered by both its ways in, in time, shows both… | closed (22 Dec, names-1222): test/frontier | P2 | adventures |
| OR-9583 | Worlds still held two places of one name: the world gate's band… | closed (22 Dec, names-1222): test/small/places-named-apart | P2 | world |
| OR-9587 | A Parliament of Books carried 55 talk-only topics, whose words were all… | closed (23 Dec, prune-1223): test/inert-acts-corpus-1 | P3 | authoring |
| OR-9589 | The census's curious walker wasted its steps or its days on a… | closed (23 Dec, census-1223): src/autoplay/curious.ts | P2 | adventures |
| OR-9591 | A lazily realised adventure does not behave as the world installed whole… | closed (23 Dec): src/campaign/clock-shift.ts | P1 | architecture |
| OR-9600 | At 390 by 844 the lenses taken up stand over the place's… | closed (21 Dec, defects17-1221) | P1 | page-ui |
| OR-9601 | The frame's geometry census (scripts/contact-sheet-geometry-kit.ts, GeometryKit.shown) reads what a closed <details> holds… | closed (21 Dec, defects17-1221) | P1 | testing |
| OR-9640 | A life begun in the page fails on s0, and on any… | closed (22 Dec, defects18-1222): test/start-worker-stack | P0 | startup |
| OR-9641 | Authored acts still address a person outside their talk: on s0, 15… | closed (26 Dec, slice-1226): test/consequence-census | P1 | talk |
| OR-9644 | The opening's way on is gone mid-opening in a life set out… | closed (23 Dec, defects20-1223): test/opening-read-browser | P2 | opening |
| OR-9645 | The encyclopedia's spells table opens its chapter, not the spell. test/encyclopedia-browser ("keeps… | closed (r5) · 23 Dec: test/encyclopedia-browser | P3 | lore |
| OR-9646 | The encyclopedia's table cells at 820 are 15 px, under the tablet's… | closed (r5) · 23 Dec: test/scale-browser | P3 | lore |
| OR-9647 | The browser specs' MonoBrowser.entered waits on a mode the Spectrum never draws.… | closed (r5) · 23 Dec: test/way-out-browser | P2 | testing |
| OR-9648 | The gold on the deployed page stops silent in the oubliette's yard… | closed (24 Dec, gold21-1223): test/features/world/the-contested-opening.pin | P2 | rows |
| OR-9649 | The gold on the deployed page stops silent at the wood's top… | closed (24 Dec, defects21-1224): test/small/gold-unfollowed-said | P2 | rows |
| OR-9661 | No instrument sees a request that never comes back: nothing records a… | closed (23 Dec, hang-1223): test/engine-watchdog | P1 | startup |
| OR-9662 | The save codec spread 32,768 bytes as one call's arguments at every… | closed (23 Dec, hang-1223): test/save-codec-stack | P1 | startup |
| OR-9745 | A trader asks buying or selling before the wares | closed (24 Dec, instruments-1224): test/features/world/a-deal-to-the-sale.pin | P2 | trade |
| OR-9746 | The play keeps leading to the world map and the ways beyond… | closed (24 Dec, hex-1224): test/small/town-leads | P1 | travel |
| OR-9770 | The oubliette's climb to the grate says a fall is a bruise,… | closed (24 Dec): test/small/opening-scene | P3 | opening |
| OR-9840 | With the map earned, the scene leads with journeys beyond the hex.… | closed (24 Dec, maponly-1224): test/small/beyond-the-hex | P1 | travel |
| OR-9890 | A talk opened paid a debt. At Myriil's store, with the aim… | closed (24 Dec, run1fix-1224): test/small/talk-opened-pays-nothing | P0 | talk-focus |
| OR-9891 | A debt first named when it is called in. A hero of… | closed (25 Dec): test/small/premise-over-the-dark | P1 | openings |
| OR-9892 | After a fight's page, the place told nothing of what came after… | closed (24 Dec, run1fix-1224): test/small/scene-told | P1 | fights |
| OR-9893 | The hero's card promised 5 coin and owed nothing; the life began… | closed (24 Dec, run1fix-1224): data/standing/standings.json | P1 | standing-start |
| OR-9894 | A blow told two damages, and "does not tear … armour" beside… | closed (24 Dec, run1fix-1224): test/small/every-blow-told | P1 | fights |
| OR-9895 | A healing told afterwards as "Ask Tan for a dressing, and a… | closed (24 Dec, run1fix-1224): test/small/healing-priced | P1 | narration |
| OR-9896 | A job's pay told only as a chalk mark. "'11 coin,' says… | closed (24 Dec, run1fix-1224): src/world/town-tally.ts | P1 | jobs |
| OR-9897 | After "We're square" and a smile, the store served nothing, and its… | closed (24 Dec, run1fix-1224): data/origins/debt/origin.kyr | P1 | markets |
| OR-9898 | A held gold row did nothing at a second press, and nothing… | closed (r5, browser 50707302969) · 24 Dec: test/opening-read-browser | P1 | rows |
| OR-9899 | A refusal's reason unsaid. Myriil will not deal with one who beat… | closed (26 Dec, slice-1226): test/small/refusal-reason-said | P1 | refusal |
| OR-9900 | A companion's attack names a weapon they do not hold. "Attack with… | closed (24 Dec, run1b-1224): test/small/mill-told | P1 | weapon-kinds |
| OR-9930 | Wenna speaks of a life made a woman as "him". P32 of… | closed (24 Dec, run1b-1224): test/small/mill-told | P1 | openings |
| OR-9931 | A voice in the pitch dark is seen to look and to… | closed (24 Dec, run1b-1224): test/small/mill-told | P1 | voices |
| OR-9932 | After a fight's Go on, what came of the fight is told… | closed (24 Dec, run1b-1224): test/features/world/the-contested-opening.pin | P1 | narration |
| OR-9933 | The straw rope found in the pit never reaches the gear. P19,… | closed (24 Dec, run1b-1224): test/small/mill-told | P1 | openings |
| OR-9934 | The pit takes the life's gear and says nothing. P30: the shortbow… | closed (25 Dec, run2b-1225): test/opening-players | P1 | openings |
| OR-9935 | Aled is cut loose with no blade. P35: the life had none,… | closed (24 Dec, run1b-1224): test/small/mill-told | P1 | openings |
| OR-9936 | The cellar tells a cut rope still hanging, beaten rats still here,… | closed (24 Dec, run1b-1224): test/small/mill-told | P1 | openings |
| OR-9937 | Wenna once free has only the old questions. P50–52, P71–73: freed, and… | closed (24 Dec, run1b-1224): test/small/mill-told | P1 | openings |
| OR-9938 | The shrine has a roof of shingles and rain through its thatch,… | closed (24 Dec, run1b-1224): test/small/mill-told | P1 | towns |
| OR-9950 | The flight record's summary could name the wrong boundary a hung request… | closed (24 Dec, flake-1224): test/small/flight-record-reloaded | P1 | startup |
| OR-9991 | The PHB's Lives and Skills page: professions misaligned with their glyphs, and… | closed (25 Dec, books3-1225): test/small/book-heads | P2 | docs |
| OR-10020 | "Attack Captain Morrow" was forecast "likely beat", and the company was routed.… | closed (25 Dec, run2a-1225): test/small/forecast-says-doubt | P1 | fight |
| OR-10021 | A bout said to end "at the first fall" went on past… | closed (25 Dec, run2a-1225): test/small/bout-kills-no-one | P1 | fight |
| OR-10022 | At 4 of 12 after the rout, the gold led up to… | closed (25 Dec, run2c-1225): test/opening-players | P1 | undertakings |
| OR-10023 | A gold row of play answered its first press with its aside… | closed (25 Dec, run2a-1225): test/small/play-press-takes | P1 | page-ui |
| OR-10024 | "Morrow comes at you across the cobbles" was told in the cellar,… | closed (25 Dec, run2a-1225): test/small/fell-on-unheralded | P1 | fight |
| OR-10025 | "The compass" in the oubliette's pit changed nothing. P44: lit, the grate… | closed (25 Dec, run2a-1225): test/small/compass-where-a-way-is | P1 | page-ui |
| OR-10026 | "A closer look would tell you something" over the aim's own step… | closed (25 Dec, run2a-1225): test/small/closer-look-said | P1 | atlas |
| OR-10027 | Pressing "Set out into Greengrove" again cleared its words, so that it… | closed (26 Dec, slice-1226): test/composed-creation-browser | P1 | creation |
| OR-10028 | A company that fled Morrow in the yard was put back in… | closed (25 Dec, run2c-1225): test/opening-players | P1 | fight |
| OR-10040 | The oubliette's first page holds back the gear taken and Wenna's threat.… | closed (25 Dec, run2b-1225): test/small/charge-situated | P1 | openings |
| OR-10041 | A collect said nothing, and its row left the list. P51: after… | closed (r5, browser 50707302969) · 25 Dec: test/opening-read-browser | P1 | rows |
| OR-10042 | The iron bar taken is carried nowhere. P58, P102: "Take the iron… | closed (25 Dec, run2b-1225): test/small/mill-told | P1 | openings |
| OR-10043 | The toll-silver dug up is carried nowhere, and given anyway. P100–102, P110:… | closed (25 Dec, run2b-1225): test/small/mill-told | P1 | openings |
| OR-10044 | The aim says three matches when two or one are left. P26,… | closed (25 Dec, run2b-1225): test/small/mill-told | P1 | openings |
| OR-10045 | A companion who said she comes is shown nowhere at rest. P111–127:… | closed (r5, browser 50707302969) · 25 Dec | P1 | page-ui |
| OR-10046 | "Seen for yourself" of what was only heard. P36: Wenna's topics on… | closed (25 Dec, run2b-1225): test/small/heard-not-seen | P1 | teaching |
| OR-10047 | Aled is hanged from his wheel while he lies down in the… | closed (25 Dec, run2b-1225): test/small/mill-told | P0 | openings |
| OR-10067 | The last coin spent went untold. A row that cost the purse's… | closed (25 Dec, told-1225): packages/kyr-lang/src/world.ts | P1 | narration |
| OR-10068 | A companion fallen is drawn standing. A companion felled in a fight… | closed (25 Dec, told-1225): test/small/told-contract | P1 | narration |
| OR-10070 | Down is held as dead in the world, and an observation tells… | closed (26 Dec, slice-1226): test/small/down-not-dead | P1 | narration |
| OR-10120 | A try that failed into a fight said no roll. P58: "Tell… | closed (26 Dec, run3fix-1226): test/opening-players | P0 | fight |
| OR-10121 | The character page's way back did nothing. P35: the gold "← —… | closed (26 Dec, run3fix-1226): test/small/book-put-away-first | P1 | page-ui |
| OR-10122 | A debt first named when it fell due, and claimed before the… | closed (26 Dec, run3fix-1226): test/opening-players | P1 | openings |
| OR-10123 | Aled, standing, laid by his mill, and gone from the company untold.… | closed (26 Dec, run3fix-1226): test/opening-players | P1 | openings |
| OR-10124 | The toll-silver's split untold. P55–P76: the sack dug up before Aled and… | closed (26 Dec, run3fix-1226): test/opening-players | P1 | openings |
| OR-10125 | What was told of Morrow's riders and Wenna kept by no world.… | closed (26 Dec, run3fix-1226): test/opening-players | P1 | openings |
| OR-10126 | An offered job dropped. P118–P121: Garrick Thorne's "Kill them for me …… | closed (26 Dec, run3fix-1226): test/opening-players | P1 | gold-thread |
| OR-10127 | A fight's lines contradict its stakes. P42: the rats' row said "It… | closed (26 Dec, run3fix-1226): test/features/conflict/fights-turn.pin | P1 | fight |
| OR-10129 | One of the company said to gather "your" things. P41: "Gytha gathers… | closed (26 Dec, run3fix-1226): test/opening-players | P2 | narration |
| OR-10140 | A turn kept 2.1 MB of heap, against the experience gate's 921… | closed (18 Dec, heap-1226): test/small/kept-holds-no-world | P1 | incremental |
| OR-10150 | Aled, cut loose, had nothing to say, and his name said him… | closed (26 Dec, run4fix-1226): test/opening-players | P1 | openings |
| OR-10151 | Wenna said to stand in the black water after she was levered… | closed (26 Dec, run4fix-1226): test/opening-players | P1 | openings |
| OR-10152 | Told "Out, and don't come back", the company walked back into Morrow's… | closed (26 Dec, run4fix-1226): test/opening-players | P1 | openings |
| OR-10153 | The pit said its grate bolted beside the grate standing open. P33,… | closed (26 Dec, run4fix-1226): test/opening-players | P1 | openings |
| OR-10154 | Let out on "the ford road", the company stood in Myriil's store,… | closed (26 Dec, run4fix-1226): test/opening-players | P0 | openings |
| OR-10155 | Kell taken, his key and lantern were untold and out of reach.… | closed (26 Dec, run4fix-1226): test/opening-players | P2 | openings |
| OR-10156 | Dropped back in the pit, the aims led to the yard and… | closed (26 Dec, run4fix-1226): test/opening-players | P1 | openings |
| OR-10157 | A rest broken by the hanging healed nothing and said nothing of… | closed (26 Dec, run4fix-1226): test/opening-players | P1 | narration |
| OR-10158 | A purchase at the store said to be untold. P114: Bandages bought… | closed (26 Dec, run4fix-1226) | P2 | narration |
| OR-10159 | Wenna silent through her father's hanging, and the store with nothing to… | closed (26 Dec, run4fix-1226): test/opening-players | P2 | openings |
| OR-10160 | The dark's lines are seen only while the world is drawn. A… | closed (26 Dec, dark-1226): test/small/premise-over-the-dark | P1 | openings |
| OR-10161 | "As good as your your shortbow". P113: a ware beside a thing… | closed (26 Dec, run4fix-1226): test/small/purchase-compare | P2 | narration |
| OR-10162 | A label run into the words beside it in the page's text.… | closed (26 Dec, dark-1226): test/small/words-apart | P2 | page-ui |
| OR-10163 | Come back into the mill yard, the page told nothing of it.… | closed (26 Dec, dark-1226): test/small/sight-told-on-return | P1 | page-ui |
| OR-10164 | A check the player chose made by a companion, unsaid until rolled.… | closed (26 Dec): test/small/check-maker-said | P2 | talk-focus |
| OR-10180 | The fight's log said a blow twice, and seemed to rewrite itself.… | closed (26 Dec, run5fight-1226): test/small/fight-fresh-scrolls | P1 | fights |
| OR-10181 | A fight said won "without a wound" that wounded the company. P42:… | closed (26 Dec, run5fight-1226): test/small/fight-won-own-words | P1 | fights |
| OR-10182 | A fight forecast "should be won … though not unhurt" that downed… | closed (26 Dec, forecast-1226): test/small/forecast-calibrated | P2 | fights |
| OR-10183 | A level earned and never told. P96-P125: Tam's experience passed a thousand… | closed (26 Dec, run5fight-1226): test/small/level-earned-told | P1 | progression |
| OR-10184 | Rations eaten without a word. P68, P134: rations 2 → 1 →… | closed (26 Dec, run5fight-1226): test/small/told-fight | P1 | needs-without-chores |
| OR-10185 | A charge told that the world never made. P141: run from the… | closed (26 Dec, run5fight-1226): test/small/told-fight | P1 | engagements |
| OR-10190 | No bed or healer known, at the shrine that sells both. P72-P75:… | closed (26 Dec, run5world-1226): test/small/care-here | P1 | healing-ways |
| OR-10191 | The banner's reckoning of a site against the rows'. P34, P43, P79:… | closed (26 Dec, run5world-1226): test/features/world/gold-to-help.pin | P1 | gold-thread |
| OR-10192 | A told time the world did not keep. P68-P85: "In a few… | closed (26 Dec, run5world-1226): test/small/a-device-goes-off | P1 | engagements |
| OR-10193 | Aled gone from the company without a word. P34: at the adit… | closed (26 Dec, run5world-1226) | P2 | narration |
| OR-10194 | The gold into an ambush at low health, unwarned. P138: at 5… | closed (26 Dec): test/small/gold-rests-hurt | P1 | gold-thread |
| OR-10195 | A wheel freed "by shoulder" with the bar in hand. P137-P145: a… | closed (26 Dec, run5world-1226): test/small/feat-told | P2 | tools-matter |
| OR-10200 | An act that did nothing it told: sat in the straw, an… | closed (26 Dec, run5pit-1226): test/small/told-identity | P1 | scene-acts |
| OR-10201 | A second rest re-showed the first rest's page: noon told again in… | closed (26 Dec, run5pit-1226): test/small/repeat-refused | P1 | scene-acts |
| OR-10202 | Told places the world does not hold, and a told house with… | closed (26 Dec, run5pit-1226): test/small/told-places | P1 | undertakings |
| OR-10203 | Kell came down the ladder, and a rider walked the company out… | closed (26 Dec, run5pit-1226): test/features/world/the-contested-opening.pin | P2 | openings |
| OR-10270 | The lenses hid the scene's own acts, and the only way out… | closed (26 Dec, lenses-1226): test/small/lens-kept | P1 | rows |
| OR-10271 | A heal said only as the herb used up. P107: "Tend Sibyl:… | closed (26 Dec, lenses-1226): test/small/body-told-from-delta | P2 | narration |
| OR-10272 | The row named the player, and Wenna made the roll. P51: "Tell… | closed (26 Dec, lenses-1226): test/small/check-maker-said | P1 | talk-checks |
| OR-10273 | A lead withdrawn without a word: Myriil's store gone after a talk.… | closed (26 Dec, lenses-1226): test/small/led-through-a-talk | P1 | rows |
| OR-10295 | The gold goes round the barrow when the aim's step is a… | closed (20 Dec, r5): test/small/leave-last | P1 | gold-thread |
| OR-10300 | A level earned in a command's first fight, told on no page.… | closed (26 Dec, drawn-1226): test/features/conflict/fights-foretold.pin | P1 | narration |
| OR-10301 | A fight's end said "unhurt" of a member mended in the command's… | closed (26 Dec, drawn-1226): test/features/conflict/fights-foretold.pin | P2 | fights |
| OR-10302 | The last ration eaten on arriving, held behind the danger. P115: coming… | closed (26 Dec, drawn-1226): test/small/arrival-keeps-consequences | P1 | narration |
| OR-10304 | The told walk read lines no page draws. The told walk (ToldContract.turn)… | closed (26 Dec, drawn-1226): test/features/conflict/fights-foretold.pin | P1 | narration |
| OR-10305 | Look gold for a row already drawn. P35: in the pit, Wenna's… | closed (26 Dec, drawn-1226): test/features/world/gold-to-help.pin | P1 | rows |
| OR-10306 | "Tell Dayereth plainly what you mean to do" never said what was… | closed (26 Dec, drawn-1226): test/small/declared-words-drawn | P2 | talk-focus |
| OR-10307 | The compass said nothing of what it did. P110–P111: pressed twice at… | closed (26 Dec, drawn-1226): test/features/world/gold-to-help.pin | P2 | rows |
| OR-10310 | "You would likely beat Captain Morrow", and the bout was lost four… | closed (26 Dec): test/small/forecast-yard | P1 | fights |
| OR-10311 | One goblin band, two forecasts side by side. impatient-presser-v3-3, P92: "Attack the… | closed (26 Dec): test/features/conflict/words-at-a-cost.pin | P2 | fights |
| OR-10312 | A blockade told, and the gold walked past it. impatient-presser-v3-3, P95 and… | closed (26 Dec): test/small/gold-standoff | P1 | gold-thread |
| OR-10313 | The gold stops without a word. impatient-presser-v3-3, P107: at the ore bin,… | closed (26 Dec): test/small/gold-contract | P1 | gold-thread |
| OR-10314 | The gold onto a risk its own row says could kill. impatient-presser-v3-3,… | closed (26 Dec): test/small/gold-contract | P1 | gold-thread |
| OR-10315 | An act broke what the clue needs, unwarned. impatient-presser-v3-3, P150-P153: "Prise the… | closed (26 Dec): test/small/destroyed-grave | P1 | gold-thread |
| OR-10316 | The gold went round the haulage level. impatient-presser-v3-3, P112: haulage way, shaft… | closed (26 Dec): test/small/gold-contract | P2 | gold-thread |
| OR-10318 | The store weighed a weapon by its die, the sheet by the… | closed (26 Dec): test/small/purchase-compare | P2 | narration |
| OR-10331 | The way up to the mill yard is clipped after the rat… | closed (r5): test/small/scene-told | P2 | rows |
| OR-10332 | At 1280 the fight log fades the painting's dark backing away with… | closed (r5): test/small/fight-fresh-scrolls | P2 | fights |
| OR-10333 | A sight added to a running campaign loses its placement in the… | closed (r5): test/small/perceived-parts | P2 | teaching |
| OR-10334 | Grounding Ianto's boat counts as delivery. The salter pays for a whole… | closed (r5): test/pans-cut | P1 | jobs |
| OR-10335 | The careful expedition buys a cloak of protection and counts it as… | closed (r5): test/small/expedition-caution | P2 | testing |
| OR-10336 | In WebKit a first hold at Standing and Calling can leave creation… | closed (r5): test/small/press-hold | P1 | rows |
| OR-10337 | The warren loses the route outside after fighting the rats. The compass… | closed (r5): test/small/way-back-on-the-compass | P2 | rows |
| OR-10338 | Gilbert's name reads 4.34 against 4.5 on the army's road at 390. | closed (r5) | P2 | rows |
| OR-10339 | The contact walk tries the ravine ladder with the spider still at… | closed (r5) | P2 | testing |
| OR-10340 | Iscoed loses the gold after finding the service ladder and again after… | closed (r5): test/iscoed-opening | P1 | undertakings |
| OR-10341 | The gold Search here row says the spider prevents a search that… | closed (r5): test/small/a-device-goes-off | P1 | rows |
| OR-10342 | At 390 the restart row ends mid-word after a death. | closed (r5): test/small/ending-page | P2 | rows |
| OR-10346 | Looking at a find after More gives no engine command to open… | closed (r5): test/small/thing-focus-one-frame | P1 | rows |
| OR-10347 | A wounded mage follows gold from the stones to a bed and… | closed (r5) | P1 | undertakings |
| OR-10348 | Arrival lost Gant at Freezeland Street and the Lady with her glass… | closed (r5): test/small/speech-verbatim | P2 | page-ui |
| OR-10349 | The Spectrum first-hour census reports every phone menu button outside the screen. | closed (r5) | P2 | testing |
| OR-10350 | The crystal ball times the wrong frame when a fight sends more… | closed (r5) | P2 | fight |
| OR-10351 | A place named by a bound event is lost as a direction. | closed (r5) | P2 | undertakings |
| OR-10352 | Wenna sends the prisoner out to find help while the grate is… | closed (r5): test/features/world/the-contested-opening.pin | P2 | opening |
| OR-10353 | The same scene in a second book still sends the reader to… | closed (r5) | P2 | author-feedback |
| OR-10355 | A two-digit price loses its opening quotation mark and the speaker of… | closed (r5): test/typography | P2 | talk |
| OR-10356 | Finnan’s news of the lost party, its return and the welcome home… | closed (r5): test/small/told-typed | P2 | talk |
| OR-10601 | A thing's state changes what it does: a state names the kind the thing is while it lasts | closed (28 Dec, keen-1228): test/small/state-kinds | P2 | architecture |
| OR-10604 | Speech has terms and authority: a word given binds whoever serves the giver, for its term | closed (28 Dec, word-1228): test/small/word-given | P2 | architecture |
| OR-10605 | A kind of place has laws of its own: what its ways are is said once, of the kind | closed (28 Dec, places-1228): test/small/way-laws | P3 | architecture |
| OR-10641 | A building the planner drew gains a room in play: the company's own house takes a still-room or a cellar, where its kit would put it | closed (28 Dec, house-1228): test/small/house-grows | P3 | architecture |
| OR-10940 | Whoever a painted sitter fits is drawn as one, and no two people of a town share a sitter | closed (28 Dec, pictures-1228): test/small/sitters | P2 | art |
| OR-10941 | The books' chapters are opened by plates in the books' own look | closed (28 Dec, pictures-1228): test/small/book-openings | P2 | art |
| OR-11094 | A perk for each trait of the persona, offered to whoever has it | closed (28 Dec, perks-1228): test/small/trait-perks | P2 | perks-unlock |
| OR-11095 | A standing trait for each of the sixteen archetypes | closed (24 Dec, perks-1228): test/small/roles-read; ten of them, the six that wait split into OR-11024 to OR-11029 | P2 | perks-unlock |
| OR-11159 | The woods beside the first town are worth a walk | closed (24 Dec, misread): the 66 "dead ends" were the ways in to other countries, hidden until told of (RegionGates.leads); the wood is eleven places, eight with somebody or something there | P1 |  |
| OR-11188 | Trade kept no mark: on the painted page its own row in the talk never drew the one it had, nor did any ware or sale inside it; it always opened on buying, and could stand behind Something else… | closed (24 Dec, instruments-1224): test/features/world/a-deal-to-the-sale.pin | P1 | trade |
| OR-11189 | A dealer who names a price for a thing was marked by nothing with that thing in the pack; only a sale at half its worth was | closed (24 Dec, instruments-1224): src/presentation/deals.ts, test/features/world/a-deal-to-the-sale.pin | P1 | trade |
| OR-12011 | A narrator adjudicates a player's own attempt in the world's vocabulary | closed (26 Dec): test/the-long-man-company, test/play-ruling | P2 | three-interfaces |
| P1 | A promoted choice is a promise: a false-promise corpus | reference: lives in AP-01 (R9) | — |  |
| P2 | Three-level navigation; never an empty scene with a way out | reference: lives in AP-07, E136 | — |  |
| P3 | Stable control positions | reference: lives in UI-01, E136 | — |  |
| P4 | Paintings that contradict the text | reference: lives in CP-01; handoff §3 | — |  |
| P5 | Colour vocabulary exceeds comprehension | reference: lives in atlas synthesis | — |  |
| P6 | Too many aims dilute commitment | reference: lives in E153 | — |  |
| P7 | Search as an interface tax; decision context before irreversible choices | reference: lives in AP-08 | — |  |
| PA-01 | The studio's mark cut short by the title (the owner, 17 November,… | fixed (17 Nov): test/studio-mark-browser | P1 |  |
| PA-02 | Creation flickers on entering it (Phase A §2) | fixed (reconciled 17 Nov): web/reader/shell.tsx | P1 |  |
| PA-03 | Names: too few offered, two a page; a dwarf Morgren met his… | fixed (reconciled 17 Nov): test/family-identity | P1 |  |
| PA-04 | Creation's page is the engine's question: the client still keeps a page… | fixed · 14 November: test/small/creation-question | P1 |  |
| PA-05 | Creation as an entry into the encyclopedia: considering an ancestry or calling… | bankrupt (29 Nov) | P2 |  |
| PA-06 | Dual presentation and input: an option drawn as an instrument (a card,… | bankrupt (29 Nov) | P2 |  |
| PA-07 | A compass as equipment that unlocks verbs: set a known destination or… | bankrupt (29 Nov) | P3 |  |
| PA-08 | World assembly and social structure: can Kyr and Deem generate people within… | bankrupt (29 Nov) | P2 |  |
| PA-09 | Sending and contact abilities: choose an eligible person known to the caster,… | bankrupt (29 Nov) | P3 |  |
| PA-10 | Phase B: audit the testing arrangements; a small vocabulary of adventure expectations;… | bankrupt (29 Nov) | P2 |  |
| PA-11 | Phase C: the atlas of actions: diversity-aware promotion, the five-colour lens hypothesis,… | bankrupt (29 Nov) | P2 |  |
| PA-12 | Three starting forms of agency: a commoner first and always available, an… | duplicate (19 Nov) | P2 |  |
| PB-01 | "I shouldn't open a topic to find 30 rumors beneath it. Just… | fixed | P1 |  |
| PB-02 | No compound actions outside combat: compose them, one flat single-depth list. Measured… | closed (20 Nov, 7a3b06f51): test/small/flat-outside-fight | P1 |  |
| PB-03 | Navigation into and around a space still "feels off somehow": not yet… | duplicate of OR-113 (19 Nov, audit) | P1 |  |
| PB-04 | The cursor is far too small; a long-press should fill the radius… | fixed | P1 |  |
| PB-05 | "Details" in creation is a stray non-action button: elide it (a meaningful… | fixed | P1 |  |
| PB-07 | Never more than four cards at once: the ancestry page still shows… | fixed | P1 |  |
| PB-08 | The sign wants a true night-sky star engine that swings round to… | duplicate of OR-70 (19 Nov, audit) | P2 |  |
| PB-09 | One click must be enough: no two clicks a page to choose… | superseded (16 Nov) | P1 |  |
| PB-10 | The intro is overdone: the bright yellow square and the hard vertical… | superseded (16 Nov) | P1 |  |
| PB-11 | Found: `test/small/callings-differ` fails in `bun scripts/test-changed.ts`'s combined `--no-isolate` run and passes alone… | not reproduced (19 Nov, audit): test/callings-differ | P3 |  |
| PB-12 | Housekeeping (15 Nov): 27 merged `ci/*` branches deleted on the remote; the… | superseded (19 Nov, audit) | P2 |  |
| PB-13 | The promise-fidelity walk, re-run (15 Nov; scripts/promise-fidelity over a1, b2, c3 and… | fixed (19 Nov, audit) | P2 |  |
| PB-14 | A journey stopped on the road by a meeting leaves the map… | fixed (17 Nov): test/follow-offered-browser | P1 |  |
| PB-15 | Follow is not offered while a lens (Who, talk) is open; the… | closed (by design, 15 Nov, BN-04) | P2 |  |
| PB-16 | The gold walker (autoplay `gold`, which now follows the first aim held)… | fixed (17 Nov, round 7): test/small/aim-lead | P1 |  |
| PB-16b | Traced (15 Nov): at a1's w2 the followed aim names only w2… | fixed (17 Nov): test/speaking-door-business | P1 |  |
| PB-17 | The map is a separate navigation surface: its big generic ENTER for… | fixed (17 Nov, the page's part): test/map-browser | P1 |  |
| PB-18 | Intent catalogue (scripts/intent-catalogue.ts, test/small/intent-catalogue): all 83 library schemas placed in ten families;… | duplicate (19 Nov) | P2 |  |
| PB-19 | A1 mage, gold walker, 40 steps (`bun scripts/matrix-walk.ts --classes mage --races human… | duplicate of PB-17 · 16 Nov | P2 |  |
| PB-20 | Capstones: the owner's table of 51 features mapped as claims with proofs… | fixed (15 Nov): test/small/capstones | P2 |  |
| PB-21 | Search the story (done: web/reader/story-search.ts, Sheet.Story, test/small/story-search): the capstone "scrollback and search"… | duplicate of PB-21b (19 Nov, audit) | P2 |  |
| PB-21b | Built since the design above (15 Nov): haggling (`haggle`, `haggle_item` in data/rules/services.kyr:… | bankrupt (29 Nov) | P2 |  |
| PB-22 | Owner, 15 Nov evening: the sign's sky should pan like a real… | fixed (15 Nov) | P2 |  |
| PB-23 | Colour: five tones only (gold, green, blue, red, violet) pinned in the… | closed | P2 |  |
| PB-24 | Promise fidelity, 15 Nov night (`bun scripts/promise-fidelity.ts a1,b2,c3 24`): exploration promises kept… | closed (20 Nov, tribunal): test/small/aspect-truth | P1 |  |
| PB-25 | The scene's lens is paged, four acts at a time with a… | closed 16 Nov | P2 |  |
| PB-26 | Retracted (16 Nov; first dated 17 Nov in error): a walker's artefact.… | closed | P3 |  |
| PB-27 | The same play in a1: a talk with someone who may come… | closed (a walker's artefact) | P3 |  |
| PB-29 | Path groups outside a fight, a store and creation that still open… | closed (24 Nov): test/flat-walk | P1 |  |
| PF-01 | A drawn facet is a promise its act keeps: test/small/promises-kept (each facet's… | fixed | P1 |  |
| PF-02 | The runner (the terminal's agents, the walkers) offered an opener done by… | fixed | P1 |  |
| PF-03 | Every remaining break is the `held` why (an aim heard of, not… | fixed | P1 |  |
| PG-01 | Character standing as a progression framework (the owner, 19 November, doc/design/directions-2026-11-19.md (archived: docs-prune-2026-12-28) §3):… | bankrupt (29 Nov) | P3 |  |
| PL-01 | The headless terminal hid the page's promises: no signals, no Follow, an… | fixed: test/terminal-piped | P1 |  |
| PL-02 | A journey's fights were fought for the player (headless `travel:` legs used… | fixed: test/small/journey-fight | P1 |  |
| PL-03 | Blue ("to learn") on an act that teaches nothing: the wagoner's "Offer… | fixed: test/small/blue-teaches | P1 |  |
| PL-05 | Gold on whatever has its own act at the place the aim… | fixed: test/small/gold-at-the-place | P0 |  |
| PL-06 | After an aim is seen through, nothing pulls: no aim held, the… | duplicate of T24-18 | P1 |  |
| PL-07 | Fights at the first places are trivial: the den's two zombies never… | duplicate of CB-01 | P1 |  |
| PL-08 | Gold on "Search" wherever the aim names the place, though nothing is… | fixed: test/small/gold-thread | P0 |  |
| PL-09 | A companion "binds the hurt" of a company with nothing wrong but… | fixed: test/small/care | P2 |  |
| PL-10 | In the pitch-dark cellar the way through the gnawed hole is offered, and gold,… | fixed: test/small/gold-fight | P2 |  |
| PL-11 | In the rat-runs, the rats the followed aim is to clear in… | fixed: test/small/gold-fight | P0 |  |
| PL-12 | At the place an aim is about, the gold goes through every… | fixed for a town's doors (its typed form is the lead's to decide): test/small/gold-doors | P0 |  |
| PL-13 | Gold leads back to the aim's place, already visited, where nothing can… | fixed: test/small/gold-lead | P1 |  |
| PL-14 | In an authored adventure, Follow this leads nowhere: The Lull's first aim… | fixed | P1 |  |
| PL-15 | The talk ranked and gilded replies by their words: "Tell …"/"Pay …"/"would come along" led, and a reply whose words echoed the aim's… | fixed: test/small/talk-weight | P1 |  |
| PL-16 | An authored adventure's hook not led: Tessary's eel-wife's notice on the Landgate… | fixed: test/small/read-notice | P1 |  |
| PL-17 | What Tessary Owes gives the company Davy's coat on its first step… | fixed (data c89dd2eb) · 17 Nov: test/what-tessary-owes-company | P2 |  |
| PL-18 | The own-hex guard (E155: never across the country to a place in… | fixed: test/small/own-hex | P1 |  |
| PL-19 | At the dead man's map's keep the search the map marks is not led, and the gold goes to parleying with the hobs:… | fixed: test/small/gold-step-room | P0 |  |
| PL-20 | A danger led "Talk to" onto nothing to say: the hobs' Gaffer,… | fixed: test/small/talk-when-asked | P1 |  |
| PL-21 | The debt's gold at the inn was "Ask Osmund Pyle to come… | fixed: test/small/debt-purse | P0 |  |
| PL-22 | A chest picked open says only "stands open": the stolen chalice in… | fixed: test/small/opened-box | P2 |  |
| PL-23 | Inside the site a coin aim names, the gold walks every room… | fixed: test/small/gold-site | P1 |  |
| PL-24 | Kahitude's brothers' errand names Lapisrecs, whose writing tells the successors' history, not the history the errand waits… | fixed (playability batch 9): test/errand-teaches | P1 |  |
| PL-25 | a1 debt: at Marsh Howe's cleared den the foreground was only the way out, its search for the coin… | fixed: test/small/debt-purse | P0 |  |
| PL-26 | The terminal's foreground dropped the glance's quiet row of ways (by exit… | fixed: test/small/terminal-ways | P1 |  |
| PL-27 | The debt's chain stops at the second old place: Marsh Howe searched, the aim… | fixed: test/small/debt-chain | P1 |  |
| PL-28 | kite wanderer: the fever followed in Newmeet's crowded market, nothing gold, the… | fixed: test/small/fever-shop | P0 |  |
| PL-30 | In the page the first page said no goal and offered no… | fixed: test/small/first-goal-unfollowed | P1 |  |
| PL-32 | In the page at Merscstede the aim's person (Lindal) has a blue… | fixed | P1 |  |
| PP-01 | A default literary policy for ordinary events, and why the old guidance… | fixed (17 Nov): doc/authoring/plain-prose.md | P0 |  |
| PP-02 | A prose lint: banned expressions and constructions, each earned by a cited… | fixed (17 Nov): test/small/prose-lint | P0 |  |
| PP-03 | A watchlist of suspicious constructions for an editor, each with its evidence,… | bankrupt (29 Nov) | P2 |  |
| PP-04 | The first hour's commonest ordinary passages rewritten plainly, facts and consequences unchanged:… | fixed (17 Nov) | P1 |  |
| PP-05 | The reference corpus: the 30 passages a first hour meets most, read… | bankrupt (29 Nov) | P2 |  |
| PP-07 | Talking to the wagoner while the cart is in the ditch tells… | fixed (18 Nov) | P2 |  |
| PR-01 | R5: the save schema is `version: 1` with no migration path; a… | bankrupt (29 Nov) | P2 |  |
| PR-03 | Save size: the downloadable whole game is 22 MB and the raw… | duplicate (25 Nov) | P3 |  |
| PR-05 | Client parity covers no fight | fixed (19 Nov, burn-6): test/client-parity-fight | P2 |  |
| PR-06 | Saving during a fight | bankrupt (29 Nov) | P3 |  |
| PR-07 | "Story after a reload shows only what happened since" | not reproduced (19 Nov, verified) | P3 |  |
| PR-08 | Following an aim, the scene leads with its one gold way, and… | decided (16 Nov): test/small/compass | **P1, recurring** |  |
| PV-05 | The Eye: a mixed party (warrior, thief, mage) against a discerner or… | bankrupt (29 Nov) | P2 |  |
| R7-01 | Torches die in the middle of an act, and nothing says so | fixed (E145): test/small/torch-out | P2 |  |
| R7-02 | Fights trivial with a warrior in the company; a bard "barely played"… | duplicate of CB-01 | P1 |  |
| R7-03 | Go… lists every place in town as "20 minutes"; the conversation log… | fixed (11 Nov night): test/small/walk-minutes | P3 |  |
| R9-01 | The crypt aim dead-ends at the man with the black candle: one… | not reproduced (closed 16 Nov): data/generation/town/undertown.kyrt | P1 |  |
| R9-02 | Peren's lodger, "out after dark with grave-dirt on his boots", is never found; a night… | fixed (E211) · 13 Nov: test/lodger-found | P1 |  |
| R9-03 | Blue pips on people the company has not met promise something; talking… | fixed | P2 |  |
| R9-04 | The travelling circus's ring of wagons is drawn with houses on the… | fixed (gb, 14 Nov): test/small/town-stands-for-its-rooms | P1 |  |
| R9-06 | A fight's status against its log: "shrugs off the armor shred" while… | fixed (19 Nov, audit): test/fight-status-told | P2 |  |
| R9-07 | Text against state: the crypt's stone door "is locked" after the company came through it with the key; "Since you were last here: the portcullis is wedged up" of the company's own doing; the wolves' "a few minutes, no more" for hours… | duplicate of NP-01 | P2 |  |
| R9-09 | Gold on hiring (Q 54b) and on the way back out (Q… | fixed (19 Nov, audit): test/aim-continuation | P2 |  |
| R9-10 | The widow's aim (Sir Hamo) never had gold or a route (P 113–154); Sir Hamo has no talk at all, only Attack,… | not reproduced (9 Dec, defects-1226): data/generation/works/roadstation.kyrt | P2 | fights |
| R9-12 | Paintings against the text: an intact sunny castle for a ruined bailey,… | duplicate of OA-13 | P2 |  |
| R9-14 | The toolbar has no hover hints (Q 30) | decided | — |  |
| R10-02 | Silver leads on the map (amendment 6 F, the atlas synthesis): the… | superseded (15 Nov) | P2 |  |
| R10-03 | The atlas's restraint has no test: silver, neutral and dim are told… | duplicate of AP-01 | P2 |  |
| R10-04 | Evidence lived in scratch (/var/tmp/kyrie/m20): the gold survey, the signal census, the… | mended | P3 |  |
| R10-05 | Acceptance defect B6 (11 November): one combined replay through the headless projection… | bankrupt (29 Nov) | P2 |  |
| R10-06 | The deployed build (Pages) was never played by an agent: every cold… (cold play) | duplicate (19 Nov) | P2 |  |
| R10-07 | Flee labelled "sure, now" failed at round 5 of a fight the… | fixed (M21) · 13 Nov: test/small/flight | P1 |  |
| R10-08 | Paintings against the text, again: a sunny portico for a broken keep… | duplicate of OA-13 | P1 |  |
| R10-09 | The way back, and some features (the spring, the tripwire), only under… | duplicate of PR-08 | P1 |  |
| R10-10 | The origin's thing is not an object: the dead man's map is… | closed (1 Dec, register-1201): test/map-origin-find | P2 | wayfinding |
| R10-11 | Text of what could not be seen: a new aim describing a… | duplicate of NP-01 | P2 |  |
| R10-13 | Stale offers: the adit's padlock offered from inside the adit; "Still to… | fixed (17 Nov): test/small/spiders-mother | P2 |  |
| R10-15 | Most townsfolk have one line; the main aim (a lost sister) cannot… | duplicate of R11-02 | P2 |  |
| R10-16 | "The followed aim switched by itself" (S 128) | fixed: test/gold-follow | — |  |
| R10-17 | a1, the debt: once the nearest old place (Ísencepan) is spent, the aim goes on to "the next old place", Marsh Howe (region__w10). It is on the company's map,… | fixed (E208): test/told-way | P1 |  |
| R10-18 | a1, the order's errand: at the head of the steps the gold… | fixed (19 Nov, audit): test/gold-thread | P2 |  |
| R11-01 | Talk topics renumber after each answer: a number pressed for what had… | closed (20 Nov): test/small/talk-digit-settle | P1 |  |
| R11-03 | A calling barely matters: a bard has no performing or persuading choices… | duplicate of RI-03 | P2 |  |
| R11-05 | Healing between fights is Wait → Tend → cast, again and again;… | duplicate of R10-12 | P2 |  |
| R11-07 | Text and timing: "By morning the factor's chair is bare" told at… | duplicate of NP-01 | P2 |  |
| R11-09 | Paintings and portraits against the text: the big top as a kitchen; two inns one hall; a lizardfolk companion… | duplicate of OA-13 | P1 |  |
| R11-10 | No bed at Mossminster's guest-hall, though Wait says to get one of… | not reproduced (19 Nov, burn-5): test/sitting-out-the-night | P3 |  |
| R11-11 | The domain screen's Continue overlaps the "Later:" spell line (T 08; R… | superseded (19 Nov) | P2 |  |
| RI-04 | A few contrasting earned instruments (of: the sign and the moon's phase,… | bankrupt (29 Nov) | P2 |  |
| SI-01 | Silent ambushes on the direct route: on level 0 of a deep… | closed (25 Nov): test/small/ambush-marked | P1 |  |
| SI-02 | The catacombs under the start town are named "the old dead under… | fixed on m22-sites | P2 |  |
| SI-07 | CB-22 worsened: the home-to-spend ratio is 2.78–4.98 (a1, b2, c3), against 1.07–2.47… | closed (25 Nov): test/small/deep-prize-price | P1 |  |
| SI-08 | A way into an ambush carries no mark: the sign ("the quiet… | closed (20 Nov, tribunal): test/small/ambush-marked | P1 |  |
| SI-09 | A one-way drop offers no look first: the company goes down a… | closed (20 Nov, c28eec041): test/small/drop-looked | P1 |  |
| SN-01 | Sensory narration, a census first (the owner, 17 November late; mission-22/sensory-narration-brief.md): each… | bankrupt (29 Nov) | P2 |  |
| SN-02 | The turn's budget chooses by sense: one sense a sentence, none twice… | bankrupt (29 Nov) | P2 |  |
| SN-03 | An observation's sense declared in Kyr, the classifier's guess overridden by it,… | bankrupt (29 Nov) | P2 |  |
| SN-04 | The senses beyond sight and one other offered when the company attends… | bankrupt (29 Nov) | P2 |  |
| SN-05 | Perception by subskill (sight, hearing, scent), each member perceiving their own (an… | bankrupt (29 Nov) | P2 |  |
| SP-01 | A fresh country starts in 10.1 s headless and 13–20 s in… | duplicate of OR-137 and SP-05 (20 Nov, tribunal) | P1 |  |
| SP-03 | Reuse compiled module and operator definitions across sessions; cache one player frame… | bankrupt (29 Nov) | P2 |  |
| SP-06 | Planner scaling under denser agency: per-actor budgets, adaptive horizons, benchmarks on high-agency… | bankrupt (29 Nov) | P2 |  |
| SP-07 | The glance's 8 ms budget (glance-kite) against wider per-facet perception | decided: test/glance-kite | P3 |  |
| SP-08 | Choices grounded afresh in every new world (22 ms in the frontier):… | Dropped · 6 Nov | P3 |  |
| SR-01 | The SRD spell migration by proof slices (rules/proof-slices.md, step 5's elemental family:… | bankrupt (29 Nov) | P2 |  |
| SR-02 | The SRD creature migration by proof slices (rules/proof-slices.md; srd-fidelity.md's creatures, most met… | bankrupt (29 Nov) | P2 |  |
| SR-03 | The SRD migration's change of unit (the owner's strategy, 18 November: doc/history/reviews/srd-spell-migration-strategy-2026-11-18.m (archived: docs-archive-2026-12-28)d (archived: docs-archive-2026-12-28)):… | bankrupt (29 Nov) | P2 |  |
| SR-04 | Allegiance as a ladder beyond the fight (the owner, 19 November, on… | bankrupt (29 Nov) | P2 |  |
| SR-05 | Remains as entities (the owner, 19 November: "there needs to be a… | bankrupt (29 Nov) | P2 |  |
| SS-01 | One world, many positions, a living conflict (the owner, 19 November, doc/design/directions-2026-11-19.md (archived: docs-prune-2026-12-28)… | bankrupt (29 Nov) | P3 |  |
| ST-01 | The golden route's four scenarios (held drove, sea-gate, cold pans, Tower) each… | fixed (19 Nov, burn-6) | P1 |  |
| ST-02 | The held drove as adjudication with a cost: Mardle's legitimate fear and… | fixed (19 Nov, burn-6): test/drove-reeve | P1 |  |
| ST-04 | The Iscoed sequence's causal handoff: how Bran was freed changes who trusts… | closed (20 Nov): test/pans-cut | P1 |  |
| ST-05 | Scenario forms declared and kept: a manifest's form (texture, incident, story, major… | bankrupt (29 Nov) | P2 |  |
| ST-06 | The critique's rebuild set (fever on the green, the cold pans, the… | bankrupt (29 Nov) | P2 |  |
| ST-07 | The critique's hierarchy edits: the Bound Howe given one governing question; the… | bankrupt (29 Nov) | P3 |  |
| ST-10 | The held drove's text against its state (the AT-09 analysis, 19 November):… (cold play) | closed (20 Nov, b83429a60): test/small/drove-text-state | P1 |  |
| ST-11 | Bran's road west leads past the march to no aim: an aim… | closed (25 Nov): test/iscoed-roads | P1 |  |
| T1 | `Affordances` as a parallel semantic engine: a strangler path by provenance | reference: lives in text-inference.md; forward design | — |  |
| T2 | `Why`, aspect and presentation separated | reference: lives in forward design A | — |  |
| T3 | Author semantic claims, not colours | reference: lives in forward design A | — |  |
| T4 | One sign-based perception contract | reference: lives in forward design A, notes | — |  |
| T5 | Durable opportunity identity | reference: lives in forward design D/E | — |  |
| T6 | A meaningful-outcome contract | reference: lives in forward design (prototype 1's effect gap) | — |  |
| T7 | Command lifecycle phases and assertions | reference: lives in risk review R1 | — |  |
| T8 | Projection cache on/off differential | reference: lives in risk review | — |  |
| T9 | Process-global catalogs | reference: lives in risk review R2; forward design C | — |  |
| T10 | Save compatibility policy and migration | reference: lives in risk review R5 | — |  |
| T11 | Replay identity apart from wording | reference: lives in risk review (replay lane) | — |  |
| T12 | Planner budgets | reference: lives in risk review R7 | — |  |
| T13 | Authoring legibility lint | reference: lives in risk review R8; AB-14 | — |  |
| T14 | Typed art query with provenance | reference: lives in CP-01 | — |  |
| T15 | A contract corpus as the constitutional suite | reference: lives in M19 verification loop; forward design | — |  |
| T24-01 | Two of ten suite shards run to the job limit (45, then… | found and mended: test/all-in-one-world | P1 |  |
| T24-02 | The test loop is ≈ 86 s before touched specs; its quick… | fixed: test/small | P1 |  |
| T24-03 | Go and Look are still pages in the panel beside their lens tiles; Look's list scrolls. The owner, after play: lenses "should leave the scene intact but more highly favor actions of those kinds to be promoted to the top four … otherwise exactly the same"; a place's badge should go there as a portrait opens talk;… | duplicate of CN-01 | P1 |  |
| T24-05 | The telling overflows the resting panel (badly on a phone: 666 px… | duplicate of OR-131 (20 Nov, tribunal) | P1 |  |
| T24-07 | The fight's actions scrolled at every size; a beast's portrait did not… | fixed (screens §"Fixed"): test/fight-geometry-browser | — |  |
| T24-08 | The standing modules' people written human in a dwarf or elf country; the reader a mage… | fixed · 13 Nov: test/overlays | — |  |
| T24-10 | The CI never keeps the parse store; every job parses every text | fixed: .github/workflows/ci.yml | P2 |  |
| T24-11 | `Campaign.install` of a province costs more the more are installed (quadratic over… | bankrupt (29 Nov) | P2 |  |
| T24-12 | The terminal's numpad shortcuts (7/9/1/3) shadowed the numbers 1 and 3 of… | fixed · 13 Nov: test/terminal-piped | — |  |
| T24-13 | The road in described the ditched cart twice, nearly word for word… | fixed · 13 Nov: test/terminal-road-in | — |  |
| T24-14 | Cold review A (headless, integrated build, a1 kin warrior, 94 commands): the terminal's foreground left out the question an aim waits on (only under `all`, eight times); its fight… | fixed · 13 Nov: test/terminal-piped | — |  |
| T24-15 | Review A: time said against time spent: the 8-minute road took about… | fixed for the terminal (where both were seen): test/small/stated-time | P2 |  |
| T24-16 | Review A: contradictions: Odo "has said nothing since the ditch" just after a story; the aim… | duplicate of NP-01 | P2 |  |
| T24-17 | Review A: grammar of groups ("a cave spiders… is here", "a dead things raised"); the lantern filled twice; a nest searched says nothing; the antidote handed over is not offered when a companion… | fixed (13 Nov): test/small/last-of-band | P2 |  |
| T24-18 | Review A: every notice job is a small dungeon of 2–4 rooms;… | closed (20 Nov, ad0b402da): test/small/larger-place | P1 |  |
| T24-19 | Cold review B (headless, pine, elf thief): a stated option ("Creep round … pinch out the black candle") could not be taken by its label; empty talk ("waits to be told why he should"; "one of him says" of a lone man); a hare said put in the hands not in the pack; the aim switched without a word and back; raw markdown (`*habit*`); `q` prints a stack trace; doubled way labels ("Take the road… | closed (20 Nov, tribunal): test/terminal-piped | P1 |  |
| T24-20 | Names in the first half hour are old-tongue and foreign (Merscfaenn, Neblalac,… | closed (20 Nov, tribunal): test/old-names | P1 |  |
| T24-25 | Three of cold review B's fixes unpinned: the hare said to go… | bankrupt (29 Nov) | P2 |  |
| TB-01 | One projection, 1:1 semantic parity: the terminal and the page agree, from… | duplicate (20 Nov) | P1 |  |
| TB-02 | Four promoted, everywhere: on every ordinary surface (creation, dialogue, the scene, the… | fixed (17 Nov): test/action-census-browser | P1 |  |
| TB-05 | A stdio runner for agents: a human ANSI view and a structured… | fixed | P1 |  |
| TB-07 | A small type-constrained System 1 model, for category probabilities in promotion and… | bankrupt (29 Nov) | P2 |  |
| TB-08 | Information design through the terminal: arrival, an act's outcome and deliberate inspection… | duplicate (20 Nov) | P1 |  |
| TB-09 | Workflows are the engine's: the sequence of questions, legal selections, what a… | closed (29 Nov): test/features/interface/terminal-draws-the-question.pin | P1 | terminal |
| TB-13 | The runner ended on a follow in a fight: `{"follow": …}` while… (cold play) | fixed (19 Nov, burn-6): test/small/runner | P2 |  |
| TC-01 | CI shards unbalanced (shard 4 at 45 minutes against 24); timings refreshed… | fixed for the balance (f33df419): scripts/timings-from-junit.ts | P2 |  |
| TC-02 | Full CI about 40 minutes; every push to every branch runs it | Closed (16 Nov) | P2 |  |
| TC-03 | Test architecture: content-addressed fixtures, changed-test selection by recorded dependencies, checkpoints for long… | bankrupt (29 Nov) | P2 |  |
| TC-04 | The safe-zone walk at five sizes in CI; atlas states tested as… | bankrupt (29 Nov) | P2 |  |
| TC-05 | The census proves structure, not play: no seven-stage report, no per-world invariants;… | bankrupt (29 Nov) | P2 |  |
| TC-06 | Consolidation: overlapping tests, obsolete UI paths and heuristics, the verification loop measured | superseded (16 Nov): .github/workflows/ci.yml | P2 |  |
| TC-07 | Walkers as a recurring diagnostic (places, sites, interactions, encounters, stalls, repeats, false… | bankrupt (29 Nov) | P2 |  |
| TC-08 | Spec harness affordances: group positions, forced dice, `Journey.reached`, party size in a… | bankrupt (29 Nov) | P3 |  |
| TC-09 | Adversarial-order quest tests across adventures; acceptance tests for urgency, journey density and… | bankrupt (29 Nov) | P3 |  |
| TC-10 | Tests teleport rather than journey | bankrupt (29 Nov) | P3 |  |
| TC-11 | Long-horizon verification with trace minimisation; boredom and pull measured | bankrupt (29 Nov) | P3 |  |
| TC-12 | CI on 7f392f0b (and 13441a49) failed only the handbook browser spec, which… | fixed | P3 |  |
| TC-13 | Timing budgets on CI's runners (20 November: three reds in a week… | bankrupt (29 Nov) | P2 |  |
| TC-14 | Creation's page specs each carried their own walk to a step (naming-browser's… | bankrupt (29 Nov) | P2 |  |
| TM-01 | A deterministic walker over seeds, backgrounds and play styles that measures the… | duplicate of TB-04 | P1 |  |
| TM-02 | Every command reprints the place, the day, the hour and the familiar… | fixed | P1 |  |
| TM-03 | ANSI colour semantically the browser's: one opportunity projection, the canonical palette (true… | fixed: test/small/terminal-colour | P1 |  |
| TM-04 | The walker exercises every surface the fixture supports: lenses, expanded acts, looking,… | bankrupt (29 Nov) | P2 |  |
| TM-05 | Cheap and meaningful: budget, parity and projection checks on tiny Kyr worlds… | bankrupt (29 Nov) | P2 |  |
| TM-06 | `bin/kyrie adventure` runs the whole character creation (people, calling, sex, name, origin)… | duplicate of TB-09 | P2 |  |
| TM-07 | The terminal and the page draw from one shared game definition, especially… | fixed (37b0a6d9): test/small/terminal-colour | P1 |  |
| TO-01 | The title in the game's own interaction language: its choices as the… | fixed (17 Nov): test/title-geometry-browser | P1 |  |
| TO-02 | A quiet, legible foreground over a deeper, subtly moving background that answers… | superseded | P1 |  |
| TO-04 | One richer responsive interaction prototyped (the celestial observatory for a birth sign… | fixed (19 Nov, verified): test/creation-conformance | P2 |  |
| TP-01 | The terminal is miserable to operate as a person: whole observations and… | done | P1 |  |
| TP-02 | The indicator grammar breaks with many actions, or several indicators on one:… | fixed | P1 |  |
| TP-03 | Companionship as an icon rather than a colour: assessed with both clients… | fixed | P2 |  |
| TP-04 | Instruments do not say what they report: the engine gives each a… | done | P1 |  |
| TP-05 | A tiny fixture of the awkward cases (many actions, overlapping opportunities, long… | done | P1 |  |
| TP-06 | Journeys and camp acts have no rank: the a1 camp offers 36… | fixed | P1 |  |
| TP-07 | The owner, playing the human mode: almost no colour; the focused item's… | fixed | P1 |  |
| TP-08 | The terminal's second play: "Where to?" from the Lucky Phoenix's taproom did… | not reproduced (19 Nov) | P2 |  |
| TP-09 | The owner: the little icons beside each act are unpleasant; text only.… | fixed | P1 |  |
| TR-01 | Travel as an authoritative sequence of perceptible steps (E): each leg a… | closed (20 Nov, tribunal): test/travel-continuity | P1 |  |
| TR-02 | Meaningless interruptions (G): routine events stopped auto-progressing journeys | closed (20 Nov, tribunal): test/travel-continuity | P1 |  |
| TR-03 | Travel cost (F): a six-to-eight-hex journey differs from one hex only in… | bankrupt (29 Nov) | P2 |  |
| TR-20 | Cross-hex travel only as travel (the owner, 19 November, night: "I got… | closed (20 Nov): test/hex-only-by-travel | P1 |  |
| TS-01 | Philosophical schools that argue in good faith, teach by dialectic (for a… | bankrupt (29 Nov) | P2 |  |
| TS-02 | Persuading a crowd as a contested roll against the crowd; a disputation… | bankrupt (29 Nov) | P2 |  |
| TS-03 | A party's end continues as a relative (the brother) in the same… | bankrupt (29 Nov) | P2 |  |
| UI-01 | Controls move under the pointer (Attack under Press on, the Go list,… | fixed (19 Nov, audit): test/fight-geometry-browser | P2 |  |
| UI-04 | Small items: Escape does not close talk; "Nowhere to sleep here" in… | closed (1 Dec, register-1201): test/sitting-out-the-night | P3 | rows |
| UI-05 | Buttons: icon and text overlap, jagged wraps; a screen of plain buttons… | superseded (19 Nov, audit): test/action-census-browser | P2 |  |
| UI-06 | A place's telling scrolls inside its column (the opening's causeway at 1180×820;… | duplicate of T24-05 (19 Nov, audit) | P3 |  |
| UI-07 | Results below the fold of the fixed column; number keys dead on… | fixed (19 Nov, audit): test/scrolled | P2 |  |
| UI-08 | The resting scene: an independent look at whether it reads as a… | duplicate (19 Nov) | P2 |  |
| UI-09 | The interface explains itself (generic instructions under controls) | duplicate of OR-31 (19 Nov, audit) | P3 |  |
| UI-10 | One design language across scene, travel, fight, talk, notes and pack; a… | bankrupt (29 Nov) | P2 |  |
| UI-12 | A refused purchase still does not say why; commerce and inventory (stock… | fixed (19 Nov, audit): test/shops | P2 |  |
| UI-13 | A treasure's appraisal ("Show … to …") is not among the sales | fixed (19 Nov): test/trade-sales-first | P3 |  |
| UI-17 | A Company page in the Book, and the same in the terminal | bankrupt (29 Nov) | P2 |  |
| UI-18 | The `?scene=full` experiment was never made default by row; scene-first landed later… | superseded by CN-01 (scene-first) | P3 |  |
| UI-19 | Text over the paintings measured for contrast (an outside design review, 20… | closed (25 Nov): test/small/contrast-measure | P2 |  |
| UI-20 | The Encyclopedia's light page after dark scenes, and the handbooks' dense tables… | bankrupt (29 Nov) | P3 |  |
| UI-21 | Creation's pages build nothing visible as they go (the design review, 20… | bankrupt (29 Nov) | P3 |  |
| UI-22 | Choices and prose in one typographic voice; the pack's and the fight's… | bankrupt (29 Nov) | P3 |  |
| US-01 | The "Gone under" origin's sister is silent at Seolforfyrd, with no one… | Fixed (11 Nov night): test/sister-asked | P1 |  |
| US-03 | The dead man's map ends in an empty box, with no word… | Fixed for this origin (11 Nov night, E142): test/map-origin-find | P2 |  |
| US-05 | No successor threads after a resolution ("Nothing more is asked of you");… | duplicate of T24-18 | P2 |  |
| US-06 | Gosse and Hepzibah lead nowhere after their first line | fixed (19 Nov): test/gosses-company-leads | P3 |  |
| US-07 | PD-08: heard, lead, undertaking, route knowledge and immediate action are not separate… | closed (20 Nov, tribunal): test/stories-apart | P1 |  |
| US-08 | No knowledge-boundary test: an aim's target can appear in the journal or… | fixed (17 Nov, round 8): test/small/knowledge-boundary | P2 |  |
| US-10 | Depth and reward: missions deeper than one fight; the loop distended; an… | closed (20 Nov, tribunal): test/sea-gate-claim | P1 |  |
| US-11 | After a fight, the aftermath: what was recovered | bankrupt (29 Nov) | P3 |  |
| US-12 | Offstage agency: independent undertakings leave traces; a rival expedition visible; situations with… | bankrupt (29 Nov) | P2 |  |
| US-14 | From adventure to career: backgrounds unfold in play, early companions, formations (Synod),… | bankrupt (29 Nov) | P2 |  |
| US-16 | Old-school kit made useful as a measured case (a pole, a rope,… | bankrupt (29 Nov) | P2 |  |
| WB-01 | The Account provincialized (the creative invigoration report, 18 November: "The Account should… (cold play) | bankrupt (29 Nov) | P2 |  |
| WB-03 | Dun Rìerdan given an ambition: what the great city is trying to… | bankrupt (29 Nov) | P3 |  |
| WB-05 | One living person promoted to a historical force: a contemporary artist, general,… | bankrupt (29 Nov) | P3 |  |
| WB-07 | Whether the Account bible is withdrawn as a corpus-wide authoring mandate and… | bankrupt (29 Nov) | P2 |  |
| WD-05 | Every origin that begins on the way into a town begins with… | closed (20 Nov, tribunal): test/iscoed-opening | P1 |  |
| WD-08 | The first hour has three dramatic shapes: go to the nearest lesser… | duplicate of OR-84 (20 Nov, tribunal) | P1 |  |
| WD-11 | A drawn country's life is matched to one kind of past: CreationFlow.circumstance… | fixed (17 Nov): test/creation-flow | P2 |  |
| WD-12 | The first town is the provinces' crossroads: from Porthalen's landing 45 ways… | closed (25 Nov): test/small/first-town-provinces | P1 |  |
| WD-14 | A module cannot begin the company in a place of its own:… | bankrupt (29 Nov) | P3 |  |
| WM-01 | The world forgets: the Gaffer "comes off his fleeces" after death; the… | closed (20 Nov): test/golden-told | P1 |  |
| WM-03 | "Look at the cart / take the horse's head" still offered after… | Fixed (11 Nov night): test/owed | P3 |  |
| WM-04 | Scenario word that never goes stale (the den's directions after it is… | fixed (17 Nov, round 6): test/den-aim | P3 |  |
| WM-08 | History the player can investigate, misunderstand and alter | bankrupt (29 Nov) | P3 |  |
| WM-09 | The deserters' sergeant says the same stop line at every passing, day… | closed (20 Nov, 56c869bf0): test/small/toll-stops-once | P1 |  |
