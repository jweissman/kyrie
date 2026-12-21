# Working on Kyrie

For every agent and builder in this repository. It collects the owner's standing rulings: what the project is
committed to, and how work is done. Where a mission brief says otherwise, the brief wins. Today that is
[doc/architecture/mission-22/beta/BRIEF.md](doc/architecture/mission-22/beta/BRIEF.md). What is current is
[doc/STATUS.md](doc/STATUS.md). How the engine works, how work is done and landed, and how content is made are in the
developer guides: [doc/dev/architecture.md](doc/dev/architecture.md), [doc/dev/workflow.md](doc/dev/workflow.md) and
[doc/dev/authoring.md](doc/dev/authoring.md). Where a guide and this page disagree, this page wins; where either and the
code disagree, the code is the truth and the page is corrected.

The tie-breaker for every design choice is the doctrine ([doc/design/DOCTRINE.md](doc/design/DOCTRINE.md)): **does
this help the player forget the interface and become interested in what happens next?**

## Planning and the register

- **Two registers and a record** (the owner, 29 November; [doc/architecture/registers.md](doc/architecture/registers.md)).
  Stable ids. Growth from honest discovery is not regress.
  - **Features as files:** every capability of the feature map has its file,
    `doc/features/<aspect>/<capability>.feature`. Its scenarios are met (each names the spec and test that prove it)
    or wanted (a requirement or direction: what we add and how, tagged with its id, priority and kind).
    `bun scripts/features.ts run <capability|aspect|all>` runs the met ones' specs and counts the wanted ones pending.
  - **The buglist:** defects only, in doc/architecture/bugs.md, each with its priority, the row that blocks it and
    its capability.
  - **The record:** open-register.md and its archive hold the closed rows, and the bankrupt batch of 29 November.
  - **Filing:** a row filed in the record is moved by `bun scripts/features.ts migrate --apply`.
- **The first principle of housekeeping:** every capability on the map has a representative, a met scenario whose
  spec passes. `bun scripts/features.ts census` counts those without one. Its ratchet
  (doc/architecture/feature-census.json) only falls: a capability arrives with its representative.
- **Three views** (`bun scripts/planning-views.ts`), each with its own purpose:
  - the two registers;
  - the supported slice's P0/P1 gate, counted from the buglist against every row declared in it, never narrowed
    after a problem is found;
  - the active queue: at most ten blockers and three platform rows, each a bug or a wanted scenario with an owner
    and an acceptance. An urgent defect (a blank row, an act that lies, a softlock, lost state) displaces one.
- **Three instruments,** generated, not hand-kept (`bun scripts/planning-instruments.ts
  defects|atlas|roadmap|trend|next`):
  - each row's kind (defect, requirement or direction) is its register's, a reclassification in
    doc/architecture/register-kinds.json, with why;
  - a defect is an observed violation of a claimed contract;
  - a wanted future feature is not a defect.
- **No "partly".** A row is open, closed, duplicate, deferred or reference. Close on the proving spec and split the
  remainder into a row of its own.
- **Triage:**
  - archive what is solved;
  - keep directions apart from defects;
  - name the architecture row that blocks a defect (a blocked defect is still a defect).
- **Burn down before adding surface.** Prefer work that closes a row, with its test and evidence.
- **Adventure branches' friction** (`doc/adventures/<id>/friction.md`) is carried into the registers: checked against
  main, deduplicated, given priority and verification. Integrating a branch includes mending its simple dead ends
  (talk whose words are all it does, a softlock) by something taught, given or changed that later play reads.
- **Adventure material is integrated continuously, never left to rot** (the owner, 26 November). Each branch is a
  small book-level investment: study it whole, welcome it, and file what its author needed and the engine lacked.
  Westernesse is maximalist; place material away from the start, to be discovered. Prune by decomposing a story into
  reusable situations and kits, not by deleting it.
- **Three streams:**
  - Game: the experience, owned by the lead;
  - World: content and creative growth, a continuous stream;
  - Instruments: Kyr, Deem, testing and foundations, the maturity track. The maturity track lands only what advances
    its own direction.
- **The feature map** is M22's instrument project: a behavioural map of the product, read top-down and run like a
  test. ("Atlas" means only the design Atlas: the page's colours and opportunities.)
  - Its tree is doc/architecture/feature-map.json: aspects (I, II, III…), sections, and capabilities titled as
    features. Each capability holds its feature and experience pins, and the layers its code is in. Its coverage is
    read from its feature file and its bugs from the buglist.
  - `bash scripts/bootstrap-artifacts.sh` regenerates install outputs, including doc/architecture/feature-map.md. Generated files are not committed. `bun scripts/feature-map.ts --write` is available for a focused regeneration. Its negative space shows:
    - capabilities without a representative;
    - those neither built nor asked for;
    - those asked for that no scenario proves;
    - proofs that do not hold.
  - A request is a wanted scenario in its capability's file.
  - Common blockers go in register-kinds.json's blockedBy. Prefer the maturity work that retires the most rows at
    once.

## Architecture rulings

- **One projection.** Every client (page, terminal, runner) draws the same marks from the same engine rows. Atlas
  logic lives entirely in the engine. Never fix a divergence in one client.
- **The engine owns the question:** the current step, its options and render hints. A client keeps no phase or step
  machine of its own.
- **The page invents no controls.** It plays the engine's rows, the lenses and the book; nothing else. Riddles and
  the like are fixed in the engine, for every client.
- **Every screen is an engine page.** The title, the beginning of a life, creation and Options included: the engine
  says what is asked and gives hints (a background such as the title's embers, an instrument such as the stars for
  astronomy, a placement), and the page draws them in one fixed, simple frame. The title may differ only by its hints;
  a fully unified frame, the title conforming too, is welcome (the owner, 24 November; OR-382).
- **Marks derive from the rows their drawer shows** (one derivation per lens), never from a parallel list.
- **Facets are inferred from what Kyr does, never declared by authors.** An act that gives the company something to
  know, teaches an ability, opens a way somewhere unvisited or hands something over is that opportunity. A topic
  leading toward such an act is someone with something to tell. Authors write acts and consequences, never
  indicators.
- **Trust contracts,** enforced mechanically, not by example:
  - a pip has a witness;
  - the gold stays continuous to its destination. Keep the followed aim's next step among the promoted four
    even when repeatedly ignored. Only without a followed aim may an ordinary first way yield after seven
    consecutive offers in one place, and only if another lead remains (OR-10295, test/small/led-unchosen).
  - a lens's contents inherit its mark;
  - travel unfolds leg by leg.

  Colour belongs to indicators; action text is neutral. Every selectable row has a nonempty, intelligible label.
- **Layers,** each importing only from those below (scripts/layers.ts, the import lint):
  - Kyr the language (packages/kyr-lang);
  - the runtime (src/campaign, rules, ports, kept and the files at src's root);
  - a generic player that knows no setting (src/session, presentation, ui, frame, narrative, creation);
  - the setting (src/world, canon, paintings, registry, and data/): Westernesse, and Tethys, a campaign with no canon
    over its own adventure (data/campaigns/tethys.campaign.json);
  - the clients, above all of these: src/cli, autoplay, web/, the handbooks, composition, and the composition root
    (src/Kyrie.ts, src/boot).

  The lint holds a counted baseline, now at no wrong-way edges: none may be added. SRD/Orsino is an installable fantasy-rules domain,
  distinct from the kernel and from Imbar; remaining core→fantasy edges stay visible.
- **Packages, the direction:** `kyr-lang`, `kyrie-runtime` and `kyrie-player`. Only `kyr-lang` is extracted today. The
  other two are held behind the extraction gate of the owner's architecture review of 26 December
  (doc/architecture/mission-22/beta/asks/2026-12-26-arch-review.md): the command result complete, the engine's reads of
  meaning from words near zero, and a public lifecycle exercised by one real scenario.
  - TB-09's engine-owned questions are the player package's contract. `web` becomes part of it in time.
  - Assembly speaks in medallion layers: bronze sources, a silver conformed module, gold facts and views. Each
    boundary is a contract (OR-408).
  - Extract repeated obligations, not repeated shapes, and enforce a boundary before moving a directory.
  - The order is in doc/architecture/mission-22/beta/platform-separation.md. Packages never interrupt the streams.
- **Standing rulings:**
  - Random draws are keyed by stable identity, not one sequential stream. Replays go by semantic id, and cold
    captures are immutable.
  - Campaign isolation is an invariant.
  - Narration is durable: history keeps the text the player saw.
  - There is no save-compatibility promise yet.
- **Semantic tracing:** high-level Kyr declarations (Occasion, Promise, Route) should survive compilation as
  first-class objects linking source, participants, phases and causal history. Deem's tables and templates are Kyr's
  "header files" for procgen.
- **Performance:** routine headless transitions in microseconds to low milliseconds, not marginal gains on a wasteful
  baseline. Measure by layer (simulation, decision, frame, page).
  - Beta's targets: a decision under 15 ms median; a non-journey turn under 30 ms; a journey leg under 5 ms; an act
    settled in the browser under 300 ms p95. They are a guiding direction and a forcing function, not the exit's bar
    (the owner, 18 December; asks/2026-12-18-performance-direction.md): each measured and said unmet while it is, never
    dropped, and first forcing deferred generation under compactification.
  - The fixes are incremental computation, not a language port.
  - Performance serves the inner loop first (OR-9508), then headroom: visual processing, motion design and deeper
    players and themes, with less compute ceded to the engine (the owner, 21 December; asks/2026-12-21-gamma-prep.md).

## Testing

- **Timing every spec:** every new or moved timing-bearing spec lands with a real kept time in `test/timings.json` in the same commit. A rebase or migration that finds untimed specs redates their next measurement: it must measure and file the time, never raise the `untimed-specs` ceiling by hand.
- **The experience gate:** `bun run quality` (scripts/quality/) reads its numbers nightly in CI and holds each by a
  ratchet in scripts/quality/baseline.json, kept apart for CI and a local machine: the slice's P0/P1 defects, the
  heap a turn keeps, the continuity census's breaches, main's CI minutes, and the performance measures, from one
  replay of the golden walk (scripts/quality/walk-timings.ts):
  - a new life to its first frame, and to its first act;
  - the median turn; a turn that sets out on no journey, median and p95;
  - a decision (the act and the legal actions after it), median and p95;
  - a journey leg whole, median and p95.

  A median may pass its baseline by half again; the start, a leg's median and a p95 by more (Quality.slack, each
  justified from repeated runs). Lower a baseline with `--update` when a number falls (`--update --from=<run id>` for
  CI's, from a night's log); never widen a band to pass. A week's work should move at least one.
- **The acceptance ladder,** cheapest first:
  1. setting-independent contracts;
  2. seeded headless journeys, with invariants at every turn;
  3. cheap automated players (gold-follower, wanderer, adversary);
  4. blind cold-play agents of stated kinds on the rendered page;
  5. human acceptance, only at milestones.

  A higher-rung failure becomes the cheapest reliable lower-rung test. Cold-agent success is never reported as human
  acceptance. No gate waits on an unfamiliar human player.
- **The world gate:** `bun run quantity` (scripts/quantity/) holds the world's numbers, its symmetry with quality,
  as the guard against regression in baseline behaviour. Its measures are combat density and fairness, the economy,
  Atlas density, reach, situation variety, errands, the first dungeon and stranded content. A band passes because
  the world is right, never by widening it; fix the measure only where its reading is unsound, and say why.
- **Pay only for the semantics under test.** Use a Kyr fragment with a minimal prelude, not a world, when a fragment
  proves it. Flows are checked headlessly against page objects; browser journeys are few. A tiny rule's spec must
  not pull in the universe: rule packages with declared dependencies and a fragment harness that takes a declared
  horizon (OR-407, blocked by BX-02).
- **Feature pins:** `test/features/<pillar>/<feature>.pin.test.ts`, each a narrow scenario proving one behaviour.
  The pillars are prose, choice and consequence, character, conflict, world and exploration, interface,
  persistence and pleasure.
- **Experiential pins by failure family** keep the owner from rediscovering the same failures:
  - promise fidelity;
  - attention;
  - continuity;
  - variety;
  - prose economy;
  - identity.

  They are cheap walk-based floors, not scores.
- **Fun Fridays:** a few charming, fully playable experience pins (pleasant activities, played through the ordinary
  interface), not many lifeless ones.
- **No test over ten seconds on the push suite** (the owner, 24 November). The push lane (test/lanes.json) takes each
  file under ten kept seconds and test/small. Anything slower runs nightly or in CI's suite, and the world-level walks are CI's world canary
  (test/canary.json). A slow spec is made cheaper or moves out; test/small holds no file over ten seconds.
- **Flaky specs are quarantined** (test/quarantine.json, with why and the lower-order replacement). They stay out of
  every gating lane and run only in the optional post-CI quarantine workflow.

## Design and experience

- **The doctrine governs.** Invitation, not inventory; attention repaid; a quiet, stable, game-native interface.
- **What the world keeps** (the owner, 29 November; doc/architecture/mission-22/beta/review-2026-11-29-fiction.md):
  prose may enrich how an event felt, but it must not be the only place where a consequential event exists. A
  private flag may remember a scene; it may not stand in for the world change the scene claims. Told things (the
  past, rumour, myth, a claim, an ending's aftermath) may exceed the simulation when framed as told; a present-tense
  consequence of the player's act must be written to the world.
- **Prose:** empty words are an obstacle. Avoid compound "X, and Y, and Z" clauses and "someone/something". The
  first-hour ratchets in test/small hold this.
- **The resting scene:** the painting dominates. Add a short description, small floating portraits of those present,
  and a discreet Go… / Explore… control. A painting is never replaced by text.
- **Paintings answer the weather, without multiplying asks** (the owner, 25 November). A room's painting follows the
  weather outside where its outside is seen (a door, a window); where none is seen, it holds in any weather. A
  weather variant is asked for only where the outside shows, and a missing one falls back to the weather-free
  painting, never to a contradicting one. Weather and conditions are modelled for what they do in play, not for the
  number of paintings they demand; beyond paintings, instruments and other kinds of experience carry variety, after
  combat and conversation.
- **Atlas indicators belong to menu action rows alone** (the owner, 25 November). No left-border indicator, Atlas
  colour or coloured mini-toast on narration, notes or any other text: text is just text, and the narration is plain.
  The Atlas colours strictly mean an opportunity in the current scene. What a mark had said elsewhere becomes a note in
  the journal, which is quiet: a pip or none, never a counter.
- **The place-mark is for physical places alone** (the owner, 29 November): the horizontal "current place" indicator
  marks a place one can stand in, and shows by its Atlas indicator what opportunities it holds. It is never drawn
  for a step in a form, a phase, a page or any other concept; those have quiet marks of their own, with no Atlas colour.
- **No lights behind the title or creation** (the owner, 29 November): the embers on darkness, and nothing else. No
  highlight, backlight, glow or band.
- **Colour grammar:**
  - one small left indicator per opportunity (a colour, or a restrained OKLab gradient);
  - the title modestly tinted;
  - supporting text and surfaces neutral; words never in a hue (test/small/colour-grammar), but in the books: there
    red rubrics alone (a page's name, a section's head, an initial, a rule's label), as an old rulebook was
    rubricated, never the Atlas's other colours (the owner, 13 December; asks/2026-12-13-encyclopedia.md);
  - nothing flashes or blinks a colour, the map least of all (test/small/no-flash);
  - one exception, the folded lenses' diamond in the resting scene (the owner, 26 November; OR-1084): it is filled,
    through its shape, with the colours of the opportunities the folded lenses hold, in place of pips, and it is
    still.
- **The reference game is the flagship** (the owner, 25 November; doc/design/direction-2026-11-25-reference-game.md):
  one tiny settlement (two real traders and a shrine), the old woods beside it (several independent points of interest
  a hex), and one persistent, progressively deeper dungeon, deterministic and lazily realised, the world still living
  where unvisited. It is kept playable and made richer, never replaced; new capabilities prove themselves through it.
  Its question: would a player willingly make a fifth expedition? Until yes, no more world content. The five-colour
  resource economy is a hypothesis to prove on a tabletop first, not a replacement for the Atlas's meanings. The same
  place reveals more as the character learns (knowledge belongs to characters, truth to the world). Failures are
  classed mechanical, design or editorial, each fixed at its own level; progress is reported as experience too.
- **Composition by contrast** (the owner, 26 November; doc/design/direction-2026-11-26-composition.md): what should
  be felt starts low, so that its rise is noticed.
  - Sparse, so that what matters feels relevant.
  - Terse, so that a long passage stands out.
  - Poor at the start, so that the economy matters.
  - A feat or perk is chosen at every level.
  - Few quests: the first town is thin and mundane, so that a hook stands out when it is uncovered.
  - A specific question about the world is offered only on grounds the character has: something seen, read or heard,
    a deduction, a check.
- **The starting world** is almost nothing but a combat windmill and a few traders (the owner, 26 November): the
  First Town and the Big Dungeon, and little else near them.
  - The first dungeon is near the first town: in its hex, or within two. It is deep: at least two levels of serious
    resistance, each with a boss and a treasure cache, a companion to recruit there, and gear to find near a secure
    entry.
  - The first town is simple. Its jobs are uncovered by investigation (a check, a search, asking the right person),
    not handed out.
  - Situations come from a varied repertoire, not shallow errands (OR-310, OR-311).
  - Danger is genuine. Roads carry a little. Fights are dense in specific, easy-to-find combat places, which quests
    send the company back to periodically and which reward expedition after expedition.
- **The conversation page** (the speaker's painting large, the dialogue beside it) is not yet right, in design or in
  play (the owner, 26 November). Its composition is borrowed from the old masters' portraits and the space given them,
  and it looks broken where there is no portrait. Make the most of the corpus before commissioning: a painting for
  nearly everyone met, chosen by profession, since portraits show callings, not named people. A commission is for a
  calling the corpus lacks (a ringleader for Gosse), not for a named person. Conversation is moving toward one
  scrolling page, then engine-owned dialectic (OR-149, OR-165).
- **Nothing floats over text** (the owner, 24 November): the frame reserves the menu column and no content runs under
  it. Transparency is used very sparingly, never where it makes words unreadable ("it just looks cheap").
- **Themes are set globally:** a theme is an engine hint for a whole application of the page (the backstage, the
  title, the books), applied by the frame, never chosen page by page. Westernesse is dark glass throughout, the
  backstage and Options included: parchment is a trap against it (the owner, 6 December;
  doc/architecture/mission-22/beta/asks/2026-12-06-dark-glass.md). The one exception is the books (the owner, 13
  December; doc/architecture/mission-22/beta/asks/2026-12-13-encyclopedia.md): the encyclopedia is its own light
  application, organic parchment set once for all its pages, never a parchment slab on the glass; its plates are
  printed in 1–2 bit ink, never a photo negative.
- **The title is heroic** (the owner, 17 December, superseding "no hero wordmark" and the restraint of 2 December for
  it): the game's name huge across the middle, in lower case with its stop ("westernesse."), the sigil above it and
  its line under it, the ways in a large centred rack; the embers behind, and no light. It is M22's laboratory for
  the menu action item (OR-8688).
- **Every change to the page is looked at:** it lands with a contact sheet at 1280 and 390 that its builder has looked
  at page by page. Its contrast is held by the contact sheet's ratchet (scripts/contact-sheet-contrast.ts).
- **Compactification: unity of place** (the owner, 26 November, night; doc/design/direction-2026-11-26-compactification.md).
  Until revised, this governs:
  - **The slice:** the slice is the reference experience.
  - **The specs:** they serve it; the breadth (other worlds, the old routes) runs at night, and what serves no aim is
    retired with its reason.
  - **One place:** everything layers onto one location, with many entries and depth within it. An adventure's needs
    are generated within the hex, placed topologically.
  - **Surfaces earned:**
    - the lenses at act II (level 4 to 6);
    - the world map hidden;
    - the encyclopedia once a library is visited in play; from the title, one quiet book link to an entry page of four
      cards, wonders, ancestries, callings and perks (the owner, 29 November);
    - one backstage page, the company;
    - the journal and log only with a scribe in the company.
  - **Generation:**
    - treasure rolled on Deem tables, never placed;
    - names drawn by Markov chain in Deem's character template;
    - placements and structures from templates;
    - authored content written for variation.
  - **Conversation:** a skill check in conversation earns experience.
- **One menu, four promoted items, nothing earned by level** (the owner's playtest, 27 November, superseding the
  lenses at act II): a page draws one menu, from one source, with at most four promoted items and the places among them,
  never in a block of their own. Everything is in one hex, so there is no map, and there are no lenses. The rail comes up
  only when something is genuinely earned by a find: a map found, a library visited. Backstage is just your character.
  No ovals for opponents' portraits. The first dungeon is unmistakable from the first town, and its quests connect
  forward: the owner's biggest complaint was pointless wandering among thin, unconnected fetch quests.
  **Amended by the owner, 15 December** (asks/2026-12-15-tethys-company-rail.md; the specification,
  doc/design/menu-items.md, OR-8098):
  - At most four menu action items on a page, everything counted, Back and More… among them. Back is the fourth, where
    there is somewhere to go back to.
  - The four are four different intentions, one row each.
  - Every lens is out from the start, folded behind a mostly transparent diamond on the rail's left half (OR-8629).
    Lenses only filter rows; they never change the world.
  - The rail's right half holds the diamond, Yourself and the map for the scale, and no act (OR-8624).
  - More than four only where the engine hints a list: a store's wares, an instrument before play.
- **No hidden switches** (the owner, 14 December): no flag or address switch reaches an adventure, a world or a mode
  unless the player can also reach it in the player. A world of its own is a door of the site's front page, opening in its own
  client (the owner, 17 December, superseding a row of New Game: OR-8691); testers' switches are audited to a way in the player or retired (OR-8597).
- **Unfolding menus only in a fight.** Elsewhere rows are one flat level. Long lists appear only in a store.
  Each level of a fight's tree (Magic › Abjuration › …) is at most four (the owner, 15 December, OR-8634). Elsewhere a
  row that opens something asks its own page in place of the four.
- **The map is an in-world instrument**, not an app (hidden for now, under compactification). It opens for inspection while the character stays in the scene;
  "Put away the map" is an act. **Ways to another hex appear only on the map** (the owner, 25 November, overruling
  "the hex crawl is playable by the action menu alone": one act had carried them across several hexes from a town
  without the map ever opened). The scene's menu offers only the ways within its hex; crossing hexes begins by opening
  the map, and an aim whose way leaves the hex leads, in gold, to the map. Destinations and itineraries are worked out
  only while the map is open (the immediate queue's step 3).
- **Focus, activity and engagement are distinct,** set by the engine through the act that begins them. Prove one
  excellent focused activity before many.
- **Casting is causally legible:** a calling grants named capabilities; an authored act invokes them, at a stated
  cost, under the rules.
- **Directions kept whole, not commissioned:**
  - the seven programs (doc/design/directions-2026-11-20.md);
  - the civilizational atlas (doc/design/direction-2026-11-24-civilization.md): gamma's commission
    (doc/architecture/mission-22/gamma/COMMISSION.md); beta builds only its six proving cases;
  - adventure → career;
  - a middle scale inside a hex;
  - books and practices as perception instruments.

## Rules, Kyr and data

- **SRD-accurate changes land** without a per-case ruling, even when they move creation cards.
- **Rules work by proof slices,** never a catalog import. Migrate a row only when the player can meet its defining
  behaviour, the world can explain it, and its generation impact is known.
- **Kyr: fewer, stronger concepts.** Canonical vocabulary only; legacy is deleted; `bin/kyrie lint` is the gate.
- **Data layout** (data/README.md): catalog, rules, regions, sites, institutions, situations, campaigns, generation,
  sources. A campaign installs modules in order; ids are namespaced per installation.
  The direction (the owner, 24 November): two top-level parts an author can latch onto, `settings/` (campaign-level
  metadata and tables) and `scenarios/` (specific adventures and stories), with a small global part for rule modules
  and catalogs. It is researched before anything moves (doc/architecture/mission-22/beta/data-layout.md).
  The owner, 21 December: `setting` (global campaign details) and `scenario` (specific stories and adventures), done in
  beta as gamma's preparatory pass (OR-8329, OR-9509), with the corpus pruned and decomposed (OR-9211) and the
  authoring surface restored.
- **Orsino:**
  - `data/catalog/orsino/` is generated (`bin/kyrie orsino catalog`);
  - a hand entry may replace a generated one only by naming the same `source.orsino`;
  - the coverage report is generated (`report`) and a spec fails when it is stale.
- **Handbooks** (PHB, DMG, MM) are generated audit instruments. Run `bin/kyrie handbook` after catalog or rule edits.

## Ways of working

- **The owner's checkout** is theirs: no stash, reset, edits or git in it beyond a fast-forward after landing. Their
  uncommitted edits (lint limits, deem.run.json) are requirements. Content they leave untracked (docs, paintings in
  assets/bg) is checked in byte for byte from a worktree. Never `git stash`; compare with a worktree or `git show`.
- **Worktrees:** under /var/tmp/kyrie, dated names, made by `scripts/machine/worktree.sh <name> <base> [<new
  branch>]`: a sparse checkout without assets/ (the owner's 1.7 GB of images), set for that worktree alone, then `bun
  install` (3.5 s against 30 s whole, install included, 25 November). `FULL=1` makes a full one, for painting work.
  Run git as `git -C <path>` and chain with `&&`, never `;`.
- **Image specs run in CI:** a spec that reads the bytes in assets/ is named `*-images.test.ts` (the images lane,
  skipped without KYRIE_IMAGES) and runs in CI's images job, the one full checkout; every other job checks out
  without assets/. In a full worktree: `KYRIE_IMAGES=1 bun test $(bun scripts/test-lane.ts images)`.
- **Landing:** `scripts/landing/land.sh <sha>` (an explicit sha, never HEAD) rebases, gates, pushes, watches CI and
  fast-forwards the owner. It changes the sha, so never wait on the old id. Batch landings: each push cancels main's
  CI, and Pages deploys only from a green run. Whatever builders have ready is stacked as atomic commits, gated once
  and pushed once (the owner, 26 November); on red, the failing spec or a bisect names the commit, which is reverted
  alone. Run `bun run test:small` before landing prose. `scripts/landing/full.sh`
  runs the whole suite first.
  The lead gates and lands with `scripts/landing/gate.sh` (`WT=<worktree> TAG=<tag> SHA=<sha>`): a throwaway worktree
  at the sha, rebased by `rebase-register.sh` (the register's conflicts resolved by row: `resolve-register.py`,
  `planning-merge.py`), `reverts-guard.sh`, check:fast and test:small through heavy.sh, then land.sh. A batch is
  stacked in a worktree of its own by `scripts/landing/stack.sh <sha>...` (it refuses the owner's checkout); a stop
  names the file a person must resolve. Landings in order go through one queue file run by
  `scripts/landing/queue.sh <file>` (a line a branch's head or a batch of shas; it stops on a red main except for a
  `mend…` line, and stops after a landing that leaves main red), not hand-made chains of waits. Plain lines waiting in a row land
  together, one gate and one wait on main's CI; a `solo…` or `mend…` line lands alone, and a batch that fails its gate
  is taken again a line at a time.
  **Main's push CI runs the push lane only**, so green on a push is not green on the full suite. A branch that changes
  what a page offers, the rules, data, the gold, forecasts, fights or lives gets a green full-lane run of its own
  (`gh workflow run ci.yml --ref <branch>`) before it is queued, compared against main's same lane before a red is
  blamed on it. Main's nightly is read every morning as main's health: a red nightly is a red main for the slice.
  This rule was written down on 7, 16 and 26 December and lost each time; until the queue enforces it
  (doc/dev/workflow.md, "The rules learned"), it is the lead's to hold. `scripts/support`
  names every tool in one word (`worktree`, `heavy`, `gate`, `stack`, `queue`, `queue-add`, `rebase`, `finish`, `guard`,
  `red`). Give every git-changing command a guarded `cd <worktree> || exit 1`.
  doc/architecture/features.json merges by key (a merge driver, scripts/landing/features-merge.ts, main's value on a
  clash); worktree.sh, land.sh and stack.sh write the generated files (bootstrap-artifacts.sh) themselves (OR-7780).
- **Full branch CI before gameplay lands** (r4 handoff). For player, runtime, Kyr, world or game data edits,
  push the branch and run `gh workflow run ci.yml --ref <branch>`. Queue its head after the full suite passes.
  The queue checks the submitted heads before stacking. Missing evidence leaves the queue intact (exit 5).
  A red scheduled nightly warns so that repairs can still land. A red push still stops the queue as above.
- **Gates:** a gate is the runner's exit status, read in its own call before committing; never a grep for "N fail".
  Guard spec paths (`test -n "$f" &&`): a bare `bun test` is the whole suite. Check a spec name is free before writing
  one. Never read `process.env` at module load in shared src.
- **Inner loop:** `bun run check:fast` (about 16 s warm; it takes heavy.sh's slot itself), `bun run test:small` through
  `scripts/machine/heavy.sh` (it does not wrap itself) and the specs being fixed. **No long tests on
  this machine** (the owner, 25 November): the changed specs, the canary, the world gate, the full suite, browser runs
  and tours are CI's load. Land small and often; a red main is mended or reverted at once. Use `gh run watch --interval 60`, one at a time.
- **Branch nightlies are the lead's, rare and batched** (the owner, 21 December: "nightlies run against every branch which
  is wasting gh minutes"). A builder dispatches ci.yml only, never nightly.yml; one that needs a browser, gate or world
  reading says so and the lead runs one lane (`-f only=<job>`) for a batch of branches. A dispatch naming no jobs runs
  the whole night on main alone (nightly.yml).
- **Machine load:** one builder at a time for now, working single file (the owner, 26 December, after four parallel
  builders turned main red four times in a day; superseding two at most). Read-only work, such as writing documents,
  may run beside it. WSL has 19 GB: every heavy run (a suite, a world walk, the world gate) goes through
  `scripts/machine/heavy.sh`, which takes one of three slots (5 GB each) and holds the run under a memory ceiling, so a
  runaway is killed rather than WSL (it hung twice on 25 November). Where there is no lock directory (a cloud builder,
  CI) it simply runs the command. No edits in a tree while its suite runs; no poll
  loops; never `pkill -f` a pattern that is in the command itself. A worktree is removed once its branch lands.
- **Autonomy:** decide ordinary design calls, and report each as a trade-off and a call. Never end a turn waiting on
  the owner. Ask only for direction-level or artistic choices. One app on main, in small verified increments.
- **Cloud builders** (GitHub Copilot's coding agent; the owner, 25 November): isolated research and bounded tasks, in
  the environment of .github/workflows/copilot-setup-steps.yml (CI's Bun, parse store, Chromium and Orsino; no
  assets/). The machine rules above (the owner's checkout, /var/tmp/kyrie, heavy.sh, land.sh) are this machine's, not
  theirs. A cloud builder:
  - works on its own branch and opens a pull request, which the lead lands; it never pushes to main;
  - runs `bun run check:fast`, `bun run test:small` and the specs it touches; CI runs the rest on the pull request;
  - files register rows from **OR-700 up**, and checks for duplicate ids;
  - writes research as a document under doc/ (findings, evidence, a recommendation) and prototypes behind a spec,
    with nothing wired into the product unless the task says so;
  - reports what it measured and what it could not check.
- **Lint limits are the owner's** (eslint.config.mts): split functions and files to meet them; never loosen them.
