# Haystack: executable, file-backed issue management

Haystack makes the repository's existing planning system repeatable without replacing it. Markdown is the database,
git is its history, a feature scenario is the join between an issue and its proof, and the existing runners remain the
authority on whether that proof holds. `scripts/haystack.ts` is the single control plane over those parts.

The ambition is stronger than a convenient wrapper: Haystack should be a single-file implementation of the ceremony.
It owns the common model of issues, pins, ratchets, derived facts, gates and reports. Specialized collectors may remain
separate while they are substantial domain programs, but they return evidence to Haystack rather than defining a
second planning ontology.

## The medallion plan

Haystack has three explicit layers, matching the repository's assembly direction:

| Layer | Contains | Rule |
|---|---|---|
| **Bronze: evidence** | Markdown issue tables, feature files, feature map, metric readings, ratchet baselines, test declarations, quarantine and cached run receipts | Preserve authorship and source location. Parse; do not reinterpret. |
| **Silver: facts** | Normalized issues, capabilities, scenarios, exact proof edges, states, kinds, numeric measures, ratchet direction, freshness, dependencies and structural faults | One derivation for each fact. No consumer-specific judgment. |
| **Gold: dimensions** | CI gates, project-health dimensions, release/slice verdicts, reports, trends, recommendations, JSON/MCP responses | Every verdict cites its silver facts and bronze sources. Never becomes another authority. |

The implementation now exposes these layers directly as `bronze()`, `silver()` and `gold()`. That is more than naming:
it prevents a report from reparsing prose differently from a gate, and it gives a future daemon one dependency graph
to invalidate.

The core object is an issue with stable identity, kind, priority, state, capability, evidence, and zero or more proofs.
A defect lives in `bugs.md`; a requirement or direction lives as a wanted scenario in its capability's feature file;
a met scenario names the exact spec and test that prove it. Views, gates, reports, a future server, and a future MCP
are projections of those same files, never stores of their own.

## Commands now

```text
bun scripts/haystack.ts issues --state open --kind defect
bun scripts/haystack.ts show OR-1082
bun scripts/haystack.ts validate OR-1082
bun scripts/haystack.ts validate grounded-questions
bun scripts/haystack.ts verify
bun scripts/haystack.ts ratchets
bun scripts/haystack.ts report overview
bun scripts/haystack.ts report health --full
bun scripts/haystack.ts gate
```

`issue add`, `issue create`, and `issue remove` edit the canonical Markdown. Mutations are dry runs unless `--apply`
is supplied. Removal means literal removal and is consequently unusual: solved work should normally be closed and
archived so the record survives. Haystack refuses duplicate ids and unknown capabilities.

## What the pins ask

The executable pins are not all the same kind of evidence. They ask at least these reusable questions:

- **Presence:** does a promised choice, fact, portrait, item, or route exist?
- **Absence and restraint:** is an action withheld without grounds; is colour, prose, or machinery absent where it
  would lie?
- **Causality:** does taking an action produce the stated world change, cost, history, and later response?
- **Contrast:** does another character, state, client, seed, or route behave differently for a real reason?
- **Continuity:** does intent, place, focus, knowledge, identity, and history survive a sequence and save/restore?
- **Parity:** do page, terminal, runner, and engine projection expose the same authoritative question?
- **Invariants:** does a contract hold at every turn, across a corpus or generated set, rather than in one example?
- **Budgets and ratchets:** does latency, memory, coverage, defect count, prose, or colour remain inside a band that
  can only tighten?
- **Editorial acceptance:** did a complete experience invite curiosity, repay attention, and create a reason to go
  on? Automated evidence can inform this question but cannot impersonate a human verdict.

This is why Haystack can be a gate without reducing everything to “tests green.” A gate is a named policy over
several evidence classes: structural hygiene, exact executable proofs, ratchets, performance bands, supported-slice
defects, and explicit outstanding human acceptance. The initial `gate` is deliberately structural and cheap;
`report health`, `report exit`, and the existing quality/quantity commands supply the heavier evidence.

## The larger system

The next useful step is a long-running `haystack serve` process. It would parse every source once, watch Markdown,
tests, configs, and git refs, and invalidate a dependency graph at issue/scenario/spec/capability/report granularity.
CLI and MCP would be two transports over the same in-process methods. A test result would be cached by the hashes of
its spec, transitive code inputs, Bun version, and declared fixture horizon—not merely by time—so “validate this
issue” is instant when its evidence has not changed.

The server could expose questions rather than only documents:

- What blocks release, and which single proof would retire the most risk?
- Which issues claim tests that no longer exist or no longer match a case?
- What changed since a revision: issue state, proof result, coverage, health, or acceptance?
- Which files touched by a patch intersect capabilities, issues, proofs, and gates?
- Where are defects clustering by capability, layer, cause, age, owner, or recurrence family?
- Which open items have no acceptance, no owner, no recent evidence, or no executable path?
- Which tests prove several issues, and therefore create a fragile evidence bottleneck?
- Which capabilities have only shallow presence pins but no causality, contrast, or continuity proof?
- What is the cheapest relevant test plan for this diff, followed by the exact broader gates it cannot replace?
- What report changed materially enough to notify a person?

Reports should be small composable queries with text, JSON, Markdown, and eventually HTML renderers. Useful families
include flow (opened/closed/reopened/aged), topology (issue–capability–proof–file graph), risk (priority × reach × proof
staleness × recurrence), execution (duration, flake, cache hit, failure families), coverage (representatives and kinds
of proof), delivery (slice and queue), health (ratchets and acceptance), and narrative (a generated weekly account of
what became truer for a player). Every number should link back to the rows and evidence from which it was derived.

An MCP surface can remain very small: `issue_query`, `issue_get`, `issue_mutate`, `validate`, `report`, `gate`, and
`subscribe`. The important optimization is not a large tool catalogue but a warm indexed process with stable JSON
schemas. Mutations return a patch and validation plan before application; subscriptions stream invalidations and run
completion. That makes interaction fast while keeping a person able to inspect and edit every source with an ordinary
text editor.

## CI order and executable documentation

`haystack verify` is intended to be one of CI's first gates. It does not start a world. In one pass it checks planning
integrity, duplicate identities, every feature-map capability and feature file, every met scenario's spec path, exact
test name and describe chain, quarantine status, last recorded failure, the representative census ratchet, and every
discovered JSON baseline/ratchet/census source. It currently verifies hundreds of met feature scenarios in well under
the cost of a gameplay test.

That makes the feature map executable documentation in two stages:

1. **Quasi-static truth:** every claimed proof still names a real, runnable test with its intended semantic address;
   no failed or quarantined proof is presented as holding, and the capability census cannot silently regress.
2. **Dynamic truth:** run `haystack validate <issue|capability|aspect|all>` for the selected proofs. The runner records
   receipts; the quasi-static gate consumes their failures. A future content-addressed cache will key a receipt by the
   scenario declaration, spec and transitive inputs, toolchain and fixture horizon. A cache hit may defer execution,
   but it never weakens structural verification.

Ratchets are first-class bronze evidence rather than incidental JSON known only to individual tests. `haystack
ratchets` discovers and validates the current baseline, ratchet and census files and reports their held numeric values.
The next consolidation step is to give every held value a normalized silver record—id, direction or band, current
reading, baseline, slack, collector, freshness and update policy—so Haystack can answer which ratchets hold using
cached readings, schedule only stale collectors, and emit one CI summary. Human acceptance remains an explicit
dimension with “not read” as a truthful value, never a number manufactured from mechanical evidence.

Haystack should remain extractable. Kyrie-specific policy belongs in a checked-in configuration: source paths,
table/scenario schemas, id blocks, states, priorities, capability tree, gates, and report definitions. The reusable
kernel is Markdown parsing with source locations, transactional patches, dependency indexing, cached execution, and
query/render transports. Extraction is successful when another repository can adopt the kernel while Kyrie's words,
doctrine, acceptance ladder, and gates stay here as data.
