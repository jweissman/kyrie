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

### Adventures' working notes

Treatments, critiques, beat sheets, maps, builds, rewards and second passes of the adventures being dissolved into
tables (and Imbar's per-adventure notes). Each folder keeps its README.md and friction.md (scripts/corpus-ledger.ts
reads them); the adventure is its data (data/adventures/, data/goings-on/); what its author needed is its friction,
carried into the registers; how stories are made now is [the bible](BIBLE.md) §5 and doc/dev/authoring.md.

- in `doc/adventures/`: `fine-comb-depth-2026-12-11.md`, `fine-comb-friction-2026-12-11.md`, `phase-ii-plan.md`
- in `doc/adventures/`: `repertoire-2026-10-26.md`, `repertoire-2026-11-03.md`
- in `doc/adventures/a-winter-in-carth/`: `01-treatment.md`, `02-critique.md`, `03-revised-design.md`
- in `doc/adventures/a-winter-in-carth/`: `04-adaptation.md`, `05-map.md`, `06-adventures.md`, `07-story.md`
- in `doc/adventures/a-winter-in-carth/`: `08-environment.md`, `09-builds.md`, `10-rewards.md`, `11-playtest.md`
- in `doc/adventures/a-winter-in-carth/`: `12-critique.md`, `13-changes.md`, `14-second-pass.md`
- in `doc/adventures/anthology/`: `craft-checklist.md`, `forms.md`, `sallowfield.md`, `skerrow.md`, `tallow-deep.md`
- in `doc/adventures/anthology/`: `the-fourth-act.md`, `the-kings-players.md`, `the-long-muster.md`, `the-repertory.md`
- in `doc/adventures/anthology/`: `the-wrong-boat.md`
- in `doc/adventures/banns-at-hessel/`: `00-withdrawn-critique.md`, `00-withdrawn-treatment.md`, `01-treatment.md`
- in `doc/adventures/banns-at-hessel/`: `02-critique.md`, `03-revised-design.md`, `04-adaptation.md`, `05-map.md`
- in `doc/adventures/banns-at-hessel/`: `06-adventures.md`, `07-story.md`, `08-environment.md`, `09-builds.md`
- in `doc/adventures/banns-at-hessel/`: `10-rewards.md`, `11-playtest.md`, `12-critique.md`, `13-changes.md`
- in `doc/adventures/banns-at-hessel/`: `14-second-pass.md`
- in `doc/adventures/behind-the-wainscot/`: `01-concepts.md`, `02-treatment.md`, `03-critique.md`, `04-adaptation.md`
- in `doc/adventures/behind-the-wainscot/`: `05-map.md`, `06-synopsis.md`, `07-adventures.md`, `08-builds.md`
- in `doc/adventures/behind-the-wainscot/`: `09-rewards.md`, `10-playtest.md`, `11-second-pass.md`
- `doc/adventures/candlewing/story.md`
- `doc/adventures/cleave/story.md`
- `doc/adventures/dryfleet/story.md`
- in `doc/adventures/fair-weather/`: `01-concepts.md`, `02-treatment.md`, `03-critique.md`, `04-consequences.md`
- in `doc/adventures/fair-weather/`: `05-adaptation.md`, `06-final-critique.md`, `inventory.md`, `map.md`, `matrix.md`
- in `doc/adventures/fair-weather/`: `synopsis.md`
- in `doc/adventures/gosses-company/`: `01-treatment.md`, `02-critique.md`, `03-revised-design.md`, `04-adaptation.md`
- in `doc/adventures/gosses-company/`: `05-map.md`, `06-the-week.md`, `07-the-night.md`, `08-builds.md`
- in `doc/adventures/gosses-company/`: `09-playtest.md`, `10-editorial.md`, `11-critique.md`, `12-second-pass.md`
- in `doc/adventures/half-the-hive/`: `00-concepts.md`, `01-treatment.md`, `02-editorial.md`, `03-revised-design.md`
- in `doc/adventures/half-the-hive/`: `04-adaptation.md`, `05-map.md`, `06-story.md`, `07-adventures.md`, `08-builds.md`
- in `doc/adventures/half-the-hive/`: `09-rewards.md`, `10-playtest.md`, `11-critique.md`, `12-changes.md`
- `doc/adventures/haywad/story.md`
- `doc/adventures/hexworth/story.md`
- in `doc/adventures/house-that-grows/`: `fidelity.md`, `ledger.md`
- `doc/adventures/leaven/story.md`
- `doc/adventures/leaving/story.md`
- `doc/adventures/let-one-remember/spine.md`
- in `doc/adventures/liberty-of-the-ice/`: `00-treatment.md`, `01-editorial.md`, `02-adaptation.md`, `03-map.md`
- in `doc/adventures/liberty-of-the-ice/`: `04-adventures.md`, `05-synopsis.md`, `06-builds.md`, `07-rewards.md`
- in `doc/adventures/liberty-of-the-ice/`: `08-playtests.md`, `09-critique.md`, `10-changes.md`
- in `doc/adventures/low-water/`: `00-conception-2026-10-25.md`, `01-corpus-comparison.md`
- in `doc/adventures/low-water/`: `02-implementation-strategy.md`, `03-dossier.md`, `04-revisions.md`
- in `doc/adventures/low-water/`: `05-implementation-report.md`, `06-editorial.md`, `07-second-pass.md`
- in `doc/adventures/low-water/`: `08-second-pass-built.md`, `09-critique.md`, `10-final-revision.md`, `11-act-four.md`
- `doc/adventures/lowlight/story.md`
- `doc/adventures/ombry/story.md`
- `doc/adventures/over-exall/story.md`
- in `doc/adventures/parliament-of-books/`: `00-treatment.md`, `01-editorial.md`, `02-adaptation.md`, `03-map.md`
- in `doc/adventures/parliament-of-books/`: `04-adventures.md`, `05-commonplace-and-parliament.md`, `06-builds.md`
- in `doc/adventures/parliament-of-books/`: `07-rewards.md`, `08-playtests.md`, `09-critique.md`, `10-changes.md`
- in `doc/adventures/parliament-of-books/`: `11-second-pass.md`, `12-the-stacks.md`
- in `doc/adventures/patient-star/`: `fidelity.md`, `ledger.md`
- `doc/adventures/pitchpass/story.md`
- in `doc/adventures/quittance/`: `01-design.md`, `02-review.md`, `03-engine-plan.md`, `04-critique.md`, `05-changes.md`
- in `doc/adventures/quittance/`: `AUTHOR-BRIEF.md`, `playtests/`, `quests/`
- `doc/adventures/rejoinder/story.md`
- `doc/adventures/sennow/story.md`
- `doc/adventures/seventhdark/story.md`
- `doc/adventures/skirl/story.md`
- `doc/adventures/stillhours/story.md`
- `doc/adventures/tailrace/story.md`
- in `doc/adventures/the-book-of-faces/`: `00-treatment.md`, `01-editorial.md`, `02-adaptation.md`, `03-map.md`
- in `doc/adventures/the-book-of-faces/`: `04-adventures.md`, `05-story.md`, `06-status-and-critique.md`, `AUTHORS.md`
- in `doc/adventures/the-book-of-faces/`: `notes-bard.md`, `notes-chapel.md`, `notes-cisterns.md`, `notes-counting.md`
- in `doc/adventures/the-book-of-faces/`: `notes-drip.md`, `notes-gate.md`, `notes-hill.md`, `notes-local.md`
- in `doc/adventures/the-book-of-faces/`: `notes-maskers.md`, `notes-post.md`
- in `doc/adventures/the-borrowed-bell/`: `interoperation.md`, `plot.md`
- `doc/adventures/the-eel-bell/story.md`
- `doc/adventures/the-going-bank/story.md`
- in `doc/adventures/the-grand-tour/`: `00-treatment.md`, `01-editorial.md`, `02-adaptation.md`, `03-map.md`
- in `doc/adventures/the-grand-tour/`: `04-adventures.md`, `05-story.md`, `06-environment.md`, `07-builds.md`
- in `doc/adventures/the-grand-tour/`: `08-rewards.md`, `09-playtest.md`, `10-critique.md`, `11-changes.md`
- in `doc/adventures/the-grand-tour/`: `12-second-pass.md`
- in `doc/adventures/the-long-man/`: `authoring.md`, `mismatches.md`
- in `doc/adventures/the-lull/`: `01-concepts.md`, `02-treatment.md`, `03-critique.md`, `04-adaptation.md`, `05-map.md`
- in `doc/adventures/the-lull/`: `06-synopsis.md`, `07-adventures.md`, `08-builds.md`, `09-rewards.md`, `10-playtest.md`
- in `doc/adventures/the-lull/`: `11-second-pass.md`
- in `doc/adventures/the-quiet-in-the-sky/`: `01-concepts.md`, `02-treatment.md`, `03-critique.md`
- in `doc/adventures/the-quiet-in-the-sky/`: `04-revised-design.md`, `05-map.md`, `06-synopsis.md`
- in `doc/adventures/the-quiet-in-the-sky/`: `07-small-adventures.md`, `08-builds.md`, `09-rewards-and-consequences.md`
- in `doc/adventures/the-quiet-in-the-sky/`: `10-playthroughs.md`, `11-critique.md`
- in `doc/adventures/the-third-night/`: `01-treatment.md`, `02-critique.md`, `03-revised-design.md`, `04-adaptation.md`
- in `doc/adventures/the-third-night/`: `05-the-city.md`, `06-adventures.md`, `07-builds-and-rewards.md`
- in `doc/adventures/the-third-night/`: `08-playtest.md`, `09-friction.md`, `10-critique.md`, `11-second-reading.md`
- `doc/adventures/the-warm-wall/story.md`
- `doc/adventures/theemptyseat/review.md`
- in `doc/adventures/wapshotts-circus/`: `critique.md`, `future.md`, `phase2.md`
- `doc/adventures/weatherdrove/story.md`
- `doc/adventures/wetdrusilla/story.md`
- `doc/adventures/whaleface/story.md`
- in `doc/adventures/what-tessary-owes/`: `01-treatment.md`, `02-critique.md`, `03-revised-design.md`
- in `doc/adventures/what-tessary-owes/`: `04-editorial-account.md`, `05-playability.md`, `07-integration.md`
- in `doc/adventures/what-tessary-owes/`: `08-judgment.md`, `09-literary-review.md`
- `doc/adventures/windfall/story.md`
- `doc/adventures/winnard/story.md`
- `doc/adventures/woadsel/story.md`
- in `doc/imbar/adventures/`: `book-of-faces-prose.md`, `book-of-faces.md`, `gosses-company-prose.md`
- in `doc/imbar/adventures/`: `gosses-company.md`, `half-the-hive-prose.md`, `half-the-hive.md`, `hessel-prose.md`
- in `doc/imbar/adventures/`: `hessel.md`, `hollins-prose.md`, `hollins.md`, `house-that-grows-prose.md`
- in `doc/imbar/adventures/`: `house-that-grows.md`, `let-one-remember-prose.md`, `let-one-remember.md`
- in `doc/imbar/adventures/`: `liberty-of-the-ice-prose.md`, `liberty-of-the-ice.md`, `low-water-prose.md`
- in `doc/imbar/adventures/`: `low-water.md`, `parliament-of-books-prose.md`, `parliament-of-books.md`
- in `doc/imbar/adventures/`: `patient-star-prose.md`, `patient-star.md`, `quittance-prose.md`, `quittance.md`
- in `doc/imbar/adventures/`: `skeel-prose.md`, `skeel.md`, `the-dorothea-archipelago.md`, `the-dorothea-prose.md`
- in `doc/imbar/adventures/`: `the-grand-tour-prose.md`, `the-grand-tour.md`, `the-long-man-prose.md`, `the-long-man.md`
- in `doc/imbar/adventures/`: `the-lull-prose.md`, `the-lull.md`, `the-quiet-in-the-sky-prose.md`
- in `doc/imbar/adventures/`: `the-quiet-in-the-sky.md`, `thrume-prose.md`, `thrume.md`, `what-tessary-owes-prose.md`
- in `doc/imbar/adventures/`: `what-tessary-owes.md`, `winter-in-carth-prose.md`, `winter-in-carth.md`
- in `doc/imbar/adventures/`: `wrayford-prose.md`, `wrayford.md`
