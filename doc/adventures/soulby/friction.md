# The Hill Goes Home: friction

## Intent
A hill that has stood still for six hundred years is walking after a dead shepherd's bones, and will sit on the village
on the third night. It is not angry. It is waiting to be told it may go, which the one person who could say it never did.
The fiction is a grief story played as a logistics puzzle. Six people each hold a piece (three verses of a song, the pipe,
the hour, the truth); a nine-year-old decides the hardest one and is not a device. Ends: the bones carried home (the hill
kept, not told, and knowing if the child had said yes); the song sung still (the lesser way); the last verse played (the
hill leaves, the damsons freeze); and the hill sat down on Soulby, warned or not. Reserved for the first mention: no ledgers,
no obligations, no bureaucracy; the Survey's measurer is a man delighted that a benchmark moved.

## What works
- Posy. Told gently she asks the hill first and the hill answers; told as a threat she plays, and the ending names who pushed her.
- The bones route is a real wait: the hill walks back at its pace, so the player sits in the Bed listening to the lane.
- The same truth reaches the player three ways (skipping rhyme, Gerrold's egg-boiling pause, Posy's hum) before anyone says it.
- Journeys (specs/journeys.kyr) hold all seven endings, the two refusals, and the coin.

## Incomplete or thin
- **Talk takes no time**, so the three-day clock moves only by travel, waits and acts; a curious player finishes by watch ~90 and
  never feels the deadline. The clock bites only for a player who waits. Wanted: talk or a topic able to cost time (AU-30).
- Bedded home can be had on day one with no song, no Posy: the cheapest ending is reachable in about 12 steps. Its cost is in
  its ending text, not in the world. A stronger design would make the hill's walk back cross the orchard.
- Not placed in countries.json: that is a global registry and this branch does not touch it. So there is no placed.json; the
  adventure plays by its standalone campaign only. It needs a province entry (side, terrain: probably a green dale beside a march) to be reached in a world.
- Browser preview: served and answered 200 for the campaign; I did not look at the pages (no browser available to me). Nothing seen is claimed.
- Deem: none used. I found no module-local table path simple enough to try; the verses and reeve's refusals would suit one (which verse a villager holds, by seed).
- Fate lines for Gerrold's barn, Tobit's forgiveness and the reeve's coin are only partly in the endings (barnPaid and reevePaid are kept in the world, never told in an ending).
- Hill position is a measure (`reach`) plus passages that open by it; the flank is one place that three paths lead to. A Thing that moves between places by an event would say it better.

## Authoring difficulties
- Names the engine already uses (`law`, `following`, `home`, `let_go`) fail with a clear message, but only one at a time.
- Scene files order matters: a Kyr file naming a scene-declared person must come after it in module.json.
- `Spend N gold` is refused; `Decrease quantity(actor, gold) by N` is the way. Not in the guide I read.
- Nested asterisks in an ENDING break the italic line silently.
- Persons' manners are a closed list (compassionate, acerbic, stoic...); "gentle", "eager" fail late.
- `Observe` wants `as sign` before `when`.

## Proposed
1. A `wait`/`takes` on topics, so conversations can spend the deadline.
2. A moving Thing: `Move hill to green` with a per-place description, instead of a measure plus gated passages.
3. A scene-script way to write an ending variant set by flags (three of my five endings differ by one relation).
4. `kyrie names` should report every collision in the shared rules in one go.
