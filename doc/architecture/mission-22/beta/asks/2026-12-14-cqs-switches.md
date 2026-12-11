# The owner, 14 December (evening): a cached presenter for the world; no hidden switches

Verbatim:

> - I wonder if we should think about more formal CQS -- or at least a cached presenter layer for the world. It feels
>   like there something fundamental we need to do architecturally to lift performance out of the doldrums?
> - We really should avoid hidden flags and switches unless there's also some means _in the player_ to switch between
>   adventures

## The lead's take on CQS

The world already keeps half of it:
- **Commands:** an act is a command. Its transition is committed as one moment, with its receipt.
- **Stamped inputs:** every write stamps its relation's name (World's Stamps).
- **Kept readings:** a reading is kept with the names and keys it read, and held to a later world by their stamps
  (KeptReading). Those are memoized queries over versioned inputs, the half of a Salsa-style incremental system that
  keeps inputs.

What is missing is the half that makes a still turn cost what changed:
1. **The presenter is not a query graph.** ScreenModel.build is one function that calls some fifty readings and
   assembles their rows afresh every turn. Each leaf may be kept, but the assembly is redone, and the ~224 readings are
   each re-checked: validation is itself breadth.
2. **No early cutoff.** A reading recomputed to the same value still wakes everything built on it.
3. **Reads not keyed by what varies.** Nearly every view reads where the company is (`at(party, …)`: 3,010 of 4,545
   misses on the golden walk), so one step invalidates them all wholesale. A view of a place keyed by that place would
   be computed once per place and kept for a return.
4. **Pull, not demand.** Every view every turn, whatever the page draws (OR-8587 has begun this: the rooms, the counters
   and the services drawn only where drawn).

The architectural move: the frame as a graph of keyed, memoized queries (a presenter layer). Each node is keyed by its
inputs (the place, the member, the act) and validated by the stamps of the names it read, with early cutoff. It is
demanded top-down by the engine's question (TB-09 names the views a step draws). The legal actions get the same
treatment on the engine's side: each act's guard keyed by its read set (the delta evaluator of 4 December). A still
turn then costs the nodes whose inputs changed: a step into a new room recomputes that room's nodes, not the frame.

This is fundamental enough to deserve a spike before a migration. Take ScreenModel.build's largest nodes (the
offered rows and their grouping, the chart, the people present) into keyed nodes with early cutoff, and measure the
still turn and the readings a turn against main. It is filed as OR-8596.

## No hidden switches

Tethys's first episode had been reached only by an address (`?campaign=tethys`), and the campaigns page only by
`?dev`. Done the same evening: a campaign may say it is a world of its own (web/scenarios.ts), and New Game offers
each such world as one of its rows beside this one's two ways in. That holds for the page and the terminal alike, the
engine's step (FirstChoice.step) and its act (`world`). Tethys's is "Another world: Tethys".

The address's other switches stay for testers until each has a way in the player or is retired: `?world`,
`?campaign`, `?dev`, `?origin`, `?terrain`, `?earned`, `?opening`, `?oracle`, `?safe`, `?stock`, `?ident`, `?look`,
`?face`, `?sound`. That audit is OR-8597. The ruling is in AGENTS.md.

## Then: the world chosen before the console boots, and the untheme

Verbatim:

> Just a tiny thought but: logically since the adventure decision makes the player choice, it has to come "before" the
> boot of the fantasy console -- I just imagine a page with nice square-cut images of an actual scene rendered in both
> (rocketships or swords?). It's kind of an interesting question what the 'themeless theme' of the pre-fantasy console
> is; and maybe we could explore that 'untheme' as the player for Cosmopolite (intentionally already very stark/text-oriented)

The lead's take:
- **The order:** the world is chosen first, then that world's title, then New Game. Tonight's "Another world: Tethys"
  row is a stepping stone; once the chooser stands, it comes off New Game, so each world has one way in.
- **The chooser:** an engine page whose rows are the worlds, each a square-cut painting of a real scene in it and its
  name. Westernesse's from its corpus; Tethys's the owner's moon harbor, a silver rocket at its tower.
- **The untheme:** the platform's own look, no setting's: one neutral type and ink, plain rules, no colour, no embers,
  no painting but the worlds' squares. A world that declares no theme gets it, so Cosmopolite, stark and text-first
  already, plays on it as its player with no theme work. That is the separation made visible: the player standing
  without Westernesse's look.

Rows: OR-8598 (the world chosen before the title), OR-8599 (the untheme, the player's default; Cosmopolite on it).
