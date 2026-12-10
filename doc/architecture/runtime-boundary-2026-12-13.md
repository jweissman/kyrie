# The runtime's boundary: does the worker already provide one? (13 December)

The owner, 13 December (asks/2026-12-13-runtime-isolation.md): the runtime isolated enough that another implementation
is conceivable; the worker as its natural boundary, owning authoritative state, rule execution, scheduling and headless
simulation; coarse-grained commands and condensed observations, never the world's internal representation. TypeScript
optimized first; Rust only for a stubborn bottleneck an isolated benchmark shows.

This is the lead's reading of main as it stands (ebde7856f), with measurements. Row: OR-8447.

## What is already true

- **A real boundary exists.** The page talks to the engine only by messages (`src/creation/protocol.ts`): a request
  in an envelope, a reply, and pushed messages (frame, saved, progress). The engine runs in a dedicated worker
  (`web/engine/engine-worker.ts`), its host (`EngineHost`, behind `EngineGuard`) holding the session.
- **The commands are already coarse.** `perform` (an act by its command), `travel`, `plan`, `fight`, `creation`,
  `set-out`, `begin`/`resume`, `checkpoint`, `attention`: about thirty kinds, none of them a fact or a rule.
- **Authoritative state, rule execution and scheduling already live behind it.** The session, the campaign, its
  world, the rules and the clock are the worker's; the page holds none of them.
- **The page reaches the world's layers by value in eleven places only:** `FictionalTime` (a clock's formatting, five
  files), `Focusing` (two), `Canon`, `BackgroundCatalog`, `Earned`, and `SessionAttention` (the page's local
  fallback, OR-8430). None of them reads a world.

## What breaks the boundary

1. **The observations are not condensed (OR-8470).** A first frame is **301 KB** of JSON, structured-cloned across the worker on
   every act:

   | Part | Size | What it is |
   |---|---|---|
   | question | 143 KB | the menu's marks 72 KB (led 17, rows 16, within 16, lensed 15: largely the same rows four ways), the resting scene 35 KB (repeating the screen), books 15, ways 12 |
   | screen | 120 KB | the region 62 KB (the hex map's land 29, edges 15, areas 11: the world's geometry, sent every frame though no map is drawn under compactification), the party 9, around 9, people 7, things 7 |
   | leaf | 38 KB | what is told |

   The region is the world's own representation crossing the boundary. The marks' four lists of the same rows are a
   client-side convenience paid for on every frame.
2. **Engine pages computed on the page's side (OR-8472).** `OpeningPages`, `BookPages` and parts of the creation flow are called
   57 times from web/reader: the engine's pages built in the page's thread from data the engine sent (the catalog,
   the settings). Every client must then carry that logic; the boundary should carry the page, not its makings.
3. **The other clients bypass it (OR-8471).** The terminal, the runner, the soak and the specs hold a `PlaySession` in process
   (13 files of src/cli construct or drive one) and read the world through it (`session.campaign.world`, in 276 spec
   files). Headless simulation therefore never crosses the boundary, and nothing proves the boundary is sufficient.
4. **No command advances the world apart from the player (OR-8473).** An autonomous party, an institution's undertaking or a
   speculative branch has no command: the world advances only as the company acts. OR-8443's headless party is the
   first.

## Stages (each a row, each measured)

1. **Condense the frame (OR-8470).** The region sent only where a client asks for it (the map opened, a client that
   draws it), never every frame. The marks as one list of rows with each row's memberships, not four lists. The
   resting scene not repeating the screen. Measured: the frame's bytes and its clone time per act; target a first
   frame under 60 KB and an ordinary act's under 30 KB. The page's 300 ms act-settled p95 (OR-7614) is the
   player-facing reading.
2. **One runtime interface, two transports (OR-8471).** A `Runtime` contract of commands and observations, the
   protocol's, implemented in process (the session) and across the worker (the host). The terminal and the runner
   speak it; the specs that only need observations read observations. World-level oracles keep their reach by an
   explicit inspection command, so that what reads the world's insides is named.
3. **Engine pages across the boundary (OR-8472).** The book's, the title's and creation's pages answered by the engine
   as a page (the question and its rows), as play's are, so no client computes them.
4. **Commands that advance the world without the player (OR-8473).** `advance` (a span of the world's time with no
   act), and a party's undertaking advanced headless, from OR-8443's benchmark. Speculative execution follows: a
   branch of the authoritative state, advanced and compared, discarded or committed.
5. **The internal plan (OR-8448, OR-8449).** Behind the boundary, the TypeScript runtime optimized by the isolated
   benchmarks (instantiation, smart durations, rule applicability, execution flow), and the ply expressed structurally
   in Mercy with execution plans prepared from authored rules.

A second implementation is a possibility the first three stages make honest: when every client speaks commands and
reads condensed observations, an implementation behind the same contract can be measured against this one. It is not
an objective, and it is considered only when an isolated benchmark shows a bottleneck that justifies it.
