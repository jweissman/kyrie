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

## Current decision

The earlier revisioned-query research remains valid: a universal evaluator is not justified by the prototype.
A later candidate is one replaced derivation only, with repeated paired measurements, heap retention,
campaign isolation, divergent forks and a fresh oracle. It may proceed only after a real performance profile
names it as dominant.
