# A sweep of the registers for low-hanging rows (28 December)

**The owner, 28 December:** "at some point we could also declare register bankruptcy and compact things back down, but
probably good to do that very deliberately; that said it could be good to go through feature map and buglist to see if
anything is low-hanging".

This is a **report, not an edit**. No register file is changed here. Each row below is a candidate for the owner and the
lead to rule on, with its evidence and a proposed disposition. Read on main at d2523e4fb, with main's last whole night
(Nightly 50756729877 at 6feae5c96, the run OR-8672 cites) as the CI evidence.

## What was read

| Register | Count read |
|---|---|
| Feature files, met scenarios | 1,632 |
| Feature files, wanted scenarios | 1,403 (1,360 with an id; 43 seeded from pins' `it.todo`) |
| of the wanted, status open | 1,317 (the rest deferred 28, closed 7, duplicate 6, no status 44) |
| Buglist rows | 1,018, of which 459 live (open, or "not reproduced" left open) |
| Capabilities without a representative | 161 of 322 (feature-census.json) |

Method:
- Every wanted scenario and buglist row parsed into one table.
- Each live row's status text searched for a stated closing condition ("closes once", "to close on", "not reproduced",
  a spec named green).
- Each condition read against main's code and Nightly 50756729877's log.
- Every row naming a `*-browser` spec matched against that night's results for the spec.
- For category 3, the 161 capabilities' titles searched against every `describe`/`it` name in test/ and packages/.
- The cheap candidates re-run here: 11 specs, 48 tests, all pass.
- Heavier candidates read from the night's log.

## Totals

| Category | Candidates | High confidence |
|---|---|---|
| 1. Already done, not closed | 25 | 19 |
| 2. Trivially closable (an hour or less) | 10 entries, 18 rows | 6 entries |
| 3. Representatives within reach | 29 capabilities | 14 |
| 4. Obsolete: superseded, folded, premise gone | 81 rows (4c's 9 counted in 2) | 29 |
| 5. Bankruptcy (rule C below; not applied) | 239 wanted scenarios (227 keeping each capability's last) | by rule |

If everything in categories 1 to 4 were taken, the buglist would lose about 50 live rows and the wanted list about 75.
The census would fall from 161 to about 132. The deliberate bankruptcy would take another 227 to 239 wanted rows.

## 1. Already done, not closed

Each acceptance is met on main today. "Close as met" means: the row's status written closed on the named proof. For a
wanted scenario, its `Spec:`/`In:`/`Test:` lines added (registers.md: "nothing else closes it").

| Row | What | Evidence | Disposition | Confidence |
|---|---|---|---|---|
| GR-24 | The page cold play's driver cannot work every control | Its own condition, "closes once the nightly's lane reads it green": test/page-walk-browser 2/2 pass on Nightly 50756729877 (follows an aim, searches, walks the town; leaves Porthalen by the map) | close as met | high |
| OR-9647 | MonoBrowser.entered waits on a mode the Spectrum never draws | The mend (MonoBrowser.drawn) is on main, test/support/mono-browser.ts:44-58; test/way-out-browser 4/4 pass on the night, Spectrum at 1366 and 390 among them | close as met | high |
| OR-9581 | The gold leads the Rì's commission round between the green and the march | Its condition is the world gate reading combats a game day. The mend (1b1630732, `marched(party)` in data/career/career.kyrt) is in the night's sha 6feae5c96; quantity reads 1.5 a game day, in its band | close as met | high |
| OR-7127 | The experience gate's prose ratchets red since 29 November | Its condition, "close on the next nightly's quality table": most clauses on one screen 16 (ratchet 17), aims narrated that the menu offers 0 (ratchet 0), both "yes" | close as met | high |
| OR-8105 | The first minutes' browser specs red since the oubliette opening | Its condition, "closes when all eleven are green on the nightly": mono-hour, opening-read, press-place, reader, press-guard, reticle, rest, long-man and riddle-door all pass on the night, none failing | close as met | high |
| OR-8100 | The fight fixtures no longer reach their fight | Acceptance "the five specs green on the nightly": fight-geometry 2/2, fight-rows-hold 2/2, fight-fit 6/6, fight-rows-clear 5/5 pass | close as met | high |
| OR-8101 | The talk walkers wait for a topic the talk no longer opens on | Acceptance "the three specs green": frame-browser 3/3, low-water-browser 2/2, portrait-browser 2/2 pass | close as met | high |
| OR-8102 | Talk from the resting scene leaves the page in explore | Acceptance "the four tests green": test/talk-reached-browser 6/6 pass (lens, row, keys; 1280 and 390) | close as met | high |
| OR-2842 | Two browser specs of grave acts red, unwatched | Both named tests pass on the night: "says what it costs on the first choosing…" (grave-browser) and "leads a company a trap has put to sleep…" (door-browser) | close as met | high |
| OR-2910 | test/opening-browser's "begins a life with who you are…" red | That exact test passes on the night, with the other eight of the spec | close as met | high |
| OR-9645 | The encyclopedia's spells table opens its chapter, not the spell | test/encyclopedia-browser 9/9 pass on the night | close as met | high |
| OR-9646 | The encyclopedia's table cells at 820 are 15 px | test/scale-browser 7/7 pass on the night | close as met | high |
| OR-2394 | The company's faces in a fight are square (the parchment fight) | test/portrait-geometry-browser passes at 1280 and 390 ("square and round wherever a face is drawn"); no `.theme-parchment` selector is left in web/ CSS (the fight on dark glass since 2 December) | close as met | high |
| R9-10 | The widow's aim (Sir Hamo) never had gold or a route | Its status is "not reproduced", which is no legal status. Its content is gone: no `widow`-and-knight template in data/generation, and the only Hamo in data is Canon Hamo Laverock (winter-in-carth) | close (not reproduced, premise gone) | high |
| OR-7114 (wanted) | A swarm of beasts' fight on a1: the dice or a defect | Its condition, "close once CI's quantity reads the band held": the night's world gate reads swarm rounds 3 (3 / 3 / 3), band "yes" | close as met on test/small/quantity-days ("reads a swarm's rounds as each fight's median…") | high |
| OR-8379 (wanted) | The fight's rows held still, on a fight that grinds again | Acceptance "the spec green in the nightly at 1280 and 390": fight-rows-hold-browser passes both | close as met on test/fight-rows-hold-browser | high |
| OR-7510 (wanted) | The item art keyed off its parchment, served with alpha | Status already "closed (4 Dec)" on test/item-keyed-images; the scenario still lacks its Spec lines | add Spec/In/Test (images lane) | high |
| OR-7774 (wanted) | A life built in creation set out near a second | Status already "closed (9 Dec)" on test/country-snapshot, "a life begun into a country kept" | add Spec/In/Test | high |
| OR-8646 (wanted) | The mystic's and the monk's decisions reconciled | Status already "closed (15 Dec)": the owner, "the original mapping is fine" | close; a decision, so no spec: move to the record | high |
| OR-6903 (wanted) | A second trip below that is not the first again | Status already "closed (2 Dec)": the measure's reading was unsound, not the world | move to the record | medium |
| OR-1564 | test/fight-geometry-browser holds nothing on main | Acceptance: "the spec green at 1280x800" by a ruling on OR-115's bound. It passes at 1280x800 and 820x1180 on the night, so the bound and the stage agree | close as met; the ruling is implicit, so say so | medium |
| OR-8104 | One gesture is two receipts in a talk | input-answered-browser passes whole at 1280 and 390 ("an act, a talk and its reply at once…, once") | close as met, after checking that the receipts assertion lives in the passing case (the test was renamed) | medium |
| OR-5351 | At 390 with touch, input-answered fails on settle-1201's head | Seen on a branch only; main passes at 390x844 touch on the night | close as not reproduced | medium |
| OR-2968 | The cold-play page runner never began a life on the painted page | Mended on cold-1129. test/page-walk-browser drives the page runner from a new life on the built page, green on the night | close as met, if page-walk counts as "the start held by a browser-lane spec" | medium |
| OR-2714 (wanted) | The page's Play to its first act on a world made ahead, in Chromium | "the spec is written and waits on its first nightly": play-ahead-browser passes, cold, at 1280 and 390. Its readings are carried in OR-7110 ("ahead 2300 ms") | close as met on test/play-ahead-browser | medium |

## 2. Trivially closable: about an hour or less

| Row(s) | What | The hour's work | Disposition | Confidence |
|---|---|---|---|---|
| OR-8179 (wanted) | The lesser arcana | Close on test/small/lesser-arcana "raise their quality by two worn and by one carried" (the acceptance's fragment). File the remainder as a new row: Spring, Summer and Faith wait for the quests that give them. 15 min | close with a split | high |
| OR-8629 (wanted, P1) | Every lens out from the start, folded to a quiet diamond | Built 19 December (lenses-1219), its specs rewritten. Left: its own closing condition, the contact sheets at 1280 and 390 looked at, and the census. File keen_eyed's own effect as a row of its own. About an hour | close with a split | medium |
| SP-04 | One three-country run stalled past five minutes, once | Its own rule: three timed scripts/scale-bench.ts runs on CI, "if none stalls, close as not reproduced". No recurrence since 11 November. One dispatch | close as not reproduced | high |
| OR-2960 | After a fight's Go on, the Spectrum draws the scene without the engine's place question | Half met: spectrum-hour-browser passes at six sizes ("none blank or left to the painted page"). Left: a fragment spec over the frame after a fragment fight, asserting `frame.question.place`. About an hour | close with the fragment | medium |
| atlas.feature: "where ${kind} lies on the green", "for ${who}, its first ${turns} turns" | Wanted scenarios seeded from template-literal test names | The tests are live and green: test/small/promises-kept (four kinds) and test/golden-promises (two walks). Write the expanded names as met scenarios. 15 min. Two of them may represent the atlas capability twice over | add Spec lines | high |
| jobs.feature: "turns the ${origin} life's find…", "meets the first return…, with ${choice…}"; fights.feature: "says a fight a first-level ${as…} cannot win…" | The same seeding fault | Each has expanded met scenarios already (jobs.feature:47, :153, :158; fights.feature:726-741). The template rows are duplicates: delete them. 10 min | delete as duplicate | high |
| OR-8120, OR-8736, OR-8333, OR-8562, OR-7789, OR-8149 (wanted) | Status "duplicate" but still in their feature files, counted pending | Delete each scenario, or move it to the record with its "duplicate of" line. 15 min | close as duplicate | high |
| OR-6128 (wanted, deferred) | The march-stone as the world's end | Its own status: "ruled out by the owner's infinite hexcrawl of 1 December … kept as the record of the choice". Move it to the record. 5 min | move to the record | high |
| frontier "never draws a retreat as worth a look" (journeys.feature) | Toward names an `it.failing`, now a plain `it` in test/small/frontier that passes | Its comment says it holds because the walk no longer meets OR-6308, not because OR-6308 is mended. Add the Spec line only if the lead accepts a walk-shaped proof | add Spec, or leave | low |
| OR-2964 | "Put in — Chain mail": a thing put in a container is joined apart and capitalised | The join is in place for names with an article (test/small/put-on-shelf, at-hand-folds: "Put in a battleaxe"). Left: one fragment case for a name with no article. 30 min | close with the case | medium |

## 3. Representatives within reach

Each capability below has no representative. An existing, passing spec already proves one of its behaviours, so only a
met scenario line in its feature file is missing. "Night" means the spec is over the push lane's ten seconds and was
read green on Nightly 50756729877. "Here" means it was re-run here and passed.

| Capability | Spec · In · Test | Proven | Confidence |
|---|---|---|---|
| occasions | test/occasions.test.ts · an occasion · takes up its matters in order, each until it is decided or its time is up, and is over after the last | here | high |
| senses | test/small/senses-told.test.ts · a line told by its sense · tells the reek and not the mud in the dark, and both by a light | here | high |
| signs-of-life | test/small/foreboding.test.ts · a band that falls on whoever comes in, foreboded · is heard from the stair, its spoor seen on a look, and the way in says it may come at you | here | high |
| knowledge-opens | test/features/choice/asked-in-turn.pin.test.ts · Choice › Asked in turn · teaches for coin a skill that then notices what it is for | here | high |
| new-eyes | test/features/world/the-herb-wife-asks.pin.test.ts · World › The herb-wife asks, and the shrine tests · asks in turn, teaches for coin what then shows in the woods, and tests before telling | night | high |
| map-certainty | test/land-knowing.test.ts · what the map knows of a place · shows a place heard of as a mark, a site past the known land as a question, and keeps what is learned | night | high |
| needs-without-chores | test/journey-provision.test.ts · a journey, before it is set out on · says the rations it eats, and hunger where there are too few | here | high |
| social-places | test/features/pleasure/evening-at-the-inn.pin.test.ts · an evening at the Stone Horn · has someone invite the company to sit before it asks anything | night | high |
| arts-practised | the same · passes half an hour pleasantly in listening, the song itself in the telling | night | high |
| pleasures-not-errands | test/features/pleasure/pleasures-in-town.pin.test.ts · three pleasant things on Edderwick's green · are each played through, and remembered on coming back | night | high |
| thing-identity | test/small/gamma-expressive-capability.test.ts · Gamma expressive capability probes · changes one item state while its catalog identity remains unchanged | here | high |
| terrain | test/region-land.test.ts · a generated region lies on real land · drains its rivers downhill, settles its town by water, and joins every settlement by road | night | high |
| coherent-places | test/region-land.test.ts · a generated region with situated scenarios · carries what Deem drew into play: a keep in marsh country stands drowned, and its well is shut | night | high |
| enchantment | test/item-gaps.test.ts · what the item audit found the runtime left undone · counts what a thing worn adds to a quality out of a fight: what is carried, and a check | here | high |
| polymorph | test/small/gamma-expressive-capability.test.ts · Gamma expressive capability probes · authors a changed form and its acts without changing the live creature body | here | medium |
| materials | the same · mixes two distinct materials into an item with a catalog effect | here | medium |
| cooperation | the same · executes a named two-role collective act as one action | here | medium |
| crafting | test/small/brewed-of-two.test.ts · a thing made of two · is offered of two, each once | here | medium |
| magic-sources | test/item-gaps.test.ts · what the item audit found the runtime left undone · keeps a wand used out of a fight, with one charge fewer, until its last | here | medium |
| seasons | test/region-land.test.ts · a generated region keeps a calendar and weather · turns its weather at first light for as long as the campaign goes on, and raises its river after rain | night | medium |
| cosmology | test/fighting-objects.test.ts · a fighting object · takes its turn, and a plane's law holds everyone fighting there | here | medium |
| learning | test/small/surfaces-earned.test.ts · surfaces earned · earns the encyclopedia in a library, and keeps it on leaving | here | medium |
| trade-routes | test/generated-economy.test.ts · generated campaigns · makes the inns at either end of a tolled road dearer, stops the company there, and remembers one that runs it | night | medium |
| many-entries | test/hidden-way.test.ts · a hidden way in · is told of where it starts, and found by the search the page leads with | night | medium |
| discovered-things | test/way-in.test.ts · a hidden way in · is found by searching where it starts, without hearing of the trouble | night | medium |
| prior-history | test/region-land.test.ts · a generated region is peopled · by a mix of peoples that fits its country, with another people's settlement and how they came there | night | medium |
| participants-act | test/hold-one-season.test.ts · Hold One Season · J3, the world does not wait: the crew goes down, argues, frees him; Ness takes the jars; no debt is forgiven | night; an adventure's spec, which the decomposition may move | medium |
| contracts | test/generated-economy.test.ts · generated campaigns · buys the deserters' bread on credit at the inn; bought empty, the inn is robbed in the night | night | low |
| wounded-beasts | test/rout.test.ts · (no describe) · an opponent that flees is reported as fleeing, is routed, and no longer holds its passage | here; not a beast, nor out of sight | low |

The fourteen high rows alone would bring the census from 161 to 147. All 29 would bring it to 132. Each line is
appended as a met scenario, the census is written (`bun scripts/features.ts census --write`), and its ratchet falls.
Not found: a passing proof for the other 132. Most are the civilizational atlas's capabilities (III Simulation's
justice, polities, production and the like), which were filed as directions with no code behind them.

## 4. Obsolete: superseded, duplicate, or premise gone

### 4a. A literal adventure's own polish, superseded by the decomposition (28 December)

The direction ([decomposition-strategy.md](decomposition-strategy.md)) says "in the end there should be almost no
literal adventures left". These rows polish one adventure's own text, route or endings as it stands.

| Rows | What | Disposition | Confidence |
|---|---|---|---|
| OR-670, OR-672, OR-780, OR-1110, OR-1114, OR-1640, OR-4140, OR-4143, OR-4146, OR-4150, OR-5510, OR-5700, OR-5703, OR-5706, OR-5709, OR-5900, OR-5904, OR-5907, OR-6021, OR-6022, OR-7220, OR-7221, OR-7222, AU-60, OR-401, OR-422 (26 wanted, P3) | "<adventure>'s thin parts (doc/adventures/<id>/friction.md)". Each was "mended at integration", its remainder a beat, an epilogue or a clock inside that one story | supersede by the decomposition: the friction files stay as source material for the tables and frame stories | high |
| OR-7228, OR-7229, OR-7230, OR-7231, OR-7232, OR-7234, OR-7235, OR-7236, OR-7237, OR-7238, OR-7239, OR-7240, OR-7242, OR-7243, OR-7244, OR-7245, OR-7246, OR-7247, OR-7248, OR-7249, OR-7250, OR-7252, OR-7254, OR-7256, OR-7258, OR-7259, OR-8689 (27 buglist rows, P3) | "<province> is entered by a life led from the first town, and a curious company played from its way in reaches none of its endings" (the census of 2 December) | supersede by the decomposition. One umbrella row keeps the property ("a situation begun can be finished by play") for the tables and frame stories to meet | medium: the owner also ruled every adventure stays installed (21 December) until decomposed |
| OR-1218 | The Cleave's own thin parts (a price, endings told by the clock) | supersede, with the first group | high |

### 4b. The authors' Kyr proposals: fold into one

| Rows | What | Disposition | Confidence |
|---|---|---|---|
| OR-405, OR-421, OR-671, OR-673, OR-781, OR-1111, OR-1115, OR-1641, OR-4141, OR-4144, OR-4148, OR-4151, OR-5511, OR-5702, OR-5705, OR-5708, OR-5711, OR-5902, OR-5906, OR-5909, OR-6023, OR-7223 (22 wanted, P3 directions) | "<adventure>'s Kyr (and Deem) proposals", one per integrated adventure | Not obsolete: they are the authoring evidence gamma's decomposition reads. Fold them into one row that names the friction files, with the asks that recur (a vessel that travels, a measure's stages told, counted scenes) as its own scenarios, and close the 22 as duplicates of it | medium |

### 4c. Duplicates and seeding faults

The six "duplicate" statuses and the three template-literal seeds already appear in category 2. They are 9 rows.

### 4d. Overtaken by a later ruling, or premise gone

| Row | What | Evidence | Disposition | Confidence |
|---|---|---|---|---|
| OR-8626 (wanted, deferred) | No rail in act I: no rail until level 4 or 5 | Overtaken twice. The owner's playtest of 27 November: "nothing earned by level". Then 15 December: every lens out from the start (OR-8629, built), the rail's right half Yourself and the map | supersede | high |
| OR-679 (wanted) | Several hexes crossed without the map, "awaiting the owner" since 25 November | The owner answered the same day by ruling: ways to another hex appear only on the map (AGENTS.md). The defect is OR-652's. Since 15 December the map is hidden under compactification | supersede (by the ruling; OR-652 holds the defect) | high |
| OR-811, NM-07 | A far march-stone nobody tells of; the map does not say where the drawn atlas ends | The owner's infinite hexcrawl (1 December, "no hard barriers but ocean and mountains") retired the march-stone as the world's edge (OR-6128 says so). The world map is hidden under compactification | supersede, or defer with the map | medium |
| OR-510 (wanted) | The map as the character's own parchment | "take with a grain of salt" (24 November). Since then: Westernesse is dark glass throughout, parchment only in the books (6 and 13 December), and the map is hidden | supersede | medium |

## 5. A deliberate second bankruptcy (not applied)

### The rules counted

The base follows the 29 November rule ([registers.md](../../registers.md), "Bankruptcy on the story list"), changed for
rows that already live in feature files. A **wanted scenario** is a candidate when all of these hold:

1. its status is open (deferred, duplicate and closed rows are counted elsewhere);
2. it is P2 or P3, or has no priority;
3. its status's first date is before 10 December (four undated rows count as old);
4. it is not in the slice's members, the active queue or its urgent line;
5. no row is blocked by it (register-kinds.json's blockedBy, and the buglist's `blocked by` column);
6. no bet of hypotheses.json names it;
7. it cites no owner direction or ask: none of "the owner", "owner's", "asks/", "direction-20", "doc/design/direction" in
   its words.

Counted on main at d2523e4fb:

| Rule | Rows it closes | Of them |
|---|---|---|
| **A, broad** (1–7) | **408** | P3 241, P2 167; requirements 262, directions 146; I 87, II 86, III 23, IV 70, V 77, VI 65 |
| **B**: A, but P2 only where a direction | 271 | |
| **C, recommended**: B, less any row naming a trust contract or determinism (seed, determin-, lies, softlock, lost, doubled, conserved, every client, witness, continuous) | **239** | P3 215, P2 24; requirements 113, directions 126 |
| C, keeping each capability's last wanted scenario | **227** | twelve capabilities would otherwise be left neither built nor asked |

What the rules excluded, of the 1,360 wanted rows with an id: 345 dated on or after 10 December, 334 citing the owner,
224 at P0/P1, 45 not open, 4 blocking another row. 33 of rule C's rows are the literal-adventure rows of 4a and 4b.

### A sample of 20 from rule C (seeded draw)

| Row | Pri, kind | Capability | Title | Filed |
|---|---|---|---|---|
| OR-7760 | P3 requirement | companions | A companion sworn to is won in one resolution | 7 Dec |
| OR-7450 | P2 direction | forms | A script's phrases read words by pattern, not by the type of what fills them | 4 Dec |
| OR-4442 | P2 direction | jobs | An aim's waits read whole where they are written over every job | 29 Nov |
| OR-2900 | P3 requirement | creation | The Spectrum's making reads a calling's page as the painted page's book does | 29 Nov |
| OR-1247 | P3 requirement | rows | The Pack beside the company's one page | 26 Nov |
| OR-5840 | P3 requirement | forms | Sets are written as a page, not fenced Kyr | 1 Dec |
| OR-7403 | P3 requirement | spellcasting | Maze banishes a foe, never an inanimate one, and the last foe mazed is a fight won | 3 Dec |
| OR-4140 | P3 requirement | adventures | The Blue Hour at Woadsel's thin parts | 29 Nov |
| OR-2254 | P3 direction | title | The stab's prism turned by the start-up's own stages | 28 Nov |
| OR-3982 | P3 direction | lies | A direct question answered four ways | 29 Nov |
| AU-11 | P3 direction | generation | Missing authoring tools | 19 Nov |
| OR-4019 | P3 direction | lore | Whether the Account bible is withdrawn as a corpus-wide authoring mandate | 29 Nov |
| OR-670 | P3 requirement | adventures | Windfall's thin parts | 25 Nov |
| OR-780 | P3 requirement | adventures | The Calf in the Tail-Race's thin parts | 25 Nov |
| OR-3167 | P3 direction | lodging | Downtime with small choices and risks of its own: gear tended, stock taken, weather waited | 29 Nov |
| OR-2590 | P3 requirement | dungeons | The other 27 of the Ash's counts are not the kit's template | 29 Nov |
| OR-365 | P3 direction | news | News and rumour | 24 Nov |
| OR-7434 | P2 direction | generation | Name tables that carry meanings the engine can read | 4 Dec |
| OR-383 | P3 requirement | rows | A fight's hand off the frame's menu column on a narrow or upright screen | 24 Nov |
| TR-22 | P2 direction | wayfinding | A thing told in passing on a journey leaves no mark | 20 Nov |

### Recommendation

Run **rule C, keeping each capability's last wanted scenario: 227 rows**. Run it once, in one batch, by a script like
`features.ts migrate`:
- the cutoff fixed at 10 December, so a re-run reads every row the same way;
- each status rewritten as `bankrupt (<date>): <reason>. Was: <status>`;
- the rows moved to the archive under a heading of their own, as on 29 November.

Why C over A:
- **P2 requirements stay.** A P2 requirement is a claim someone thought worth building. Rule A's 167 P2 rows are 137
  requirements, 61 of them in V and VI, which the maturity track still reads.
- **Contract rows stay.** A row naming a trust contract or determinism is closer to a defect than a wish. KX-02,
  "Deem's lookupUnique ignores the seed", is one rule A would close.
- **Each capability keeps one wanted scenario,** so the feature map's negative space still says "asked for" where nothing
  is built. The twelve otherwise emptied are capability-sources, cultural-exchange, group-identity, learning, lies,
  other-channels, polity-relations, stations, status-change, story-structure, terrain-costs and wear-and-weather.

Run categories 1 to 4 first. They take about 125 rows on evidence, without a rule. The bankruptcy should then be judged
against what is left. The 33 literal-adventure rows inside rule C are better closed by 4a and 4b's reasons than by
"no one champions it".

## Not checked

- Category 1 rests on one night (Nightly 50756729877). A spec green once after a red run is evidence, not a streak.
  The browser rows (OR-8100, OR-8101, OR-8102, OR-8105) were red for days before.
- The 459 live buglist rows were read by their stated closing conditions and their named specs, not one by one. The
  oldest cold-play defects (the GR-, R9-, R10- and R11- rows of 19 and 20 November, about 40 rows) are likely stale. Each
  needs a replay to say so, which this sweep did not run.
- The category-3 specs over ten seconds (land-knowing, region-land, the pleasure pins, generated-economy, hidden-way,
  way-in, hold-one-season, the herb-wife pin) were not re-run here. Each was read green on the night.
