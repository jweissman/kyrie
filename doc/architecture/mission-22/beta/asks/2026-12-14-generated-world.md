# The owner, 14 December (night): an experiment, a completely generated world

Verbatim:

> We should do an experiment at some point soon (not to interrupt what you're doing now, please keep going) about a
> _completely_ generated world -- move all adventure modules to kits, make almost everything roll on a scenario table of
> some kind. It would hopefully really stretch us to use Deem templates and the world assembler layer more creatively,
> and round out things like Exploration mode; but also force us to lazy-generate things because -- the world just
> became infinite and it's generated all the way down. In any case it does seem like it's "eat your vegetables" level of
> healthy abstraction to at least pursue as an exercise although it doesn't need to take over other major maturity
> goals. Basically all existing modules probably _should_ be broken down into simple kits that can be themselves chosen
> from a table, and almost everything in the game probably should have a Deem selection involved at some level with the
> person, setting, scenario etc

## The lead's take

- Modules into kits is the same decomposition OR-8600 asks of the corpus: one program, the reduction and the
  generated world together, the 1.17 million words a repertoire drawn from rather than a fixed cost.
- An infinite world generated all the way down must be realised lazily (realised-on-approach), so the start stops
  parsing every installed module by construction.
- Kits placed as values by the assembler, selected by Deem, close generated Kyr from the other side (OR-8360).
- Scope: a seed or campaign of its own beside the reference game, which stays as it is. First proving case: three or
  four of the small adventures as kits chosen from a scenario table, the world realised as the company moves.
  Measured by the start, the heap, the kits a walk meets, and the reference game's checks unchanged.

Row: OR-8601.
