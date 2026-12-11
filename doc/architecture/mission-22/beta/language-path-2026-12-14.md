# Unblocking the language's path: what a narrow interpreter really waits on (14 December)

*The owner, 14 December: "lifting a narrow `kyr-interpreter` if not the full `kyr-runtime` into packages? But we should
probaly wait until cycles-zero" (asks/2026-12-14-perf-kyr-platform.md, OR-8583), and after: "research against
unblocking language evolution path". The lead's measurements on main (5c77e4225); findings, then a recommendation.*

## Three findings

**1. The interpreter is already in packages.** kyr-lang (163 files, 16.6k lines) holds the World (facts, measures,
`World.solve`), the compiler, transitions, rules fired to rest, and the reference interpreter (`KyrInterpreter`: a
module, a World and an act to the next World and a trace of why; packages/kyr-lang/doc/reference/semantics.md). The
nightly runs it beside the runtime over every tiny world the specs start (OR-2561). What is *not* in packages is the
host's executing semantics: checks and dice, time and the watch, staging, consequences, receipts, in src/campaign and
src/rules. A "narrow kyr-interpreter" is therefore not new code. It is the reference grown, and the runtime's core
lifted, until the two meet.

**2. Cycles-zero is the wrong gate: only 3 of the 28 cyclic edges are under the core.** The runtime's executing core,
the value-import closure of src/campaign/campaign.ts, is 189 files:

| | files |
|---|---|
| src/campaign | 82 |
| src/rules | 48 |
| src root (the fantasy rules: creature, effects, summoning, item-catalog …) | 22 |
| src/canon (Westernesse's catalog) | 13 |
| src/world (composition) | 12 |
| src/ports | 11 |
| src/paintings | 1 |

The 28 cyclic edges fall into three clusters:

- narrative↔presentation, 14 edges. These are the player's own and none is under the core.
- paintings↔canon, 5 edges. These are the setting's; one is under the core (canon-validation → painting-concepts),
  and only because the canon is.
- world↔campaign, 9 edges. Two are under the core, and they are one knot: module-bundle → composition → module-exports.

Zeroing the other 25 is good housekeeping, but none of it moves the interpreter.

**3. What does block it is the runtime reading its setting: the layer lint's 30 runtime→setting edges.** 21 of the
lint's 51 wrong-way edges go to one module, `src/canon/canon`. The runtime reaches it in two hops from the campaign
itself (campaign.ts → creature-facts → canon; campaign.ts → content → canon, canon-runtime, canon-vocabulary,
canon-validation, trait-grants). What the runtime asks of `Canon`:

| asked | uses |
|---|---|
| `resolve` (aliases) | 7 |
| `creature` | 6 |
| `ancestries` | 5 |
| `isSpecies` | 4 |
| `backgrounds` | 3 |
| `temperament`, `materials`, `isAncestry`, `coins` | 2 each |
| others | 1 each |

That is a small surface: a catalog port, the same pattern as `SettingPort` (the reckoning, the sky, the telegraphs),
filled by the setting at `Kyrie.boot`.

The world knot is woven in by design. Ten runtime files import module-bundle (pending-placements, staged-situations,
story-casts, module-extension, country-cache …) because the world is realised lazily: execution extends its modules
while it plays. The cut is not "move assembly out". It is a realiser the runtime asks ("realise this placement",
"extend by this situation"), given by the setting the way the catalog would be.

Measured by cutting each in turn from the closure (an estimate: imports removed, not code rewritten):

| | core files | setting files in it |
|---|---|---|
| today | 189 | canon 13, world 12, paintings 1 |
| the canon behind a port | 173 | world 12 |
| and the creature domain behind it (SRD: creature, effects, summoning) | 151 | world 12 |
| and the realiser a port | about 139 | none |

## The other side: what the reference cannot yet say

The nightly's oracle (11 December) read 1,276 tiny worlds: **547 agree, 0 differ, 729 outside the reference.** Why
they fall outside is the interpreter's missing semantics, in two kinds.

**The host's semantics (about 290 worlds):**

| reason | worlds |
|---|---|
| an act resolved by a check | 72 |
| a staging | 55 |
| a rule heard or placed | 41 |
| time | 39 |
| an observation that teaches | 35 |
| a way that needs something | 27 |
| the host's own act | 22 |

**The host's ontology, declared in TypeScript or data where the reference cannot see it (100 and more):**
- `sells(…)` (25);
- `temperament(…)` (20);
- the kind `service` (13);
- a catalog kind (13);
- `suits` on a verb the reference lacks (14);
- the spatial parent `imbar` (20).

Each is a relation or kind the runtime's kernel declares outside Kyr. This is Mercy's first role as the owner ruled
it, the ontology (values, kinds, measures, relations), with nowhere yet to live.

## The recommendation: converge from both sides, measured by one number

The interpreter package is where the reference and the runtime's core meet. Its measure is the oracle's: **the
worlds outside the reference fall, the agreeing rise, the differing stay none.** That is already nightly and already
a ratchet (scripts/kyr-oracle.baseline.json, agree ≥ 301).

In order, each a slice that lands alone:

1. **The catalog a port** (OR-8590). `CatalogPort` beside `SettingPort`: resolve, creature, isSpecies, ancestries,
   backgrounds, temperament, materials, coins. Westernesse gives it at `Kyrie.boot`. It retires up to 21 of the 30
   runtime→setting edges and takes canon (and the paintings edge) out of the core. It is mechanical, held by the layer
   lint's baseline falling.
2. **The kernel's ontology in Kyr** (OR-8591). The relations and kinds the oracle cannot see (`sells`, `temperament`,
   `service`, the catalog's kinds) are declared in a Kyr kernel module, not in TypeScript or data. The reference reads
   them as the runtime does. Measure: "outside" for unknown functions and kinds falls toward zero, so about 100 worlds
   agree or differ.
3. **Checks in the reference** (OR-8592), the largest host reason (72). An act resolved by a check is offered by the
   reference, its outcome drawn from a dice port keyed by the act's identity (the standing ruling: draws keyed by
   stable identity), so the host and the reference agree draw for draw. Then time (39) and staging (55), each its own
   slice.
4. **The realiser a port, then the package** (OR-8593). Realising is asked of a port, the setting's composition gives
   it, and the core's closure holds no setting file; then the core moves to `packages/kyrie-runtime` as the order in
   platform-separation.md has it. OR-8583 becomes this row's last step.

The rest of the language path does not wait on any of this:

- **OR-8580** (effects said without "Assert": a bare fact, `not`, a measure's arithmetic) is a grammar alternative and
  a codemod.
- **OR-8581** (how Kyr builds a World) can be written now from the reference semantics page. It is the reference's
  story told top-down: a blank World, a module's Initially, its rules to rest, its acts offered, a host's additions.
- **OR-8582** (the corpus exemplary) is the lint's legacy count.

## What this changes

- OR-8583's precondition reads "the core's closure free of the setting" (OR-8590, OR-8593), not "cycles at zero". The
  25 cyclic edges outside the core stay a housekeeping ratchet of their own.
- The oracle's "outside" count becomes the language path's headline number, beside agree and differ. It has no
  ratchet of its own yet; agree's ratchet carries it.

Rows: OR-8590, OR-8591, OR-8592, OR-8593; OR-8583 re-scoped.
