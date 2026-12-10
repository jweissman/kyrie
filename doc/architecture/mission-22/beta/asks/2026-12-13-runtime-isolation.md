# The owner, 13 December (evening): the runtime isolated behind the worker, TypeScript first, Rust only for a stubborn bottleneck

Verbatim:

> I was thinking the runtime should eventually be sufficiently isolated that an alternative implementation is
> conceivable. It might be interesting to investigate whether the existing worker already provides a natural boundary,
> and whether it can increasingly own authoritative state, rule execution, scheduling and headless simulation. Prefer
> coarse-grained commands and condensed observations over exposing internal world representations to the surrounding
> application.
>
> Continue optimizing the TypeScript implementation first, particularly unnecessary instantiation, smart durations,
> rule applicability and execution flow. Investigate expressing the ply structurally in Mercy and preparing efficient
> execution plans from authored rules. A future Rust implementation is a possibility enabled by architectural
> isolation, not a current objective. Consider it only when isolated benchmarks reveal a stubborn computational
> bottleneck whose improvement would justify the additional complexity.

## Rows

- OR-8447 (P1, direction → research): the worker as the runtime's boundary. What crosses it today (messages, frames,
  the world's representations), what the application reads of the world's insides, and what the worker would need to
  own authoritative state, rule execution, scheduling and headless simulation behind coarse-grained commands and
  condensed observations. The lead's investigation: doc/architecture/runtime-boundary-2026-12-13.md.
- OR-8448 (P1, requirement): the TypeScript runtime optimized first, by the isolated benchmarks (OR-8443): unnecessary
  instantiation, smart durations (a condition's end computed, not polled), rule applicability (a rule asked only where
  it can apply), execution flow.
- OR-8449 (P2, research): the ply expressed structurally in Mercy, and efficient execution plans prepared from
  authored rules (a rule's applicability compiled to its indexes and wakes once, at load).

A Rust implementation is not a row: it is a possibility the isolation enables, considered only when an isolated
benchmark shows a stubborn bottleneck that justifies it.
