# Delta evaluator experiment

Date: 4 December 2026. This is a research prototype behind `test/small/delta-evaluator-prototype.test.ts`.
It is not wired into `World.solve`, `Operators.bindings`, `KeptGroundings`, `RuleWakes`, or assembly.

## Workloads

1. Watch: a world checks one place and a local relation after one local move.
2. Legal actions: one action becomes unavailable after a relevant receipt and remains distinct across actors.
3. Assembly: an assembler placement asks a small conjunction against `Ledger` commitments.

## Implementation

`scripts/research/delta-evaluator.ts` compiles a call/conjunction/negation subset into relation tuples,
applies asserted/retracted/set tuples as deltas, and solves bindings in index order. Counters cover facts,
changed tuples, predicate evaluations, candidate bindings, checked rule instances and fired rule instances.
Each stage reports elapsed milliseconds and a prototype allocation count.

The prototype is valid only if it agrees with:

- `World.solve` for watch predicates;
- `Operators.applicable` for ordered legal action ids;
- `Ledger.solve` for assembly decisions;
- identical bindings and rule firings for the same committed facts.

## `done(<act>)`

It fits the experiment when `done(<act>)` is an ordinary receipt fact committed by a successful command,
not a hand-authored latch relation. The candidate receipt is:

- identity: stable action id and bindings;
- outcome: success only;
- committed change: one fact or typed receipt in the existing command resolution;
- query meaning: `done(<act>)` resolves that fact without a parallel `done_<id>` relation;
- replay/save: carried in the committed world/change log, not reconstructed from presentation text.

A relation named `done` owned by an authored module remains an authored relation, never the compiler's
implicit receipt. The first proof should cover one once-action, save/restore/replay, failure/no receipt,
and a parameterized action.

## Real seed-a1 measurements

Three repeated runs through the current engine measured these paired paths:

| Workload | Production median | Production p95 | Prototype median | Prototype p95 | Facts | Explicit allocations |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reference-world watch | 51.971 ms | 63.844 ms | 0.838 ms | 1.279 ms | 29,614 | 31,187 |
| Legal actions after local move | 32.705 ms | 47.894 ms | 0.789 ms | 0.951 ms | 29,633 | 31,205 |
| Fells assembly placement | 0.0098 ms | 0.0270 ms | 0.0183 ms | 0.0719 ms | 46 | 47 |

Heap usage did not change measurably in this process, so heap allocation is reported only as explicit tuple/binding
construction plus the actual process heap delta, which was zero in these runs. The watch and local-move figures
include campaign rule/projection/action work; the prototype figures are predicate tests only. Repeated runs are
three samples, not a long-lived performance claim.

## Current decision

It can replace none of `World.solve`, `Operators.bindings`, `KeptGroundings`, `RuleWakes`, or `Ledger` with clarity
on this evidence. Its useful implementation is a faster predicate test for the subset shown, while the production
cost is still in rule wake-up bookkeeping, projection, the operator frame and assembly ownership. It does not buy
the stated decision or journey gap: the real local frame is around 32.705 ms median, while the prototype predicate
is around 0.789 ms; the watch work is around 51.971 ms median and has no query replacement in the prototype. The
assembly lookup is already 0.0098 ms median and is not a dominant derivation.

A universal evaluator is therefore not justified. A later candidate is one replaced derivation only, after repeated
paired runs and heap-retention data show a real win. It must preserve the existing fresh oracle, campaign isolation,
divergent forks and order. Until then, no production system is delegated to the prototype.
