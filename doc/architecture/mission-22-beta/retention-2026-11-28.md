# Retention, the first reading (OR-2050, 28 November)

The seventh review read the experience gate's heap measure as "roughly 921 MB of heap retained by a turn" and asked for
a causal model of retention. This is the model's first reading, on the golden walk (59 turns, s0, the reference
opening), measured by the lead in the foreground through scripts/machine/heavy.sh.

## The gate's measure reads warm-up, not retention

`heap` in scripts/quality is in KB, not MB. It is (the heap after the walk's last turn − the heap after its first) ÷
the turns between, so 921 is about 0.9 MB a turn, a slope. Walked once, the heap does climb: 199 MB at turn 1, 247 at
turn 41. But then it holds: 252 at turn 51 and 250 at turn 59.

Walked by three lives in one process, each let go before the next (`scripts/performance/walked-lives.ts`):

| | Turn 1 | Turn 20 | Turn 40 | Turn 59 | Let go |
|---|---|---|---|---|---|
| Before any life | | | | | 47 MB |
| Life 1 | 200 | 221 | 243 | 250 | 250 |
| Life 2 | 220 | 231 | 244 | 252 | 251 |
| Life 3 | 233 | 234 | 247 | 257 | 257 |

- **A plateau of about 250 MB.** A later life adds 1 to 6 MB for good, not 0.9 MB a turn. The first walk's climb of
  about 50 MB is the process warming: code compiled (about 4,100 more FunctionCodeBlocks over the walk), bounded caches
  filling (KeptPredicates toward its 8,192), and a module's indexes built on first use.
- **A life let go stays on the heap until the next begins** (250 MB after life 1 is let go). This is the optimizing
  JIT's roots, OR-1740's note, which no code of ours holds.

So the gate's ratchet mostly measures warm-up. Lowering it rewards nothing real, and raising it does not mean a leak.
Its honest successor is the plateau: the heap at each life's end, and what each later life keeps for good.

## What a walk does not grow

- **The world.** At turns 1 and 59 alike: 9,925 entities, 1,190 rules, 1,256 actions, 1,534 relations and about 32,000
  facts (+800).
- **The campaign's records.** A receipt is 0.1 KB and a log entry 2.4 KB. Steps, receipts and the log grow by one a
  turn: about 150 KB over the walk.
- **The process's static Maps and Sets** (49 in src), sized at the first and last turn. Only KeptPredicates grows
  (+2,927 entries), and it is bounded at 8,192.
- **Module- and world-keyed caches** (static WeakMaps looked up by the live module, world and campaign). The largest are
  indexes built once per module: PlayerView.descriptions (3,221, one per observation), CompanySenses.keeps (1,509, one
  per keeper). Each is bounded by the module, never by turns.

## Where the footprint is

The plateau itself: a live world is about 150 to 200 MB of heap (47 MB before any life, 200 at its first turn), plus
the process's caches (CompiledModules about 35 MB, ParseCache about 18 MB: OR-1742). That is what limits how many
workers and builders run at once, and it is the horizons plan's stage 4 (doc/architecture/mission-22-beta/horizons-plan.md):
88–95% of a world's places and creatures lie outside the start hex and are built anyway.

## What follows

- **The gate's measure.** It becomes the plateau (each life's end and what each later life keeps), from
  walked-lives.ts. This is filed under OR-2050, for the experience gate's next change.
- **The retention map's table** (the review's lifetimes: process, installation, campaign, revision, command, request)
  is filled family by family from these probes. The process and module-keyed families are read above; revisions and
  commands come next.
- **The biggest saving is not a leak:** it is not building the 90% of a world nobody reaches (horizons, stages 1 to 4).
