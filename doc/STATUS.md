# Where Westernesse stands

The one page that says where things stand now. It is rewritten when a mission begins or closes, and in between when
something material changes. It states when it was last reconciled, and it repeats no count: every number lives in a
generated view, linked here, which is current by construction. Nothing else at the top of the documentation dates
itself or names a mission: the README and the index say what is lasting, and point here for what is current.

**Last reconciled: 30 November 2026.**

## The mission

**M22-beta is building**, under the owner's commission
([mission-22-beta/BRIEF.md](architecture/mission-22-beta/BRIEF.md)). Its seven exit conditions are read from the
instruments, never kept by hand: [mission-22-beta/exit.md](architecture/mission-22-beta/exit.md), written by
`bun scripts/planning-instruments.ts exit --write`. A condition is told as implemented, structurally proved,
cold-agent verified, or human accepted. No human has accepted one, and an unmet performance target is said unmet.

**One target governs the work now: a five-expedition life on the reference town, made fun** (the owner's focus
strike, 29 November). The flagship is the reference game: one small town with its tally-board and the Company, the old
woods beside it, and one deep below. Every change is asked whether it will be met, understood and enjoyed in the
next two expeditions. The supported first fifteen minutes carry the defect gate: `bun scripts/planning-views.ts`.

**This week's goal:** a created character's first act under 1.5 s, and the supported first hour's P1s at zero. The
active queue (`bun scripts/planning-views.ts`) is what is worked toward it; there is no separate sprint board.

**What is closed and stable infrastructure:**
- TB-09: one question on the frame, the frame's marks derived, never composed by a client;
- the Atlas threads: one fold for every view of a row, held at zero breaches by test/thread-census;
- the honest health meter: coverage is no part of any tree (`scripts/support health`).

**What the work is on** (the evening of 30 November):
- the start: a created character's first act under 1.5 s, by building the country once and installing the company at
  Play (OR-4543, OR-4544; [mission-22-beta/start-seam.md](architecture/mission-22-beta/start-seam.md));
- quality after a sev-0 reached the owner's play: no error is ever thrown to the page, a scan that no reachable act
  throws, walkers that regress every past escape, and a /health page on the deployed game;
- the prose: no subtitle repeats its label, and no circumlocution;
- incremental execution: OR-1700, attack's proposal dependency first.

## How the work is tracked

Two registers and a record ([architecture/registers.md](architecture/registers.md)):
- **features as files:** each capability's met and wanted scenarios, in doc/features;
- **the buglist:** defects only, in [architecture/bugs.md](architecture/bugs.md);
- **the record:** the closed rows.

The generated views say what is current:
- `bun scripts/planning-views.ts`: the registers, the slice's P0/P1 gate, and the active queue;
- `bun scripts/haystack.ts verify` (first in check:fast): every met scenario's proof found, every ratchet held;
- [architecture/feature-map.md](architecture/feature-map.md): the capabilities and their negative space;
- `scripts/support health`: the health meter, performance against its targets, and the project's pace.

## What you can do in it

A life begins as one person drawn into a small town: an ancestry, a calling, a standing (commoner to prince), and an
origin drawn to fit them. From there you can:
- take the town's jobs from its tally-board, and join the Company;
- go down into the deep below, retreat, and come back changed by what you found;
- talk, trade, hire companions and fight.

The page draws two dresses of one engine: the painted page (mono) and the Spectrum. The terminal plays the same
worlds.

## What is not yet true

- **No human has accepted a build.** The owner's latest verdict of play is recorded in
  [architecture/owner-verdicts.jsonl](architecture/owner-verdicts.jsonl); cold-play agents' rounds are in
  doc/cold-play/rounds, and a cold-agent score is never reported as human acceptance.
- **The performance targets are unmet:** a created character's start, the decision, the turn and the journey leg.
  Their readings are in the health meter and exit.md, each linked to the run that produced it.
- **The first hour is not yet fun** in the owner's play (30 November): the opening and the music are being remade.

## Where to try it

The page is built from `main` once its whole suite has passed: https://jweissman.github.io/kyrie/.
