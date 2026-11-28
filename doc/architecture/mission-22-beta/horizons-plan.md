# Horizons: one plan for deferred generation, cheap specs and what a character is told

**28 November, the lead**, at the owner's request for "a more solid plan for horizons/deferred generation". It joins
three threads that had been worked apart:

- lazy provinces and placements (lazy-provinces.md, SP-02);
- spec horizons (BX-02, OR-407);
- the knowledge door (OR-527, the Atlas epistemology census of 28 November).

All three answer one question: **what must exist now?** A start, a spec and a frame should each pay only for what
their horizon reaches.

## Where each stands (measured 27–28 November)

| Horizon | Now | Evidence |
|---|---|---|
| A spec's | 112 spec files start a tiny world on the rule packages they declare; 176 still on the whole shared rules | test/small/spec-horizons (24 → 112 on the night of 27 November) |
| A world's provinces | lazy since Mission 18: a province costs nothing at a start, 0.9–2.0 s and 4–20 MB when first reached | Frontier.province, Frontier.expand |
| A world's placements | lazy, how every client begins (stage 2, 29 November): thirteen stories marked lazy, ten held back on s0, their people caught up by their planner; a start 4.99 s eager → 3.81–4.11 s in the same rounds | lazy-provinces.md, test/lazy-placements, test/lazy-placements-s0 |
| A world's hexes | eager: 88–95% of a world's places and creatures lie outside the start hex (s0: 44 of 873 places, 46 of 604 creatures in it) | the lead's census of 27 November |
| A character's knowledge | a witness per mark (Attest); the census of what each coloured claim is justified by is under way | atlas-1128 |

The start of a fresh world is 4.9 s on s0 (templates as values, 28 November), of which composing the world is about
3.1 s and drawing the country about 1.6 s. The owner asks for a world started in about a second, and the health meter
will count each second beyond it.

## The invariants (each held already, or the first step below)

1. **Draws keyed by identity, never by order** (OR-418, OR-1745 closed). Still open: OR-1820, where a country's works'
   names and sittings depend on which countries were reached first. A deferred thing must be drawn the same whenever it
   is drawn.
2. **A deferral is invisible to play.** At every step where something deferred is installed, the world equals the eager
   world. The proof: test/lazy-placements, a fragment on the push lane; test/lazy-placements-s0, in the canary.
3. **An install is a recorded event,** replayed at its step, so that saves, replays and kept traces agree.
4. **Nothing deferred speaks before it exists.** A rumour may name a deferred story's people (StoryCasts names them
   ahead), but no rule of a deferred module may be heard where the company is not (OR-1821).
5. **What is shown is what the character is justified in knowing** (the knowledge door). Deferral and knowledge are
   one boundary seen from two sides: what is not yet generated cannot be known, and what is known must be generated.

## The stages, each landing alone, measured

| Stage | What | Unblocks | Acceptance |
|---|---|---|---|
| 1 | **OR-1821: anchor the far stories' words.** Every rule that speaks wherever the company is gets `at`, `near` or `within` its own places, or waits on the company. kyr lint's "advice everywhere" is already the census of these lines (the nightly-1128 builder is anchoring the campaigns' share). | marking the large stories lazy (the circus, the howe, the arcology, the walk, the keep) | lint's advice-everywhere count at zero for the first country; with ten stories marked lazy, start 4.1 → about 2.5 s, eager-equal at every install |
| 2 | **OR-1822: catch-up for actors, and lazy on by default.** Actors with goals are caught up by their planner over the watches waited, or placed where their routines put them. A place revealed by an instrument installs its placement. The web host and creation set `lazy`. | the default flag; every client paying the lazy cost | `KYRIE_LAZY_PLACEMENTS` removed; the canary's s0 proof over 0, 30, 100 and 200 hours; the browser start measured |
| 3 | **OR-1820: works and sittings drawn by identity.** | any order of approach | the beyond-either-order spec extended to works and sittings |
| 4 | **Hexes generated on approach.** The region writers emit per-hex modules (as values: AX-04, OR-1900), and the start installs only the hexes within reach, the rest pending as placements are. A hex's needs are read from the symbol table's declared reads (OR-1370, OR-1371): which declarations a hex's modules read, so that nothing it needs is missing. | the bulk of a world's cost: 88–95% of its places and creatures | start ≤ 1.5 s on s0 and a1, peak RSS and heap kept halved, eager-equal at every hex installed |
| 5 | **A world that goes on.** Unvisited hexes keep a clock, not a simulation, and are caught up to the moment they are met (procgen programme 6). | offscreen life, renewal at scale | an absence of N days changes the town by named rules, identical across a save and resume |
| — | **Specs on the same footing,** throughout. Every stage's fragment proof runs on a declared horizon, and the whole-rules count falls toward zero for the push lane. | tests run from several agents at once, and wider bun parallelism (a worker's memory is mostly the worlds it starts) | spec-horizons' rules count ratcheted down each week; the push lane's peak per worker under 1 GB |

**Stage 1, as it landed (28 November, horizons-1128).** One census, CampaignTick.heardAnywhere, read by kyr lint's
"advice everywhere" and by PendingPlacements.unfit alike; on s0 at zero (245 lines before; the stories' and kits' own
anchored where they are heard, the region's by their templates). The circus, the howe, the arcology, the walk, the keep
and the factors are marked lazy beside the four; s0 holds back nine (the circus is near the first town). Extending the
fragment proof found that a story taken up by the very command that enters it lost what it said in that watch, and
that its catch-up read the company where it stands now in watches it had been elsewhere (OR-2120, mended: those rules
that stand the company somewhere wait for the last watch, and what it says is told with the command). The start fell
less than the plan hoped: interleaved, a lazy start 4.74 → 4.29 s (composing the world 2.83 → 2.36 s), not 2.5 s. What
is left is the country itself, drawn (1.6 s) and composed (2.4 s): stage 4's, and OR-23 waits on stages 2 and 4. The
remaining census on a1 is OR-2121; a sharper reading of "waits on the company" is OR-2122.

**Stage 2, as it landed (29 November, horizons2-1129).** A placement taken up late is caught up with its people:
CampaignTick.caughtUp runs its own actors through every watch it waited, by their planner, before its rules, and what
they did comes of it in the watch (Consequences: struck, handed, made whole, slain), each watch at its own elapsed. So
PendingPlacements.unfit refuses only a story whose people's goals ask after the company, and the brood (Garth burns the
hollow out offscreen), the den and the drover are marked lazy. A place an earned instrument shows (a leadsTo fact
witnessed from a height or read in something) takes its placement up as nearing does. `KYRIE_LAZY_PLACEMENTS` is gone:
the terminal and the page's drawn starts begin lazily, kept in the transcript (Drawn.lazy), so a transcript kept before
replays eagerly. test/lazy-placements-s0 holds two hundred hours at the first inn equal step by step, and every held
placement equal to eager taken up at 0, 30, 100 and 200 hours (at 200 the howe's levy had differed until the catch-up
ran what its rules strike); the golden walk is byte-identical lazy and eager. Two defects found on the way: a held
placement's paths kept the machine's checkout in a save (OR-2400), and a module joined under way kept the one before it
alive through the rules' idle caches, 15 to 20 MB a placement taken up (OR-2401; the golden walk's last heap 290 → 227
MB lazily, 252 eager). Interleaved, five rounds: s0 eager 4.99 s → 3.81–4.11 s lazily (stage 1's lazy 3.99 s), its
composing 3.05 → 2.0–2.1 s; a1 5.41 → 5.26–5.37 s (its held three are small); the page's engine, a cold Set out headless,
s0 9.2 → 8.1–9.1 s and a1 10.5–11.3 → 9.9–10.0 s; the heap after an s0 start 185 → 138 MB. What is left of the start is
the country itself, drawn and composed: stage 4 (OR-2402). A catch-up costs what its watches cost (OR-2403: the brood
1.3 s after a hundred hours, most of it Garth's planner).

Stages 1 and 3 are small and can start now. Stage 2 follows 1. Stage 4 is the large one: it wants its own short design
note, writer by writer, after AX-04's remaining phases (OR-1960). Stage 5 rides on 4.

## What it is not

It is not a world simulated in the background, and not a second generator. The same writers and the same draws run,
and only *when* changes. Each stage is proved against the eager world, so a failure is seen at the install that
differs, not in play.
