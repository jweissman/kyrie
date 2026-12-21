# The archive

Documents taken out of the tree because they are outdated, their still-true content carried elsewhere (the owner, 28
December 2026: "purge, prune and archive the docs pretty aggressively, as long as it's definitively outdated and the
actual info is captured _somewhere_"; and the same afternoon, "even more aggressively retiring older docs … pull out
the BLUFs, put things in order and prune massively"). They were taken out in two passes, each kept at a git tag of the
documentation as it stood before it:

    git show <tag>:<path>
    git ls-tree -r --name-only <tag> -- <folder>

A citation of an archived document is written `<path> (archived: <tag>)`, naming the tag that holds it, never as a
link. `bun scripts/doc-links.ts` (held by test/small/doc-links) checks every such citation against the list below,
under that tag's heading, and that nothing listed is still in the tree. A line names a path (a folder ends in "/" and
stands for every file under it), or, as "in `<folder>/`:", the files and folders within one folder. Each area says
where its still-true content now lives: above all [the product bible](BIBLE.md), [AGENTS.md](../AGENTS.md), the
developer guides ([architecture](dev/architecture.md), [workflow](dev/workflow.md), [authoring](dev/authoring.md)),
the registers, the retros, and the data itself.

## The history, at `docs-archive-2026-12-28`

### The old history folder

Archived whole (2,177 files, 542 of them Markdown): past missions' briefs, logs, registers and reports (missions/,
Missions 6 to 22 alpha: their rulings in AGENTS.md and doc/design/DIRECTION.md, alpha's verdict in
doc/architecture/mission-22/closeout.md, their open rows carried into the registers); recorded plays (playtests/: their
findings filed as register rows); dated reviews (reviews/: adopted findings are register rows and AGENTS.md rulings);
the activation commission (activation/: its works in data/adventures/); superseded design studies and directions
(design/, directions/: what is ruled is in doc/design/DIRECTION.md and AGENTS.md); October's subsystem notes
(architecture-2026-10/: doc/dev/architecture.md §1–4); Deem's generation studies (generation/: doc/dev/authoring.md §7);
old painting lists (paintings/: doc/design/paintings-needed.md); findings/, archive/ (the first consolidation's
leftovers) and walk-gen/ (the Kyr it wrote is data/situations/walk). Four files that code reads were moved, not
archived: doc/reviews/corpus-review-2026-11.md (scripts/health/exit.ts), doc/playtests/red-crag/ (test/orsino-registry)
and doc/generation/activation-dormant.json (scripts/activation-census.ts).

- `doc/history/`

### Architecture and beta notes superseded

Each listed as superseded by a developer guide's appendix, or a dated hand-over, state, sprint, nightly or baseline
note from before r4's close: landing and ways of working are doc/dev/workflow.md §1–6 and §8; the runtime boundary,
the commanded lifecycle, the start seam and the incremental frame are doc/dev/architecture.md §2.3–2.4, §3.1, §5 and
§6; the hand-overs, sprints and state notes are retro-2026-12-07.md and retro-2026-12-16.md; the baselines and
nightlies are doc/architecture/health.json and `bun run quality`; alpha's hand-over is beta's BRIEF.md.

- in `doc/architecture/`: `landing.md`, `runtime-boundary-2026-12-13.md`, `ways-of-working.md`
- `doc/architecture/mission-22/handoff-beta.md`
- in `doc/architecture/mission-22/beta/`: `baseline-2026-12-12.md`, `commanded-lifecycle.md`, `handover-2026-12-07.md`
- in `doc/architecture/mission-22/beta/`: `handover-2026-12-15.md`, `incremental-frame-2026-11-27.md`
- in `doc/architecture/mission-22/beta/`: `nightly-2026-12-07.md`, `nightly-2026-12-09.md`, `sprint-0-baseline.md`
- in `doc/architecture/mission-22/beta/`: `sprint-2026-12-02.md`, `sprint-2026-12-10.md`, `start-seam.md`
- in `doc/architecture/mission-22/beta/`: `state-2026-12-07-r3.md`

### Early cold-play results

The six earliest blind runs, judged in prose before the reference-loop rubric (no judge.md, so not read by
scripts/health/cold-play.ts); their findings triaged into the registers (their triage.md and audit.md filed them).

- in `doc/architecture/mission-22/beta/cold/results/`: `2026-11-24-careful-reader-1/`, `2026-12-02-careful-reader-1/`
- in `doc/architecture/mission-22/beta/cold/results/`: `2026-12-02-impatient-presser-1/`, `2026-12-07-gold-follower-1/`
- in `doc/architecture/mission-22/beta/cold/results/`: `2026-12-07-impatient-presser-1/`, `2026-12-08-wanderer-1/`

## The second prune, at `docs-prune-2026-12-28`

What the bible and the guides carry, taken out the same day: generated transcripts, adventures' working notes, cold
plays' logs, Mission 21 and alpha's notes, beta's dated studies, the design directions, the language's reviews, Imbar's
notes and superseded guides. What code reads stayed, or its reader was repointed (writers of transcripts now write
under out/, which is not kept).

### Adventure play transcripts

Transcripts and screenshots the scripts and browser specs wrote as each adventure's evidence. Their writers now write
under out/ (not kept); what the plays found is in each adventure's friction.md and the registers; the adventure itself
is its data (data/adventures/).

- `doc/adventures/a-winter-in-carth/playtest/`
- `doc/adventures/banns-at-hessel/playtest/`
- `doc/adventures/behind-the-wainscot/playtest/`
- `doc/adventures/fair-weather/playtest/`
- `doc/adventures/gosses-company/playtest/`
- `doc/adventures/half-the-hive/playtest/`
- `doc/adventures/liberty-of-the-ice/playtest/`
- `doc/adventures/the-grand-tour/playtest/`
- `doc/adventures/the-lull/playtest/`
- `doc/adventures/the-quiet-in-the-sky/playtest/`
- `doc/adventures/the-third-night/playtest/`
- `doc/adventures/what-tessary-owes/playtest/`
