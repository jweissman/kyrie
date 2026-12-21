# The archive

Documents taken out of the tree because they are outdated, their still-true content carried elsewhere (the owner, 28
December 2026: "purge, prune and archive the docs pretty aggressively, as long as it's definitively outdated and the
actual info is captured _somewhere_"; and the same afternoon, "even more aggressively retiring older docs … pull out
the BLUFs, put things in order and prune massively"; and that evening, "I still feel 1m sloc markdown is excessive").
They were taken out in four passes, each kept at a git tag of the documentation as it stood before it:

    git show <tag>:<path>
    git ls-tree -r --name-only <tag> -- <folder>

A citation of an archived document is written `<path> (archived: <tag>)`, naming the tag that holds it, never as a
link. `bun scripts/doc-links.ts` (held by test/small/doc-links) checks every such citation against the list below,
under that tag's heading, and that nothing listed is still in the tree. A line names a path (a folder ends in "/" and
stands for every file under it), its groups `{a,b}` expanded as a shell expands them. Each area says
where its still-true content now lives: above all [the product bible](BIBLE.md), [AGENTS.md](../AGENTS.md), the
developer guides ([architecture](dev/architecture.md), [workflow](dev/workflow.md), [authoring](dev/authoring.md)),
the registers, the retros, and the data itself.

## The history, at `docs-archive-2026-12-28`

### The old history folder

Archived whole (2,177 files, 542 of them Markdown): past missions' briefs, logs, registers and reports (missions/,
Missions 6 to 22 alpha: their rulings in AGENTS.md and DECISIONS.md, alpha's verdict in
doc/architecture/mission-22/closeout.md, their open rows carried into the registers); recorded plays (playtests/: their
findings filed as register rows); dated reviews (reviews/: adopted findings are register rows and AGENTS.md rulings);
the activation commission (activation/: its works in data/adventures/); superseded design studies and directions
(design/, directions/: what is ruled is in DECISIONS.md and AGENTS.md); October's subsystem notes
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

- `doc/architecture/{landing,runtime-boundary-2026-12-13,ways-of-working}.md`
- `doc/architecture/mission-22/handoff-beta.md`
- `doc/architecture/mission-22/beta/{baseline-2026-12-12,commanded-lifecycle,handover-2026-12-07,handover-2026-12-15}.md`
- `doc/architecture/mission-22/beta/{incremental-frame-2026-11-27,nightly-2026-12-07,nightly-2026-12-09}.md`
- `doc/architecture/mission-22/beta/{sprint-0-baseline,sprint-2026-12-02,sprint-2026-12-10,start-seam}.md`
- `doc/architecture/mission-22/beta/state-2026-12-07-r3.md`

### Early cold-play results

The six earliest blind runs, judged in prose before the reference-loop rubric (no judge.md, so not read by
scripts/health/cold-play.ts); their findings triaged into the registers (their triage.md and audit.md filed them).

- `doc/architecture/mission-22/beta/cold/results/{2026-11-24-careful-reader-1,2026-12-02-careful-reader-1}/`
- `doc/architecture/mission-22/beta/cold/results/{2026-12-02-impatient-presser-1,2026-12-07-gold-follower-1}/`
- `doc/architecture/mission-22/beta/cold/results/{2026-12-07-impatient-presser-1,2026-12-08-wanderer-1}/`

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

- `doc/adventures/a-winter-in-carth/{01-treatment.md,02-critique.md,03-revised-design.md,04-adaptation.md,05-map.md,06-adventures.md,07-story.md}`
- `doc/adventures/a-winter-in-carth/{08-environment.md,09-builds.md,10-rewards.md,11-playtest.md,12-critique.md,13-changes.md,14-second-pass.md}`
- `doc/adventures/anthology/{craft-checklist.md,forms.md,sallowfield.md,skerrow.md,tallow-deep.md,the-fourth-act.md,the-kings-players.md,the-long-muster.md}`
- `doc/adventures/anthology/{the-repertory.md,the-wrong-boat.md}`
- `doc/adventures/banns-at-hessel/{00-withdrawn-critique.md,00-withdrawn-treatment.md,01-treatment.md,02-critique.md,03-revised-design.md,04-adaptation.md}`
- `doc/adventures/banns-at-hessel/{05-map.md,06-adventures.md,07-story.md,08-environment.md,09-builds.md,10-rewards.md,11-playtest.md,12-critique.md}`
- `doc/adventures/banns-at-hessel/{13-changes.md,14-second-pass.md}`
- `doc/adventures/behind-the-wainscot/{01-concepts.md,02-treatment.md,03-critique.md,04-adaptation.md,05-map.md,06-synopsis.md,07-adventures.md,08-builds.md,09-rewards.md,10-playtest.md,11-second-pass.md}`
- `doc/adventures/fair-weather/{01-concepts.md,02-treatment.md,03-critique.md,04-consequences.md,05-adaptation.md,06-final-critique.md,inventory.md,map.md}`
- `doc/adventures/fair-weather/{matrix.md,synopsis.md}`
- `doc/adventures/gosses-company/{01-treatment.md,02-critique.md,03-revised-design.md,04-adaptation.md,05-map.md,06-the-week.md,07-the-night.md,08-builds.md}`
- `doc/adventures/gosses-company/{09-playtest.md,10-editorial.md,11-critique.md,12-second-pass.md}`
- `doc/adventures/half-the-hive/{00-concepts.md,01-treatment.md,02-editorial.md,03-revised-design.md,04-adaptation.md,05-map.md,06-story.md,07-adventures.md}`
- `doc/adventures/half-the-hive/{08-builds.md,09-rewards.md,10-playtest.md,11-critique.md,12-changes.md}`
- `doc/adventures/let-one-remember/spine.md`
- `doc/adventures/liberty-of-the-ice/{00-treatment.md,01-editorial.md,02-adaptation.md,03-map.md,04-adventures.md,05-synopsis.md,06-builds.md,07-rewards.md}`
- `doc/adventures/liberty-of-the-ice/{08-playtests.md,09-critique.md,10-changes.md}`
- `doc/adventures/low-water/11-act-four.md`
- `doc/adventures/low-water/{00-conception-2026-10-25.md,01-corpus-comparison.md,02-implementation-strategy.md,03-dossier.md,04-revisions.md}`
- `doc/adventures/low-water/{05-implementation-report.md,06-editorial.md,07-second-pass.md,08-second-pass-built.md,09-critique.md,10-final-revision.md}`
- `doc/adventures/parliament-of-books/{00-treatment.md,01-editorial.md,02-adaptation.md,03-map.md,04-adventures.md,05-commonplace-and-parliament.md}`
- `doc/adventures/parliament-of-books/{06-builds.md,07-rewards.md,08-playtests.md,09-critique.md,10-changes.md,11-second-pass.md,12-the-stacks.md}`
- `doc/adventures/quittance/{01-design.md,02-review.md,03-engine-plan.md,04-critique.md,05-changes.md,AUTHOR-BRIEF.md,playtests/,quests/}`
- `doc/adventures/the-book-of-faces/{00-treatment.md,01-editorial.md,02-adaptation.md,03-map.md,04-adventures.md,05-story.md,06-status-and-critique.md}`
- `doc/adventures/the-book-of-faces/{AUTHORS.md,notes-bard.md,notes-chapel.md,notes-cisterns.md,notes-counting.md,notes-drip.md,notes-gate.md,notes-hill.md}`
- `doc/adventures/the-book-of-faces/{notes-local.md,notes-maskers.md,notes-post.md}`
- `doc/adventures/the-borrowed-bell/{interoperation.md,plot.md}`
- `doc/adventures/the-grand-tour/{00-treatment.md,01-editorial.md,02-adaptation.md,03-map.md,04-adventures.md,05-story.md,06-environment.md,07-builds.md}`
- `doc/adventures/the-grand-tour/{08-rewards.md,09-playtest.md,10-critique.md,11-changes.md,12-second-pass.md}`
- `doc/adventures/the-long-man/{authoring.md,mismatches.md}`
- `doc/adventures/the-lull/{01-concepts.md,02-treatment.md,03-critique.md,04-adaptation.md,05-map.md,06-synopsis.md,07-adventures.md,08-builds.md,09-rewards.md,10-playtest.md,11-second-pass.md}`
- `doc/adventures/the-quiet-in-the-sky/{01-concepts.md,02-treatment.md,03-critique.md,04-revised-design.md,05-map.md,06-synopsis.md,07-small-adventures.md}`
- `doc/adventures/the-quiet-in-the-sky/{08-builds.md,09-rewards-and-consequences.md,10-playthroughs.md,11-critique.md}`
- `doc/adventures/the-third-night/{01-treatment.md,02-critique.md,03-revised-design.md,04-adaptation.md,05-the-city.md,06-adventures.md}`
- `doc/adventures/the-third-night/{07-builds-and-rewards.md,08-playtest.md,09-friction.md,10-critique.md,11-second-reading.md}`
- `doc/adventures/theemptyseat/review.md`
- `doc/adventures/wapshotts-circus/{critique.md,future.md,phase2.md}`
- `doc/adventures/what-tessary-owes/{01-treatment.md,02-critique.md,03-revised-design.md,04-editorial-account.md,05-playability.md,07-integration.md}`
- `doc/adventures/what-tessary-owes/{08-judgment.md,09-literary-review.md}`
- `doc/adventures/{candlewing,cleave,dryfleet,haywad,hexworth,leaven,leaving,lowlight,ombry,over-exall,pitchpass,rejoinder,sennow,seventhdark,skirl}/story.md`
- `doc/adventures/{fine-comb-depth-2026-12-11.md,fine-comb-friction-2026-12-11.md,phase-ii-plan.md,repertoire-2026-10-26.md,repertoire-2026-11-03.md}`
- `doc/adventures/{house-that-grows,patient-star}/{fidelity.md,ledger.md}`
- `doc/adventures/{stillhours,tailrace,the-eel-bell,the-going-bank,the-warm-wall,weatherdrove,wetdrusilla,whaleface,windfall,winnard,woadsel}/story.md`
- `doc/imbar/adventures/{book-of-faces-prose.md,book-of-faces.md,gosses-company-prose.md,gosses-company.md,half-the-hive-prose.md,half-the-hive.md}`
- `doc/imbar/adventures/{hessel-prose.md,hessel.md,hollins-prose.md,hollins.md,house-that-grows-prose.md,house-that-grows.md,let-one-remember-prose.md}`
- `doc/imbar/adventures/{let-one-remember.md,liberty-of-the-ice-prose.md,liberty-of-the-ice.md,low-water-prose.md,low-water.md,parliament-of-books-prose.md}`
- `doc/imbar/adventures/{parliament-of-books.md,patient-star-prose.md,patient-star.md,quittance-prose.md,quittance.md,skeel-prose.md,skeel.md}`
- `doc/imbar/adventures/{the-dorothea-archipelago.md,the-dorothea-prose.md,the-grand-tour-prose.md,the-grand-tour.md,the-long-man-prose.md,the-long-man.md}`
- `doc/imbar/adventures/{the-lull-prose.md,the-lull.md,the-quiet-in-the-sky-prose.md,the-quiet-in-the-sky.md,thrume-prose.md,thrume.md}`
- `doc/imbar/adventures/{what-tessary-owes-prose.md,what-tessary-owes.md,winter-in-carth-prose.md,winter-in-carth.md,wrayford-prose.md,wrayford.md}`

### Cold plays' logs, reports and transcripts

What code reads stayed: every judged round's judge.md and about.txt (scripts/health/cold-play.ts), the v3 rounds'
turns.txt and window.json (scripts/health/played.ts), the briefs, and the kept walks mission-22/cold/*-lines.txt that
specs replay. The findings were triaged into the registers; cold play as it is run now: doc/dev/workflow.md §7.

- `doc/architecture/mission-22/beta/cold/README.md`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-careful-reader-shapes-suviduba/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-careful-reader-shapes-tafofuwe/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-careful-reader-shapes-taloruwa/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-careful-reader-shapes2-gemobegi/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-careful-reader-shapes2-heduduha/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-careful-reader-shapes2-tafofuwe/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-gold-ignorer-shapes-suviduba/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-gold-ignorer-shapes-tafofuwe/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-gold-ignorer-shapes-taloruwa/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-gold-ignorer-shapes2-gemobegi/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-gold-ignorer-shapes2-heduduha/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-gold-ignorer-shapes2-tafofuwe/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-impatient-presser-knot/{lines.txt,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-impatient-presser-shapes-suviduba/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-impatient-presser-shapes-tafofuwe/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-impatient-presser-shapes-taloruwa/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-impatient-presser-shapes2-gemobegi/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-impatient-presser-shapes2-heduduha/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/2026-12-19-impatient-presser-shapes2-tafofuwe/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/{2026-12-19-careful-reader-hole,2026-12-19-careful-reader-mended}/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/{2026-12-19-careful-reader-knot,2026-12-19-gold-ignorer-knot}/{lines.txt,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/{2026-12-19-gold-ignorer-hole,2026-12-19-gold-ignorer-mended}/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/{2026-12-19-impatient-presser-hole,2026-12-19-impatient-presser-mended}/{lines.txt,log.md,report.md,turns.txt}`
- `doc/architecture/mission-22/beta/cold/results/{2026-12-24-careful-reader-v3-1,2026-12-24-careful-reader-v3-2}/{log.md,report.md}`
- `doc/architecture/mission-22/beta/cold/results/{2026-12-25-careful-reader-v3-3,2026-12-26-careful-reader-v3-4}/{log.md,report.md}`
- `doc/architecture/mission-22/beta/cold/results/{2026-12-26-careful-reader-v3-5,2026-12-26-careful-reader-v3-6}/{log.md,report.md}`
- `doc/architecture/mission-22/beta/cold/results/{2026-12-26-careful-reader-v3-7,2026-12-26-impatient-presser-v3-1}/{log.md,report.md}`
- `doc/architecture/mission-22/beta/cold/results/{2026-12-26-impatient-presser-v3-2,2026-12-26-impatient-presser-v3-3}/{log.md,report.md}`
- `doc/architecture/mission-22/cold/{cold-2-log.md,cold-2-report.md,cold-3-log.md,cold-3-report.md,cold-4-log.md,cold-4-report.md,cold-5-log.md}`
- `doc/architecture/mission-22/cold/{cold-5-report.md,cold-6-log.md,cold-6-report.md,cold-7-log.md,cold-7-report.md,cold-8-log.md,cold-9-log.md}`
- `doc/architecture/mission-22/cold/{cold-9-report.md,cold-9-triage.md}`

### Mission 21's record and alpha's notes

Mission 21's terminal and laboratory walks, its rules notes and its pins, and Mission 22 alpha's briefs, reviews and
studies. Alpha's verdict is doc/architecture/mission-22/closeout.md (kept), the rulings AGENTS.md, the open rows the
registers; the SRD reports generated into mission-21/rules/ are not archived. The walks' writers
(scripts/terminal-walks.ts, terminal-matrix.ts, experience-matrix.ts, capstones.ts, test/support/ui-discovery.ts) now
write under out/.

- `doc/architecture/mission-21/rules/{common-names.md,engine-pressure.md,magic-missile.md,placements.md,proof-slices.md,recovery.md,srd-invariants.md}`
- `doc/architecture/mission-21/{button-data.json,capstones.md,laboratory/,order-independent-generation.md,terminal/,verb-pins.md}`
- `doc/architecture/mission-22/{adventure-structure-brief.md,boredom-census.md,boundary-brief.md,career-brief.md,career-phase1.md,feature-pins-brief.md}`
- `doc/architecture/mission-22/{generated-ir.md,indicator-appendix.md,maturity-track.md,onboarding-diagnosis.md,review-071f20dd.md,review-43697c8a.md}`
- `doc/architecture/mission-22/{review-e729.md,semantic-tracing.md,srd-proving-cases.md}`

### Beta's dated studies, plans and reviews

Spikes, plans, audits, maturity notes, reviews and round notes of beta. Where they lead now: BRIEF.md, the retros
(retro-2026-12-07.md, retro-2026-12-16.md, retro-2026-12-28.md), architecture-synthesis-2026-12-28.md,
register-sweep-2026-12-28.md and platform-separation.md (all kept), [the bible](BIBLE.md) §6, §8 and §9,
doc/dev/architecture.md and doc/dev/workflow.md, and their rows in the registers.

- `doc/architecture/mission-22/beta/typed-vocabulary.md`
- `doc/architecture/mission-22/beta/{act-cost-profile.md,archaeology-reconciliation.md,authoring-exercise-2026-12-18.md,cache-spike.md}`
- `doc/architecture/mission-22/beta/{canon-ports.md,closure-r4.md,combat-audit-2026-12-26.md,copilot-brief.md,delta-evaluator-2026-12-04.md}`
- `doc/architecture/mission-22/beta/{design-people-in-kyr.md,drawing-taken-up-2026-12-10.md,drawing-taken-up-measured-2026-12-10.md,engine-focus.md}`
- `doc/architecture/mission-22/beta/{execution-plan.md,exit-path.md,fight-budget.md,finds-r5.md,fun-friday-review.md,generated-kyr-census.md}`
- `doc/architecture/mission-22/beta/{haystack-v0.3.1-adoption.md,hexes-on-approach.md,horizons-plan.md,inner-loop-2026-12-12.md}`
- `doc/architecture/mission-22/beta/{install-projection-2026-12-10.md,journey-parts-2026-12-10.md,language-gates.md,language-path-2026-12-14.md}`
- `doc/architecture/mission-22/beta/{language-unblock-2026-12-13.md,lazy-provinces.md,maturity-order-2026-12-19.md}`
- `doc/architecture/mission-22/beta/{maturity-status-2026-12-18.md,memory-2026-11-27.md,one-effect-sentence-spike.md}`
- `doc/architecture/mission-22/beta/{orthogonal-extraction-consolidation-plan.md,outcome-cost-study.md,owner-direction-2026-11-23.md,planning-instruments.md}`
- `doc/architecture/mission-22/beta/{ply-as-it-stands-2026-12-18.md,ply-framework-2026-12-14.md,preparation-report.md,presenter-graph-2026-12-15.md}`
- `doc/architecture/mission-22/beta/{query-cache-inventory.md,query-research.md,r4.md,ratchet-census-2026-12-10.md,reach.md,retention-2026-11-28.md}`
- `doc/architecture/mission-22/beta/{retro-platform-2026-11-27.md,review-2026-11-28-middle.md,review-2026-11-28-questions.md,rulings-2026-11-24.md}`
- `doc/architecture/mission-22/beta/{shared-validation-2026-12-13.md,spells-orsino.md,srd-alignment-feedback-2026-12-12.md,srd-alignment-plan-2026-12-09.md}`
- `doc/architecture/mission-22/beta/{start-cost-spike.md,threads-2026-12-09.md,tracks.md,turn-breadth-2026-12-14.md,turn-profile-2026-11-26.md}`

### Design directions, studies and proposals

The owner's dated directions as written up, studies, proposals, playtests, teleplays and design sheets of November and
December. Their bottom lines are [the bible](BIBLE.md) §3–5; what is ruled is AGENTS.md and DECISIONS.md, the
doctrine doc/design/DOCTRINE.md, the vision VISION.md and menu-items.md (kept, with the directions AGENTS.md cites);
what is asked is a wanted scenario in doc/features/. The owner's own words are in mission-22/beta/asks/.

- `doc/design/{AESTHETICS.md,ATLAS.md,GRAMMAR.md,README.md,adventures-bind.md,adventures-one-country-1201.md,arcana-2026-11-29.md,arcana-faces-2026-11-29.png}`
- `doc/design/{arcana-sheet-2026-11-29-1280x800.png,arcana-sheet-2026-11-29-390x844.png,arcane-paths-2026-12-12.md,assessment-2026-12-09-campaign-structure.md}`
- `doc/design/{caster-sets-2026-12-12.md,character-page-2026-12-11.md,character-page.md,cold-play-2026-11-25.md,cold-play-2026-11-25/}`
- `doc/design/{combination-algebra-2026-12-12.md,conditions-2026-12-12.md,conversation-and-combat.md,direction-2026-11-26-ability-wishlist.md}`
- `doc/design/{direction-2026-11-26-tethys.md,direction-2026-11-26-transformations.md,direction-2026-11-28-intervention-matrix.md}`
- `doc/design/{direction-2026-11-28-openings.md,direction-2026-11-28-peoples.md,direction-2026-11-28-sagas.md,direction-2026-11-28-spectrum.md}`
- `doc/design/{direction-2026-11-28-story-shapes.md,direction-2026-11-29-anchors.md,direction-2026-11-29-arcana.md,direction-2026-11-29-combat.md}`
- `doc/design/{direction-2026-11-29-concept-algebra.md,direction-2026-11-29-emblems.md,direction-2026-11-29-negative-space.md,direction-2026-11-29-senses.md}`
- `doc/design/{direction-2026-11-29-standing.md,direction-2026-12-01-authoring.md,direction-2026-12-01-perks.md,direction-2026-12-02-grammar.md}`
- `doc/design/{direction-2026-12-03-scene-flow.md,direction-2026-12-05-five-colours.md,direction-2026-12-06-contested.md,directions-2026-11-19.md}`
- `doc/design/{economy-1201.md,encyclopedia-architecture.md,encyclopedia-depth-2026-12-09.md,feats-2026-12-12.md,first-hour-beats.md}`
- `doc/design/{focus-activity-engagement.md,four-controls.md,frame-leverage-2026-12-12.md,fun-fridays.md,golden-thread.md,kyrie-front-door-2026-12-12.md}`
- `doc/design/{lights-2026-12-12.md,menu-placement.md,note-2026-11-29-world-names.md,notes-2026-11-27-book-and-charms.md,openings-voice-2026-12-12.md}`
- `doc/design/{oubliette-situation-2026-12-12.md,persona-form.md,playtest-2026-11-24.md,playtest-2026-11-25.md,pleasant.md,product-critical-path-2026-12-15.md}`
- `doc/design/{proposal-2026-12-08-combat.md,proposal-2026-12-08-openings.md,proposal-2026-12-09-living-hex.md,proposal-2026-12-09-script-dialect.md}`
- `doc/design/{research-2026-12-14-light-sound.md,research-abilities-and-the-world-2026-11-26.md,scene-fivefold-2026-12-12.md,sonic-2026-12-12.md}`
- `doc/design/{spectrum-atmosphere-2026-11-29.md,spectrum-lessons-2026-11-29.md,study-2026-11-29-procgen-lineage.md,teleplays/,ten-star-ideas.md}`
- `doc/design/{tethys-mode-2026-12-14.md,worked-example-2026-12-10-fading-hero.md,worldbuilding-record.md}`

### Kyr's design notes and reviews

The language's directions, designs and dated reviews. The language as it is: [the bible](BIBLE.md) §7,
packages/kyr-lang/doc/manual/ and reference/ (kept); its open work in the registers. The corpus anatomy
(reviews/2026-12-01-corpus-anatomy.md) stays: test/small/kyr-corpus-census reads it.

- `packages/kyr-lang/doc/design/`
- `packages/kyr-lang/doc/reviews/{2026-10-30-if-fitness-and-affordances.md,2026-11-19-authorability.md,2026-11-29-the-little-language.md}`
- `packages/kyr-lang/doc/reviews/{2026-12-08-one-transition-algebra-code-review.md,kyr-lang-consolidated-audit-and-resolutions-2026-12-02.md}`
- `packages/kyr-lang/doc/reviews/{kyr-lang-initial-code-impressions-2026-12-02.md,kyr-lang-language-research-cycle-2026-12-02.md}`

### Imbar's notes

The Imbar pass's audit, history, reviews, treatments, workbook, engine spec, hand-off, playtests and patches. The canon
is its data (data/imbar/); its series bible stays at doc/imbar/14-bible.md (the ruling adventures were revised against,
cited by a feature file and specs) and its friction at doc/imbar/friction.md; its findings were filed as rows.

- `doc/imbar/{00-README.md,01-audit.md,02-history.md,03-editorial-review.md,04-authorability.md,05-dossiers.md,06-workbook.md,07-voyage.md}`
- `doc/imbar/{08-treatment-the-slack.md,09-the-slack-as-adventure.md,10-exchange.md,11-technical-report.md,12-relationships.md,13-critique-and-status.md}`
- `doc/imbar/{15-lore-ledger.md,16-critical-review.md,17-the-ring.md,18-engine-spec.md,19-sea-region.md,20-handoff.md,calling-portability.md,companies.md}`
- `doc/imbar/{diffs/,playtests/}`

### Architecture notes superseded

Each superseded by a guide or a register.

- `doc/architecture/defects-by-cause-2026-11-25.md`: the buglist and doc/architecture/register-kinds.json (each row's kind and blocker)
- `doc/architecture/performance.md`: doc/dev/architecture.md §2.4 and §5, AGENTS.md's Performance, today's numbers in doc/architecture/health.json
- `doc/architecture/ratchet-migration-review.md`: doc/dev/workflow.md §4 (the ratchet ledger)
- `doc/architecture/reviews/arch-insights.md`: doc/dev/architecture.md, architecture-synthesis-2026-12-28.md, AGENTS.md's architecture rulings
- `doc/architecture/reviews/opportunity-architecture-2026-11-19.md`: doc/dev/architecture.md §4 (the projection), AGENTS.md's architecture rulings

### Reviews, cold-play method and authoring notes superseded

Read by no code, and superseded by a developer guide. Kept: doc/reviews/corpus-review-2026-11.md
(scripts/health/exit.ts), doc/cold-play/rubric.md and rounds/ (scripts/health/cold-play.ts, judge.sh),
doc/authoring/checklist.md (bin/kyrie verify and new) and doc/authoring/plain-prose.md (the rules the prose lint's data
and doc/dev/authoring.md §8 name as their source).

- `doc/authoring/README.md`: doc/dev/authoring.md (its appendix lists this trail as superseded)
- `doc/authoring/friction.md`: doc/dev/authoring.md §5 (the stale forms to avoid)
- `doc/authoring/narrative.md`: doc/dev/authoring.md §6 and §8
- `doc/authoring/narratology.md`: doc/dev/authoring.md §8 (voice and prose)
- `doc/authoring/prose-comparison.md`: doc/dev/authoring.md §8 (voice and prose)
- `doc/authoring/script-dialect.md`: doc/dev/authoring.md §4 (the scene script dialect)
- `doc/cold-play/calibration-2026-11-28.md`: doc/dev/workflow.md §7 (cold play)
- `doc/cold-play/calibration/2026-12-09-owner.md`: doc/dev/workflow.md §7 (cold play); the owner's verdicts in doc/architecture/owner-verdicts.jsonl
- `doc/cold-play/regimen.md`: doc/dev/workflow.md §7 (cold play) and the briefs in mission-22/beta/cold/briefs/
- `doc/reviews/2026-12-08-open-ended-playthrough.md`: a dated review; its findings filed as register rows
- `doc/reviews/conflict-economy-boredom-stimulation.md`: a dated review; its findings filed as register rows and wanted scenarios
- `doc/reviews/high-fantasy-chronicle-2026-11-28.md`: a dated review; its findings filed as register rows

## The compaction, at `docs-compact-2026-12-28`

The register's closed history, the adventures' notes, the cold rounds' prose, beta's leftover folders and data's
working notes, taken out the same evening. What code reads stayed, or was kept in place as what it reads.

### The record in full

The register as it was compiled from 11 November (its sections, sources and compiling notes) and its archive of proved
rows. Every row of theirs, and every closed or duplicate row of the buglist (630 of its 1,115), is one line of
[the record](architecture/record.md) now: its id, its words to twelve, its state and date with its proof spec or where
it went, its priority and its capability, read by the registers' readers as it was (doc/architecture/registers.md).
The buglist's closed rows in full are in doc/architecture/bugs.md at this tag; the buglist kept its live rows.

- `doc/architecture/{open-register,register-archive}.md`

### The adventures' folders

Each adventure's README.md and friction.md (and the anthology's and the Quittance's friction notes, the story shapes of
28 November). Their friction was carried into the registers at integration (AGENTS.md: an adventure branch brings its
friction.md, and integrating it files what it found); each adventure is its data (data/adventures/, data/goings-on/);
the shapes are the situations' modules (data/situations/), whose "about" names them; how stories are made now is
[the bible](BIBLE.md) §5 and doc/dev/authoring.md. scripts/corpus-ledger.ts no longer has a friction column.
doc/adventures/README.md stays, saying where a branch's friction goes.

- `doc/adventures/{a-winter-in-carth,anthology,banns-at-hessel,behind-the-wainscot,candlewing,cleave,dryfleet}/`
- `doc/adventures/{fair-weather,glassfall,gosses-company,half-the-hive,haywad,hexworth,house-that-grows,latethunder}/`
- `doc/adventures/{leaven,leaving,let-one-remember,liberty-of-the-ice,long-campaign,low-water,lowlight,ombry}/`
- `doc/adventures/{over-exall,parliament-of-books,patient-star,pitchpass,quittance,rejoinder,ridgerace,sennow}/`
- `doc/adventures/{seventhdark,skirl,stillhours,tailrace,the-book-of-faces,the-borrowed-bell,the-eel-bell}/`
- `doc/adventures/{the-going-bank,the-grand-tour,the-long-man,the-lull,the-quiet-in-the-sky,the-third-night}/`
- `doc/adventures/{the-warm-wall,theemptyseat,thrume,wapshotts-circus,weatherdrove,wetdrusilla,whaleface}/`
- `doc/adventures/{what-tessary-owes,windfall,winnard,woadsel}/`
- `doc/adventures/shapes-2026-11-28.md`

### Cold rounds' prose

The kept rounds' prompts, reports and logs (their JSON round keeps its scores, its rubric and its evidence that is not
prose: the lines played and the transcript). Each judged round's judge.md under mission-22/beta/cold/results/ is kept
in place as what scripts/health/cold-play.ts and played.ts read (its FAILED RUN mark, its findings by title, its scores
and its total); its reasons in full are at this tag.

- `doc/cold-play/rounds/2026-11-28-{aim-follower,aim-follower-f6,careful-reader,careful-reader-e5}/{prompt,report}.md`
- `doc/cold-play/rounds/2026-11-28-{impatient-presser,wanderer}/{prompt,report}.md`
- `doc/cold-play/rounds/2026-11-29-{aim-follower,careful-reader}/{prompt,report}.md`
- `doc/cold-play/rounds/2026-12-05-careful-reader/{log,prompt,report}.md`

### Mission 22's and the architecture's leftover folders

Dated audits, spikes, perf notes, reviews, recordings and studies that no code reads, and the recorded runs of the
journey reader (its README stays, and the tool writes a run where it is told). Where
they lead now: doc/dev/architecture.md (performance §5, the projection §4), [the bible](BIBLE.md) §6–8, AGENTS.md's
Performance and the experience gate's numbers (doc/architecture/health.json), and their rows in the registers. Kept:
mission-22/golden/ and s3-0's lines (specs replay them), the review tool's runs (review/drove-opening, s3-0/mage and
warrior: scripts/kyr-names.ts reads their replays' names), world/ (the strategic atlas's definition, data/imbar/atlas.json
names it), beta/workbench/ (scripts/health/exit.ts reads it) and rca/escapes.json (test/escape-walks reads it).

- `doc/architecture/{audits,mission-23,reviews}/`
- `doc/architecture/mission-22/{audit,identity,perf,recordings,sites,variety-study}/`
- `doc/architecture/mission-22/journey-reader/iscoed-drove/`
- `doc/architecture/rca/2026-11-30-ambiguous-command.md`

### Data's working notes

The adventures' NOTES.md and friction notes, the Empty Seat's design chapters and the Walk of the Milestones' working
document; each module is its data, and its manifest says what it is. The Empty Seat's NOTES.md keeps the Act III sketch
alone, which test/small/succession-witnesses reads.

- `data/adventures/{borrowedbell,candlewing,cleave,dryfleet,eelbell,glassfall,goingbank,haywad,hexworth}/NOTES.md`
- `data/adventures/{latethunder,leaven,leaving,lowlight,ombry,overexall,pitchpass,rejoinder,ridgerace,romance}/NOTES.md`
- `data/adventures/{sennow,seventhdark,skirl,stillhours,tailrace,weatherdrove,wetdrusilla,whaleface,windfall}/NOTES.md`
- `data/adventures/{winnard,woadsel}/NOTES.md`
- `data/adventures/{eelbell,romance}/friction.md`
- `data/goings-on/theemptyseat/{ACT-IV,HIGH-CITY,MATHEMATICAL-WORLD}.md`
- `data/situations/walk/walk.md`

## The decisions register, at `docs-decisions-2026-12-28`

The owner's standing rulings gathered into one numbered register, [DECISIONS.md](DECISIONS.md) (the owner, 28
December: "items put into an ADR register or similar"; "let's just try to close out the docs improvements cleanly").

### The ledger of directions

doc/design/DIRECTION.md, last fed on 7 December: each of its items is now a DECISIONS.md entry, active, next or held as
it stood, and those the asks of 15–28 December overtook marked superseded or done.

- `doc/design/DIRECTION.md`

### The owner's asks before 21 December

151 asks of 2–20 December and the audit and sweep of 7 December, each distilled into DECISIONS.md, whose entries
cite them in this form; the rows they became are in the registers. The asks of 21 December on stay in the tree until
their revision closes.

- `doc/architecture/mission-22/beta/asks/2026-12-02-{adversarial-dreamer,ethics-of-magic,housekeeping,ontology,pacing-targets}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-03-scene-treasure.md`
- `doc/architecture/mission-22/beta/asks/2026-12-04-{names-languages,play-server,werewolf-guard}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-05-{asperity,encyclopedia,five-colours,fragile-callings,mercy,perks-and-feats}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-06-{bots,callings-fade,common-names,contested-opening,conversation-renewal,creation-and-title,dark-glass,desktop-contact-sheets,found-family-home,glyphs-and-query,gold-misleads,mission-folders,morrow,news-and-record,opening-orchestrated,oubliette-gaps,play-log,renderer-per-world,small-first-settlement,standing,start-time,studio-stab-embers,terminal-arrow,terminal-play,things-explained,town-encounters,walkers-hang,westernesse-radio}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-07-{combat-and-build,maturity-path,pages-and-options,r3-brief,retinues-and-procgen,teaching-kyr}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-08-{creative-director,critical-path-review,encyclopedia-browse,language-and-scripts,play-notes,three-streams}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-09-{batching,campaign-structure-2,campaign-structure,consequences,critical-path-review-2,emblem-order,living-hex,loose-not-a-game,low-hanging,morning-play-and-review,ratchets,rubric,script-dialect}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-10-{casters,character-page,glass-glossary-annals,kyr-formal-analysis,mystic-feat,passive-patterns,wizard-paths}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-11-{character-page-review,resting-scene}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-12-{arcane-prestige,caster-sets,combination-algebra,conditions-sonic,feats,kyrie-namespace,light-and-encyclopedia,lights-glares-candles,lights,one-helper,openings-voice,oubliette-situation,oubliette,playtest-night-2,playtest-night,rail-and-composition,scene-fivefold,tracks-and-review,voice-and-generativity}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-13-{coins-rest-combat-options,contact-sheets-review-journey,encyclopedia,oubliette-sense,playtest-evening,playtest-morning,priest-plates-simplicity,prose-mouthfeel-and-overnight,rail-and-sheet,ratchet-zero,runtime-isolation,tv-portraits,way-back-gold-encyclopedia}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-14-{adventures-present,cqs-switches,encyclopedia-navigation,external-review,game-feel,generated-world,hologram-mage,less-a-turn,lookbook-mwes,one-world-simplicity,perf-kyr-platform,perf-pins-intentions,prose-volume}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-15-{architecture-review-3,atlas-attributes,encyclopedia-browse,indicators-housekeeping,instruments-cosmopolite-hs,mystic-monk,pages-creatures-compactification,playtest-evening,playtest-night,standings-tethys-economy,tethys-company-rail,tethys-paintings-readiness,tethys-roster}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-16-{playtest-rows-aside-focus,two-kernels}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-17-{architecture-review-4,cleanse-title,playtest-title-tethys,reduction-and-kyr-cli,ui-review}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-18-{packages-and-inner-loop,performance-direction,playtest-night}.md`
- `doc/architecture/mission-22/beta/asks/2026-12-19-{architecture-reframe,opening-variation-economy,play-night,three-streams-always}.md`
- `doc/architecture/mission-22/beta/asks/{audit,swept}-2026-12-07.md`
