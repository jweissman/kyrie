# What spreads

The design of the first mechanism of [what beta was for](2026-12-29-what-beta-was-for.md) (OR-13580, DR-581). Written
before the code, and corrected where the code said otherwise.

## The construct

No new grammar. What spreads is what we already have, an **element** (data/rules/elements.kyr), and one new measure that
the engine works out and nobody writes.

| Said by | What | Example |
|---|---|---|
| the author | how far an element goes, in ways | `Entity smoke: element "smoke". Initially Set goesFar(smoke) to 3.` |
| the author | who or what gives it off | `Initially Assert gives(badger, snoring).` |
| an act, a spell | that it is let loose in a place, and gone at once | `exposedTo(crypt, sonic)`, as today |
| the engine | how strong it is at a place | `strongAt(badger, snoring, crypt)`: 0 where it does not come |

`strongAt` is what `fortune` and `within` are already: read, never kept. It starts at `goesFar` where the giver stands
and is one weaker for each way it goes by, two for a way that is shut (`barred`), and nothing past a way that takes
more than half an hour. It goes up a drop as well as down it: what is under a hole is heard at its edge. What it *does*
where it comes is an ordinary rule or line that reads it.

- **Local.** Only the givers a rule or a line asks of are worked out, outward from where they are, and no further than
  the element goes: three ways at the most. Nothing is worked out for a world in which nothing is loose, since a rule
  begins by asking `gives` or `exposedTo`, and sleeps until one is written.
- **Never stale.** Nothing is stored at the places reached, so a door shut, or a beast that walks off, is so in the next
  reading, with nothing to clear up. A save holds the giver and no more, and a replay reads the same.
- **How it creeps and dies.** `givesFrom` says since when: where it is said, the element has gone one way a watch and no
  further, so there is time to shut a door on it. `givesUntil` says when it is spent: in its last watches it is no
  stronger than the watches it has left, so it thins from the edge inward and is gone. Sound says neither.
- **A shut door.** A thing on the way in a state that blocks, as now. A next room's breathing (2) is not heard through
  it. Thunder (3) is, but whoever hears it cannot come. Smoke (3) is thick in an open next room, and a thread in a shut
  one.
- **By which way.** It comes by the way on whose far side it is stronger: whoever follows a sound goes that way, and
  whoever flees smoke goes the other. One query, `comesBeside`, says what comes from a next room and by which way.

## What the page says

One line for each element, for whoever gives it off: "From the bone-house comes a slow snoring." It is told by the
element's own sense, so sound and smell are told in the dark; before a way is chosen; and once for a next room, however
many ways lead to it. This replaces a line written for each band at each door
of its room. (I had meant one line for every element, with its name in it: the deep's sentences were better than any
such line, and are kept as they were.)

## The first slice: sound

- **The crypt:** the beast of the bone-house is heard from the crypt, in the dark too, by the way it would be met by.
- **The deep:** every band is heard, and smelt, by the one construct and by no line of its own. About a quarter of the
  ways to a band are shut when a life first comes to them, and it is heard as they are opened.

## Built, tried, and left for rows of their own

Three more were built on it and played in a tiny crypt, and are not in the game: they are rows OR-13590 to OR-13592.

- **Thunder** (OR-13590): `sound_carries` loses its one room, and whoever hears a great noise comes one room nearer to it,
  by a way they can go. It took one rule, no longer than the old one.
- **Smoke** (OR-13591): what smokes when it is put to the flame burns an hour, and fills the next room after ten minutes.
  A beast that breathes leaves its den for good by a way with less smoke; with none, it comes out at whoever waits.
  What it lacked: the lit row led straight back down into the smoke, and staying in it cost a company nothing.
- **The church's trapdoor** (OR-13592): shut, it keeps the smoke down; left open, the priest is put out on the green.

## What I did not do, and why

- *Facts written at each place reached, by rules:* a rule fires once a pass, so a sound would need a rule for each step;
  and every door, death and walk would have to take back what it had written.
- *New grammar (`Spreads smoke …`):* it would lower to the same three facts, and be one more thing to learn.
- *A strength for each giver:* a whisper and a thunderclap are two elements with two names, which the page wants anyway.
- *A field over the whole country, kept and mended:* a cache with an oracle, to save a walk of a few rooms.

Nor water, which fills a place and stays: a level is a store and not a strength. Nor light yet, whose reading in
`benighted` every page asks (OR-13593).
