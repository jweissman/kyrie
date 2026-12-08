# The language track's gates: what has landed, and what is next

Reconciled with the code by OR-7951 (record-1214, 8 December, against main at 575078820). The gates are the external
architecture review's of 5 December; [gates.json](gates.json) declares each one's criteria as rows, and the health page
(`scripts/support health --gate language-<n>`) reads them: a criterion is met when its rows are closed. The order of
work after them is the maturity path's (asks/2026-12-07-maturity-path.md, Slices 1, 2 and 6) and the critical-path
review's (asks/2026-12-08-critical-path-review.md, Gates 4 and 6). In the planning instruments' terms each row below
is a requirement or a direction of a feature file, or a defect of the buglist; "closed" means met on the spec named.

| Gate | State | Landed, by evidence | Next |
|---|---|---|---|
| 0. One action system, one attention lifecycle, the binding budget held | met | OR-7200 (test/small/instrument-commands), OR-7201 (test/features/interface/attention-lifecycle.pin), OR-127 (test/input-answered-browser): ecc8faa97, 4 Dec. Compile 941 ms and bind 8.1 ms held by the experience gate (quality `compile`, `bind`; doc/architecture/perf/language-budgets-1205.md) | the remainders are rows of their own: OR-7610 to OR-7614 |
| 1. Declaration identity | met | OR-700 closed on its first slice: the installation symbol table, one identity, namespace, unit and span per declaration, installations apart, the twins lint at parity (test/small/kyr-symbol-table; 591148380 and after). OR-1370 closed on its authored half: a reference at its own identifier, `done(<act>)` at its column, a script's reference at its authored line (test/small/kyr-symbol-table, packages/kyr-lang/test/action-once, test/small/script-binding; 95894fc00) | a generated reference's origin goes with Gate 6 (OR-8067); the spans of the families the walker does not reach, with OR-8068 |
| 2. References bound authoritatively, one inference from words deleted | 2 of 3 | OR-1371 closed on its imports: imports and re-exports bind to the installation's declaration, a mismatched or cyclic import refused (test/small/kyr-symbol-table); a script's names bind within its manifest's canon (OR-7448, OR-7829). OR-7968 closed on the Action and Topic slice (identity-1214): each act's identity on the act in the conformed module and qualified as installed, its references bound or refused before installation with their spans (a script's at its authored line), the committed event, receipt and the reference's trace reading it off the act (test/small/act-bound-identity) | the other declaration families, catalog and language names among them, one at a time (OR-8068); the offered row carrying the identity, with OR-2324. OR-5201 (P1, the supported gate): the page's 11 word reads and 1 id spelling (test/small/text-inference-ratchet), the narrator's string merges (OR-5203) |
| 3. Phase views | met | OR-8065: ParsedUnit, BoundUnit and ConformedModule distinct types, an InstalledInstance apart (packages/kyr-lang/src/module-phases.ts; test/small/declaration-parses, test/small/install-batched; f526d3ed7, 4 Dec). Conformed is no longer nominal for acts: it gives each its identity and carries its references (OR-7968) | the other families with OR-8068 |
| 4. Once and done as committed-action receipts | met | OR-6500 closed on the form (packages/kyr-lang/test/action-once; 95894fc00, 4 Dec). OR-7634 closed (receipts-1214): the receipt the language's one relation keyed by the act's bound identity, `receipt(<installation>:act:<name>)`, the `done_<id>` relation gone from the lowering; success alone writes it, each installation keys its own, its key the symbol table's id of the act's declaration; the weir origin's hand latch migrated (packages/kyr-lang/test/action-once, test/small/act-bound-identity) | the corpus's hand latches (1,339 pure once-latches), OR-8066; a Topic's `once` still lowers to its own said_<id> latch, read by its asking again and by riddles: onto the receipt with OR-8066 |
| 5. The next form, by product pressure | not met | nothing: Action takes `at <place>` (OR-2601) but no `with <person>` and no price | OR-6503 (an act with a person), OR-6504 (for an amount of gold); held behind Gates 2 and 4 by the maturity path ("more surface forms" not before Action identity and receipts) |
| 6. One direct silver constructor | not met | the count held: a world's start on s0 hands the bundle 3,738 of 10,915 declarations as Kyr text (quality `text`; 233ac9293, OR-7970) | OR-8067: one generated family as values through the binder, equal to its text path, its writer and cache deleted; after OR-7968 |

## Beside the gates

- **Settled rules:** `Rules settle.` landed opt-in (OR-7793, closed 8 Dec; test/small/rule-fixed-point). The host and
  the reference interpreter disagree at a module's start (OR-7975, open on main; closed on branch rest-1213 at
  731f0b215 with the oracle at 0 differ, not yet landed). Settled by default is the direction OR-7973, after OR-7781
  and OR-7880.
- **Scene scripts:** OR-7825, reframed (8 Dec) by the critical-path review's §6: reference content story-first, in the
  reference order, each conversion deleting legacy or showing a missing capability; the count, 24 of 59 (the floor in
  test/small/adventures-raised; 5438c4fb9), a diagnostic. The raise's open defects are OR-7831 and OR-7832; the
  generated .kyrt families wait on direct silver (OR-8055, on r3-1213).
- **Three Kyrs in medallion layers** (OR-2153) stays a direction; Gate 6 no longer waits on it whole.
