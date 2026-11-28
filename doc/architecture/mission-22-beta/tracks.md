# The long threads: performance, language and maturity

The lead keeps this page current, so that these threads stay in view beside the playable first fifteen minutes (the
owner, 28 November: "make sure we're tracking and staying on top of that thread"). Each row says where the thread stands
by its measure, what is running, and what is next. The register is the record; this page is a view of it.

**Updated 28 November, afternoon.**

## Performance (BRIEF.md §4 and §11.3; the quality gate's baselines)

Every measure against its target, its reading and its source, synthesized: `scripts/support health` (Performance),
from the quality gate and scripts/performance/readings.json (what the performance instruments printed, kept by run).

| Measure | Target | Now | Running | Next |
|---|---|---|---|---|
| Play to the first act | 1.5 s | 3.9–4.9 s on s0, headless | horizons-1128: stage 1, OR-1821, the far stories' words anchored and about ten stories lazy | Stage 2 (OR-1822): lazy by default, actors caught up |
| A decision, median | 15 ms | about 28 ms | — | OR-2060: the screen, glance, narrator's leaf and menu tree derived once per revision |
| A turn without a journey, median | 30 ms | about 88 ms; presentation about 73% of it | — | OR-2060 |
| A journey leg, median | 5 ms | 31–45 ms after the keyed reads (reads-1128, landing) | — | OR-2070 (rules woken through a query), OR-2071 (watch timers) |
| A turn's kept heap | ratchet | warm-up; three walked lives plateau at about 250 MB | — | The retention map: revisions and commands |
| Test cost | push lane under ten kept seconds a file | corpus-starting specs 21,000 s, world-starting 8,400 s, recorded | — | Their starts are kept already, so their cost is turns: the turn's work above is the test's |

## Language (Kyr, Deem)

| Thread | Now | Running | Next |
|---|---|---|---|
| Compiler context and typed vocabulary | landed; If in consequences landed | — | — |
| Module-declared verbs (OR-1332) | Deal, Heal, Apply and Grant, with ability-census parity | verbs-1128 | Mercy's first experiment: a round-trip census of the command language |
| Situations invoked from Kyr (OR-2152) | installed only by a scenario's JSON | the next builder slot (kits) | the kits staged from adventures' Kyr |
| Three Kyrs in medallion layers (OR-2153): Effect, World, Mercy | the direction written (doc/design/direction-2026-11-28-two-kyrs.md) | — | the grammars base first (OR-2156), then the command census (OR-2157) |
| Abilities compiled to closures (OR-2154) | interpreted at each use; the grammar inherits scenario Kyr's | — | after the module verbs land, the interpreter kept as oracle |
| Kyr written by the engine (OR-2155) | 60 files of src emit Kyr text; s0 parses about 970 KB at its start | — | the writers' census as a ratchet; the deep's 14 first |
| Change-to-reads vocabulary (OR-1436, OR-1700) | keyed reads for rules and groundings, oracle-checked on the golden walk | landing (batch6) | the leg and turn read on CI's quality job after landing |

## Maturity and separation (the sixth review's order, platform-separation.md)

| Step | Now | Next |
|---|---|---|
| 1. The frame and menu tree (TB-09) | landed: the page's own marks 19 → 8 | OR-2061 to OR-2063: the terminal's emphasis, a fight's menu, creation's likeness |
| 2. Question and session in PlayerRevision | landed (OR-726) | — |
| 3. Derive everything once (OR-2060) | open | the next platform slot; it is also the turn's lever |
| 4. The change-to-reads vocabulary | landing | OR-2070 to OR-2072 |
| 5. Projection by question (OR-1362) | open | after 3 |
| 6–9. Knowledge reads, installed presentation, BX-01, command flags | open | in order |
| 10. Packages | last | — |
| A non-Westernesse scenario through the public lifecycle (BRIEF.md §5.D) | not shown | after the slice's P1s |
