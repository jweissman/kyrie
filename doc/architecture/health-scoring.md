# Readiness by gate

health.md is generated (scripts/health/page-write.ts). Since 6 December (the owner: "readiness for a particular mission
gate, not a generic metric") it reports gates, not one blended number. Each gate is a section: its criteria, each
criterion's reading against its target, met or not, and the rows that block it. A gate's readiness is the share of its
criteria with a target that are met; the headline is readiness for M22-beta's exit, the share of its seven conditions
met. `scripts/support health --gate <id>` gives one gate's readiness and passes only where it is met.

- **M22-beta's exit** (exit-1 to exit-7): BRIEF.md §11's conditions, as scripts/health/exit.ts reads them. The play
  gate (exit-4) includes the external review's departure comparison (OR-2053): each return names a causally linked
  change in the next departure. Human acceptance is never a criterion: it is recorded apart (exit.md).
- **The language track** (language-0 to language-6) and **the platform** (layers, folder cycles, packages): declared in
  doc/architecture/mission-22-beta/gates.json, each criterion read from the register's rows or a kept baseline. A gate
  with no row filed says so, unmet.
- **Content** (the SRD, active): the handbooks' entries played faithfully or adapted, Orsino's entries executable or
  better, the fidelity census's spells; no target is set (BRIEF.md §8: SRD completeness is not beta's exit condition).

The readings below the gates are kept as they were. What follows is the retired meter of 4 December, kept for its
history.

## The retired meter (4 December)

health.md is generated (scripts/health/page-write.ts); this note says how its meter scores (scripts/health/page.ts,
OR-7493, the owner, 4 December: "this whole metric should be as objective as possible"). The headline is the mean of
the six columns read; a stale or missing reading counts for nothing either way.

- **Play:** cold play on the reference loop's rubric (its score of 100), and **Opening**, no gamebreaker in the first
  quarter hour: the golden walk and a life of each origin creation offers on s0, played thirty presses each
  (scripts/health/opening.ts), every press held to the autoplay invariants (src/autoplay/invariants.ts), each named
  by its P0/P1 class: a softlock (nothing offered outside a fight, no one standing and the game going on), an act that
  lies (told nothing), a blank row, lost state (a creature the rules forbid, a game kept and opened again that
  differs). Scored by the share of walks free of one. The owner's fun verdict is said beside the meter, not scored.
- **Trust:** parity (100 less 10 a divergence); the experience gate by the share of its measures in their bands; the
  world gate's **guards** by the share held; the Atlas by the colours offered and taken, its census's honesty the
  floor.
- **World:** the world gate's **targets**, each scored by its nearness to its goal, linearly from the reading that
  scores nothing to the goal, at most whole; the column is their mean. The goals and their sources are in
  scripts/quantity/targets.json: fights an hour at combat places (goal 2), fights an hour delving (4), aims met in
  every seed (0%), aims seen through by arriving alone (0%), first-town aims handed out (0%), Atlas colours met above
  ground in the first hour (5 of 5), moves with nothing in reach worth going to (0, from 14). Every other band or
  ratchet of scripts/quantity/measures.ts is a guard: the status quo, pass or fail.
- **Speed:** each of BRIEF.md §4's targets by its nearness (the target over the reading), averaged.
- **Defects:** a P0 open in the slice zeroes it; a P1 costs 20.
- **Breadth:** the feature map's capabilities with a representative and no P0 or P1 open against them, over all. The
  mission's exit conditions are said beside the meter, not scored.
