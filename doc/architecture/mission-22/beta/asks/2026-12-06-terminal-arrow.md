# The terminal's left arrow, and its colours

**The owner, 6 December:** "The terminal client has a little left-indicator arrow and it really needs to be removed.
There's other aesthetic improvements but I bet that's quick and it would make it 2x more usable to me." Earlier the
same day: the terminal printed "Wait a moment: the world is being made" in red, and used a lot of yellow/gold; bright
red belongs to the Atlas indicator alone (an oxblood for errors only if one is needed).

**Done (term-1206):**
- The arrow is gone wherever there is colour. Focus is by neutral ink: the row in hand bold ivory, the others dim, the
  quiet ones faint. Without colour a `>` or `▸` mark stays, since nothing else would show focus.
- The wait line is painted in the dim ink, so a host that tints standard error no longer shows it red.
- "Following: …" is bold ivory, not gold: words never take a hue.

**Rows:** OR-7703 (the terminal's colour grammar held by a spec). The restated aim of the owner's terminal play
is OR-7761 (2026-12-06-terminal-play.md).
