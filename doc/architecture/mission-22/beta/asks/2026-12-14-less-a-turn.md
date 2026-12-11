# The owner, 14 December (afternoon): fewer things a turn

Verbatim, on the turn-breadth study (doc/architecture/mission-22/beta/turn-breadth-2026-12-14.md):

> "turn touches 663 of our source files" -- that in itself feels like a problem, maybe inversion-of-control could help;
> ie a high-level framework for constructing the ply flow?

> I guess more generally is the idea would be "can we please do less than 600 things a turn"

## The lead's take

Counted within the turns alone (the 663 had been the whole profile's, the start among it), a still turn touches 376 of
our source files: about 218 of the screen's (presentation 164, ui 20, frame 16, cli 10, narrative 8), 69 of the
runtime's (campaign 53, rules 16) and 40 of the language's. The screen pulls: the runner's `saying` asks some 160
presentation modules for their part every turn, each reading the world as it likes.

Inversion of control is the right shape. A ply is driven by one framework that owns its order: the act committed, the
world's processes woken by what changed, then the page's views, each a registered view that declares what it reads
and is worked out only when the page draws it and only when what it read has changed. Views ask nothing of the world
by themselves; the ply asks for the views it needs. The pieces exist apart: KeptReading (a reading kept with its read
set), the receipts (each stage of a ply already named and timed: execute, settle, project, glance, narrate), and the
engine-owned question (TB-09: the page draws what the engine says it asks).

"Fewer things a turn" made a measure, held by the experience gate as a count that only falls: the readings a turn
asks for (KeptReading's checks, about 280 a still turn today, held or worked out), beside the decision kernel's time.
On OR-8587.
