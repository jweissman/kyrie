# The language track's budgets (gate 0, 5 December)

The external architecture review of 5 December: "The compiler work must inherit a startup/compile budget." What the
reference world's start costs now, by layer, and the ratchet that holds each. Local, WSL, gate0-1205 over main
69c1fa090; load from no other builder.

| Budget | Measured | Held by | Margin |
|---|---|---|---|
| The start, a new life to its first frame (the golden walk) | 3729–3758 ms warm | scripts/quality `start` (local 4202, CI 5361) | 1.75× (QualityBands.slack) |
| The start from a world made ahead | — | scripts/quality `ahead` (local 419) | 1.75× |
| Compile warm: the modules installed within the start (Costs' install, 37 installs, parses kept) | 928–941 ms | scripts/quality `compile` (local 941; new) | 1.75×, the start's |
| Bind: the installations' symbols bound within the start (Costs' bind, ModuleSymbols.bind, 4 bindings) | 7.4–8.1 ms | scripts/quality `bind` (local 8.1; new) | 2×: a reading this small moves by a pause |
| Compile cold, the reference world (kite, a wanderer warrior), no parse kept | 173 parses 3.1–3.2 s (match 3.0–3.2 s, lowering 63–76 ms); 43 installs 4.2 s; the start 8.6–9.0 s | measured, not gated (a cold store is a new install's, not a turn's) | — |
| Compile warm, the same | 87 parses kept, 43 compiled kept; installs 1.10 s; bind 5 in 9–10 ms; the start 3.8 s | as above | — |
| A tiny world on the kernel, again in a process | about 25 ms | test/small/tiny-costs (under 100 ms) | 4× |
| The interpreter: a world begun from a parsed module | about 4 µs | packages/kyr-lang/test/interpreter-start (under 50 µs) | 12× |
| The interpreter: a small module parsed | about 0.4 ms | the same (under 5 ms) | 12× |

How to read them again:

- the gated ones: `bun scripts/quality/quality.ts --only=start,compile,bind`;
- cold and warm: a kite start timed with `Costs.since` (as scripts/load-costs.ts does for its scales), cold with
  `KYRIE_PARSE_STORE=0`.

CI has no `compile` or `bind` baseline yet: a missing baseline holds (QualityBands.holds), so the first night's readings
are taken in by `--update --from=<run id>`.

Where the language track spends: a cold start's parse is the grammar's match (3 s of 3.2); binding is about 1% of a warm
install. A compiler change that moves either moves `compile` or `bind`, which may only fall.
