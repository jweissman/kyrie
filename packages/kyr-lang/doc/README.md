# Notes on Kyr

This directory holds reviews and working notes about Kyr as a language and as a product. It is local to
`kyr-lang`: the repository's doctrine, mission brief, status, feature register and buglist remain authoritative.
Nothing here creates a requirement or records a defect by itself.

The distinction is useful:

- **Reviews** examine the language at a point in time: what is clear, what is under strain and what deserves
  protection.
- **Design notes** may explore one language question in depth. If a conclusion becomes project direction, it should
  be reconciled into the repository's established design and planning documents.
- **Studies** may record measurements or experiments whose evidence is useful beyond one implementation change.

## Reviews

- [The little language](reviews/2026-11-29-the-little-language.md) — an initial review of Kyr's semantic core,
  authoring surface and principal design risk.

## Design

- [Kyr from the ground up](design/ground-up-kyr.md) — a ground-up semantic and architectural direction for
  unifying World, Effect and Command Kyr, with a staged implementation plan.

## Suggested shape as this grows

```text
doc/
  README.md
  reviews/       dated, whole-language assessments
  design/        focused language-design investigations
  studies/       measured experiments and comparative work
```

Add the latter directories when they have a first document; an empty taxonomy is not useful.
