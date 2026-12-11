# Light and sound magic: what we have, what the SRD gives, what to build first (14 December)

*Research for the owner's Fun Friday asks (the light and sound mages, the Hologram Mage: asks/2026-12-14-hologram-mage.md,
OR-8573), read against the two designs of 12 December (doc/design/lights-2026-12-12.md, doc/design/sonic-2026-12-12.md)
and the catalog as it stands on main. The lead's findings and recommendation.*

## What the catalog holds today

| | In the catalog | Absent |
|---|---|---|
| **Light** | conjure light, dancing lights, flare (dazzled, this week), daylight, sunburst, prismatic spray, solar flare; and of illusion, blur, invisibility, minor image, maze | light, color spray, hypnotic and rainbow pattern, glitterdust, faerie fire, sunbeam, searing light, continual flame, prismatic wall; silent, major, persistent, permanent and programmed image; mirage arcana, project image |
| **Sound** | silence, command | ghost sound, sound burst, shatter, shout, greater shout, wail of the banshee, sympathetic vibration, blindness/deafness, ventriloquism, message, whispering wind |

So light has a working spine (its conditions begin with dazzled), and sound has almost nothing: the sonic caster starts
from zero spells.

**Conditions** (the census of 12 December, doc/design/conditions-2026-12-12.md): dazzled is in; blinded and deafened
are *divergent* from the SRD; dazed and fascinated are *absent*; frightened, panicked and shaken are *collapsed* into one
fear. Light needs blinded and fascinated; sound needs deafened and stunned (stunned is in, adapted).

## Two findings that change the plan

**1. Illusions are not modelled at all.** *Minor image* is in the catalog and marked unsupported: "Summoning with the
phantasmal aspect is not modelled … No effect Kyr can execute". No figment can exist in the world today, as a thing
perceived and not true. That is the Hologram Mage's whole subject, and it is the engine gap to close first.

**2. *Maze* is already a status, and its demiplane is nowhere.** `mazed` banishes its target for up to ten minutes; the
world never sees where it goes. The owner's labyrinth is "designed to resemble the tangled dimension that _maze_ sends
you into". If *maze* sent a creature to a place the world keeps, the guru's labyrinth would be that place: a creature
mazed in a fight is somewhere the company can later find, and the paragon quest begins in a spell's side effect.

## The SRD's illusions are already indexed by sense

The SRD's own ladder of figments is the Hologram Mage's ladder, sense by sense:

| Spell (SRD level) | Senses it fools |
|---|---|
| ghost sound (0) | hearing alone |
| silent image (1) | sight alone |
| minor image (2) | sight, and a few sounds |
| major image (3) | sight, sound, smell, heat |
| persistent, programmed image (5, 6) | the same, lasting or triggered |
| permanent image (6) | the same, for good |
| **simulacrum (9 in Kyrie, the owner's call)** | a figment of every sense held together: a thing |

And the SRD's rule for seeing through one is the labyrinth's mechanic: a figment is *disbelieved* (a Will save) by one
who interacts with it, and a sense it does not fool exposes it at once. A wall that is a figment of sight alone
gives back no echo: whoever sounds it knows. The two-sense labyrinth proved in a tiny world today
(test/small/two-sense-labyrinth) is this rule with the senses as facts.

## The engine's first piece: a figment, by its senses

One capability serves the light mage, the sound mage, the Hologram Mage and every SRD illusion:

- **A figment is a thing in the world marked as perceived by some senses and not others** (a relation: what it fools,
  `fools(figment, sight)`), never a true entity's properties. It stands where it was cast and lasts its duration.
- **Each sense the company has tests it:** an act that sounds, touches or looks hard checks what the figment does not
  fool, and finding it false writes that it is known false (durable: what the world keeps).
- **Disbelief** is the SRD's Will save when a figment is interacted with, the same act's outcome.

Once figments exist, the spells are data: *ghost sound* a figment fooling hearing, *silent image* fooling sight,
*minor image* both, and the labyrinth's walls are figments whose senses its author chose.

## The first slices, ordered

1. **Figments by sense** (a new row): the relation, its duration, its disbelief, and two spells as data, *ghost sound*
   and *silent image*. Held by a tiny fragment like today's labyrinth, its walls now cast, not hand-written facts.
2. **Light's first slice** (OR-8334), on the conditions it needs: blinded mended to the SRD and fascinated added
   (OR-8345, OR-8346); then *color spray* (blinds and stuns by hit dice) and *glitterdust* (blinds and outlines the
   invisible), beside dancing lights and flare already in.
3. **Sound's first slice** (OR-8348): deafened mended to the SRD; *sound burst* (sonic damage and a stun) and *shatter*
   (sonic damage, and objects broken: the design's "objects as targets", needed by sound before anything else).
4. **The maze's demiplane as a place** (a new row): *maze* sends its target to a place the world keeps, the first
   instance of the labyrinth; the guru and the Hologram path stay M24.

Each slice is held by a fragment spec of its own, the push lane's cost, and each spell enters the catalog through
the same checked form as flare did this week (an `apply` of a condition with its save in Deem's expression).

## What is deliberately left

The Lantern, the Bellwright, the candles, the instruments, the Great Work and the Lost Chord stay as designed
(OR-8337, OR-8338, OR-8349, OR-8350): crafted and epic layers that need the first slices under them. The external
review's hold applies to them; the first slices themselves serve the first dungeon's consequential fight (OR-8129):
a mage who dazzles, blinds and deafens is a fight with more choices in it.
