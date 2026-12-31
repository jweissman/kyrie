# Working on Kyrie

For every agent and builder in this repository: how work is done here, and the rulings no contributor may break
unknowingly. Read this page. Everything else is **looked up by name, and never read whole**: a ruling or a row with
`hs show DR-…` or `hs show OR-…`; a part of a guide by its heading ([architecture](doc/dev/architecture.md),
[workflow](doc/dev/workflow.md), [authoring](doc/dev/authoring.md)); code with `scripts/support outline <file>` and
`show [<file>] <name>`. [doc/BIBLE.md](doc/BIBLE.md) is what we are building: read it once, when the work is a
judgment of design. [doc/DECISIONS.md](doc/DECISIONS.md) has every standing ruling, numbered, with its source. Where a
mission brief says otherwise, the brief wins; today that is
[doc/architecture/mission-22/beta/BRIEF.md](doc/architecture/mission-22/beta/BRIEF.md). What is current is
[doc/STATUS.md](doc/STATUS.md). Where a guide and this page disagree, this page wins; where either and the code
disagree, the code is the truth and the page is corrected.

The tie-breaker for every design choice is the doctrine ([doc/design/DOCTRINE.md](doc/design/DOCTRINE.md)): **does
this help the player forget the interface and become interested in what happens next?**

## The rulings every contributor must know

One line each; the rest are in [doc/DECISIONS.md](doc/DECISIONS.md), by area, each with its source.

- **One projection** (DR-005): every client draws the same marks from the same engine rows; Atlas logic lives in the
  engine; never fix a divergence in one client.
- **The engine owns the question** (DR-006): the step, its options and render hints; a client keeps no phase machine.
- **The page invents no controls** (DR-007); **every screen is an engine page**, the title included (DR-026).
- **Marks derive from the rows their drawer shows** (DR-008); **facets are inferred from what Kyr does**, never
  declared by authors (DR-009).
- **Trust contracts,** enforced mechanically (DR-010): a pip has a witness; the gold stays continuous to its
  destination; a lens's contents inherit its mark; travel unfolds leg by leg; every selectable row has a nonempty,
  intelligible label, its text neutral.
- **Layers** import only downward (DR-011): kyr-lang; the runtime; a generic player; the setting; the clients. The
  lint (scripts/layers.ts) holds zero wrong-way edges; none may be added. SRD/Orsino is an installable domain apart
  from the kernel and Imbar. Packages stay behind the extraction gate (DR-012, DR-247).
- **Keyed draws** (DR-013): random draws keyed by stable identity; replays by semantic id; campaign isolation an
  invariant; narration durable; no save-compatibility promise yet.
- **What the world keeps** (the owner, 29 November; DR-045): a present-tense consequence of the player's act is
  written to the world, never only to prose or a private flag; told things may exceed the simulation when framed as
  told.
- **Atlas indicators belong to menu action rows alone** (the owner, 25 November; DR-031): no Atlas colour on narration, notes or any other text.
- **The place-mark is for physical places alone** (the owner, 29 November; DR-046): never for a step, phase or page.
- **Colour grammar:** (DR-035)
  - one small left indicator per opportunity; the title modestly tinted;
  - words never in a hue, but the books' red rubrics (DR-221);
  - nothing flashes or blinks a colour (test/small/no-flash);
  - the folded lenses' diamond, still, filled with their opportunities' colours; none in the Spectrum (DR-631).
- **At most four menu items** on a page, Back and More… counted, four intentions (DR-267); menus unfold only in a fight
  (DR-270); long lists only where the engine hints one, as a store.
- **No hidden switches** (DR-234): nothing reaches an adventure, world or mode unless the player can reach it too; a
  world of its own is a door of the site's front page (DR-272).
- **Dark glass throughout** (DR-096); the books alone are parchment (DR-221); themes are engine hints, set globally.
- **Nothing floats over text** (DR-027); **no lights behind the title or creation** (DR-047); the resting scene's
  painting dominates and is never replaced by text (DR-018).
- **The reference game is the flagship** (DR-032), under unity of place (DR-039): every adventure has a way in
  within the first town's own hex; the capital is outside it, and nothing that can be finished before the map needs it
  (DR-590).
- **Prose:** empty words are an obstacle (DR-017); the first-hour ratchets in test/small hold it. No question word
  stands as an object ("generates what no one wrote"), in play, documents or comments (DR-373).
- **Tone: high, purged of the gross** (the owner, 29 December; DR-589): dread, sorrow and violence, never disgust; majesty,
  most of all in small moments between people.
- **Rules by proof slices,** SRD-accurate changes landing without a ruling (DR-022); **Kyr: fewer, stronger
  concepts,** canonical vocabulary only, `bin/kyrie lint` the gate (DR-023).
- **Performance** is measured by layer and fixed by incremental computation, not a port (DR-015); beta's targets are a
  forcing function, each said unmet while it is (DR-286).

## Planning and the register

- **Two registers and a record** (the owner, 29 November; [registers.md](doc/architecture/registers.md)). Stable ids.
  - **Features as files:** every capability has `doc/features/<aspect>/<capability>.feature`; its scenarios are met
    (naming the spec that proves it) or wanted (tagged with id, priority and kind). `bun scripts/features.ts run
    <capability|aspect|all>` runs the met ones and counts the wanted pending.
  - **The buglist** (doc/architecture/bugs.md): defects only, each with priority, blocking row and capability.
  - **The record:** doc/architecture/record.md, one line per row no longer live (closed, duplicate, bankrupt), its full
    text at the archive tag; `bun scripts/register-archive.ts --apply` moves a qualifying closed row there.
- **What is said where** (DR-400): the bible holds what stays true, with no count, date or row in it; what is true now is
  STATUS.md, written again when a mission or a part's standing changes; what has landed is NEWS.md, at each landing batch.
- **The calendar is the clock's** (the owner, 24 December; [calendar.md](doc/architecture/calendar.md)): before writing
  a date, in a file's name, a row's state or the owner's word, read it from `scripts/support today`, never from what a
  page last said. test/small/calendar refuses one ahead of the clock.
- **Decisions** are [doc/DECISIONS.md](doc/DECISIONS.md): an ask is saved verbatim in asks/ the same day, then
  distilled into a numbered entry; superseded entries stay, struck through.
- **Every capability has a representative,** a met scenario whose spec passes. `bun scripts/features.ts census`
  counts those without; its ratchet (feature-census.json) only falls.
- **Three views** (`bun scripts/planning-views.ts`): the two registers; the slice's P0/P1 gate, counted against every
  declared row and never narrowed after a problem is found; the active queue, at most ten blockers and three platform
  rows with an owner and an acceptance (an urgent defect, a blank row, an act that lies, a softlock or lost state,
  displaces one).
- **Three instruments** (`bun scripts/planning-instruments.ts defects|atlas|roadmap|trend|next`): a row's kind is its
  register's, or a reclassification in register-kinds.json with why. A defect is an observed violation of a claimed
  contract; a wanted feature is not a defect.
- **No "partly."** A row is open, closed, duplicate, deferred or reference; close on the proving spec and split the
  remainder. Archive what is solved; keep directions apart from defects; name the row that blocks a defect.
- **Burn down before adding surface** (DR-002): prefer work that closes a row, with its test and evidence.
- **Adventure branches** (DR-003, DR-034, DR-480): integrated the day they are seen; their friction.md is tried on main
  line by line and mended at once where it is small, a workable other way written where it is not, a row for the rest; their
  dead ends mended on integration by something later play reads; material is integrated continuously and decomposed
  into reusable situations, never deleted.
- **Three streams** (DR-004): Game (the lead), World (content), Instruments (Kyr, Deem, testing, foundations; it lands
  only what advances its own direction).
- **The feature map** (doc/architecture/feature-map.json): aspects, sections and capabilities, each with its pins and
  layers. `bun scripts/reports.ts featureMap` writes it to feature-map.md (generated files are not committed). Its
  negative space shows what is unrepresented, unbuilt, unproven or failing. A request is a wanted scenario; common blockers go in
  register-kinds.json's blockedBy. ("Atlas" means only the design Atlas.)

## Testing

- **Timing every spec:** a new or moved timing-bearing spec lands with its kept time in `test/timings.json` in the same
  commit (a package's in its own `test/timings.json`; a small one's in `test/small-warm.json`, by `bun
  scripts/small-lane.ts --time`); untimed specs are measured, never covered by raising the
  `untimed-specs` ceiling.
- **The experience gate:** `bun run quality` (scripts/quality/) holds by ratchet (ratchets.json, CI and local
  apart) the slice's P0/P1 defects, a turn's heap, the continuity census, main's CI minutes and the golden walk's
  timings (first frame and act, turns, decisions, journey legs, medians and p95). Slack is Quality.slack's, justified
  from repeated runs; lower a baseline with `--update` (`--from=<run id>` for CI); never widen a band to pass. A week's
  work should move at least one.
- **The acceptance ladder** (DR-016), cheapest first: contracts; seeded headless journeys with invariants; cheap
  automated players; blind cold-play agents; human acceptance only at milestones. A higher-rung failure becomes the
  cheapest reliable lower-rung test; cold-agent success is never reported as human acceptance; no gate waits on a human.
- **The world gate:** `bun run quantity` (scripts/quantity/) holds the world's numbers; a band passes because the
  world is right, never by widening it.
- **Pay only for the semantics under test:** a Kyr fragment with a minimal prelude, not a world; flows checked
  headlessly against page objects; few browser journeys.
- **Pins:** feature pins in `test/features/<pillar>/<feature>.pin.test.ts`, one behaviour each; experiential pins by
  failure family (promise fidelity, attention, continuity, variety, prose economy, identity); a few charming Fun Friday
  pins.
- **A push is checked in about a minute** (the owner, 28 December; DR-521): three jobs (lint, types and the ultrafast
  specs; test:small within its budget; the page booted), and a landing waits on nothing else. The whole suite and every
  measure are the nightly's, main's last night and no other; what a person asks for, of any branch, is On demand's
  (`gh workflow run on-demand.yml --ref <branch> -f run="quality browser"`).
- **No quick spec over ten seconds** (the owner, 24 November): the push lane (test/lanes.json) takes files
  under ten kept seconds and test/small; slower ones and the world walks (test/canary.json) are the night's.
- **Flaky specs are quarantined** (test/quarantine.json, with why and the replacement), outside every gating lane.
- **Every change to the page is looked at** (DR-019): a contact sheet at 1280 and 390, looked at page by page; its
  contrast held by scripts/contact-sheet-contrast.ts.
- **Generated audits:** `data/catalog/orsino/` is generated (`bin/kyrie orsino catalog`), a hand entry replacing one
  only by naming the same `source.orsino`, the coverage report stale-checked; run `bin/kyrie handbook` after catalog
  or rule edits (DR-024).

## Ways of working

- **The owner's checkout** is theirs: no stash, reset, edits or git in it beyond a fast-forward after landing. Their
  uncommitted edits are requirements; their untracked content is checked in byte for byte from a worktree. Never
  `git stash`.
- **Worktrees:** under /var/tmp/kyrie, dated, made by `scripts/machine/worktree.sh <name> <base> [<new branch>]` (a
  sparse checkout without assets/, then `bun install`; `FULL=1` for painting work). Run git as `git -C <path>`, chain
  with `&&`, and guard every git-changing `cd <worktree> || exit 1`.
- **Image specs** are named `*-images.test.ts` and run in the night's images job (`KYRIE_IMAGES=1 bun test $(bun
  scripts/test-lane.ts images)` in a full worktree).
- **Landing:** `scripts/landing/land.sh <sha>` (an explicit sha; it changes the sha). The lead gates with
  `scripts/landing/gate.sh` (`WT= TAG= SHA=`), stacks batches with `scripts/landing/stack.sh`, and lands in order
  through `hs landing` (DR-435: `enqueue <sha> --reason … --apply`, then `run --apply`). Batch landings: each
  push cancels main's CI (the owner, 26 November). Run `bun run test:small` before landing prose. Land on the gate and
  the push's check alone; a branch that changes what a page offers, the rules, fights or lives runs the specs near the
  change here first (`bun run test:for`), and may ask On demand for a lane beside its landing, never before it. The
  nightly is read every morning; a red one is a red main, mended first. `scripts/support` names every tool.
  doc/architecture/features.json merges by key.
- **Gates:** a gate is the runner's exit status, read in its own call before committing, never a grep. Guard spec
  paths (`test -n "$f" &&`); check a spec name is free; never read `process.env` at module load in shared src.
- **Inner loop** (DR-412): between edits `bun run test:for` (the specs nearest the change); before a push `bun run
  check:fast` and `bun run test:small` (a budget's worth, the cheapest and what changed), through
  `scripts/machine/heavy.sh`. The night runs every small spec; `test:small:all` here only to chase a red. No long tests
  on this machine (the owner, 25 November): the canary, world gate, full suite and browser runs are the night's. Land
  small and often; a red main is mended or reverted at once. `gh run watch --interval 60`, one at a time.
- **Runs asked for are few** (the owner, 21 and 28 December): some twenty runners serve every branch at once. A builder
  asks for the push's own three jobs and no more (`gh workflow run ci.yml --ref <branch>`, two minutes, where this
  machine's slots are taken), or for some specs by name in one job (On demand's `specs`); the lead asks On demand for one
  lane, once for a batch of branches.
- **Helpers and machine load** (the owner, 26 December; DR-476, DR-343): four or five helpers most of the time, one or
  two building what lands next, the rest derisking what comes after; the lead alone lands. Every heavy run goes
  through `scripts/machine/heavy.sh` (three 5 GB slots). No edits in a tree while its suite runs; no poll loops; never
  `pkill -f` a pattern in the command itself. Remove a worktree once it lands. The disk is held under 50 GB (DR-371):
  `scripts/machine/sweep.py --apply` gives back idle worktrees, their branches kept.
- **Autonomy** (the owner, 22 December: "in general don't defer to me; use your best judgment"; DR-359): decide design
  calls yourself, direction and art among them, and report each as a trade-off and a call that can be taken back; never
  end a turn waiting on the owner. Ask only before what cannot be undone or goes outward.
- **Cloud builders** (the owner, 25 November): bounded tasks in copilot-setup-steps.yml's environment, on their own
  branch with a pull request the lead lands; they run check:fast, test:small and touched specs, file rows from OR-700
  up (checking duplicates), write research under doc/, and report what they measured and could not check.
- **Lint limits are the owner's** (eslint.config.mts): split functions and files to meet them; never loosen them.
