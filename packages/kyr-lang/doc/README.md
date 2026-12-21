# Kyr's books

Kyr's documentation, in three books and their notes. Each book is a directory with an index that keeps its order.

- **[The user guide](user-guide/index.md):** for someone writing in Kyr, read in order. Its introduction is the
  authoring trail.
- **[The manual](manual/index.md):** the language taught construct by construct.
- **[The reference](reference/index.md):** what the language means, looked up.

Beside them, this directory holds reviews and working notes about Kyr as a language and as a product. It is local to
`kyr-lang`: the repository's doctrine, mission brief, status, feature register and buglist remain authoritative.
Nothing here creates a requirement or records a defect by itself.

The distinction is useful:

- **Reviews** examine the language at a point in time: what is clear, what is under strain and what deserves
  protection.
- **Design notes** may explore one language question in depth. If a conclusion becomes project direction, it should
  be reconciled into the repository's established design and planning documents.
- **Studies** may record measurements or experiments whose evidence is useful beyond one implementation change.

## Reviews

- The little language
  (packages/kyr-lang/doc/reviews/2026-11-29-the-little-language.md (archived: docs-prune-2026-12-28)) — an initial
  review of Kyr's semantic core,
  authoring surface and principal design risk.
- One transition algebra
  (packages/kyr-lang/doc/reviews/2026-12-08-one-transition-algebra-code-review.md (archived: docs-prune-2026-12-28)) — a
  code-grounded review of
  World, Effect, Mercy, host actions, time, combat and perception, with concerns and a migration plan.

- Kyr as an interactive-fiction authoring language
  (packages/kyr-lang/doc/reviews/2026-10-30-if-fitness-and-affordances.md (archived: docs-prune-2026-12-28)) — an
  independent review of 30 October (historical: its remedies IFR-01 to IFR-10 deferred).
- Kyr's authorability (packages/kyr-lang/doc/reviews/2026-11-19-authorability.md (archived: docs-prune-2026-12-28)) — a
  review of 19 November.
- [The corpus's anatomy](reviews/2026-12-01-corpus-anatomy.md) — what the Kyr corpus is made of, 1 December.

## Design

- Kyr from the ground up (packages/kyr-lang/doc/design/ground-up-kyr.md (archived: docs-prune-2026-12-28)) — a ground-up
  semantic and architectural direction for
  unifying World, Effect and Command Kyr, with a staged implementation plan.
- The owner's directions for the language: Kyr as a language in its own right
  (packages/kyr-lang/doc/design/direction-2026-11-28-kyr-product.md (archived: docs-prune-2026-12-28)),
  three Kyrs in medallion layers
  (packages/kyr-lang/doc/design/direction-2026-11-28-two-kyrs.md (archived: docs-prune-2026-12-28)), Mercy
  (29 November (packages/kyr-lang/doc/design/direction-2026-11-29-mercy.md (archived: docs-prune-2026-12-28)), 5
  December (packages/kyr-lang/doc/design/direction-2026-12-05-mercy.md (archived: docs-prune-2026-12-28))).
- The binding authority (packages/kyr-lang/doc/design/symbol-table.md (archived: docs-prune-2026-12-28)) — the symbol
  table's design and spike.
- Deem and Kyr (packages/kyr-lang/doc/design/deem-kyr-interop.md (archived: docs-prune-2026-12-28)) — Deem templates
  made usable by Kyr.

## Suggested shape as this grows

```text
doc/
  README.md
  reviews/       dated, whole-language assessments
  design/        focused language-design investigations
  studies/       measured experiments and comparative work
```

Add the latter directories when they have a first document; an empty taxonomy is not useful.
