# The Spectrum's weather, night and sound: bounds, revisions, listening

**29 November.** The owner, at night: "It would be interesting to see if atmospheric effects (pixel value dragging
for dripping rain) would be more plausible on the spectrum. Especially with audio we could really make a storm come in
or night overwhelm you. The audio should go through several revisions, and validation that nothing in our custom
engine produces anything too loud or fast for human hearing etc."

Later the same day, having put on headphones for it, the owner said: "a bit harsh and painful -- I wonder if it
could be softer, more sombre -- lilting". The owner also asked for "diegetic/procgen music tied to the
region/level/environment".

The rows are OR-2690 to OR-2696.

## What is drawn

The engine's hint is `Frame.atmosphere` (`src/presentation/atmosphere.ts`). It carries:

- **the weather:** clear, rain, storm, fog or snow, read from the sky the world models;
- **wind;**
- **the light:** day, dusk, night or pitch dark, read from the clock and the world's dark;
- **the sky:** open, roofed, or under the ground;
- **where the company is**, and its region's terrain.

Every client eases toward the hint at the same rates:

- rain comes in over a minute and a half;
- a storm's force builds over two minutes;
- night falls a step every six seconds;
- a new sky is drawn at once.

The Spectrum draws all of it on the filtered painting's own cells (`web/reader/spectrum/zx-weather.ts`):

- **Night** steps the cells' attributes down: BRIGHT goes off first, then ink and paper step toward blue and black. It
  comes cell by cell from the edges inward. There is never an alpha.
- **Rain** falls as short trails in each cell's minority colour, with the pixel above each trail dragged down after
  it. A storm's rain slants in its wind.
- **Snow** is single pixels drifting down.
- **Fog** lays a pale paper over the ink of the lower cells.
- **Never lightning.**

The weather is drawn only in the open, and under reduced motion it holds still. The console's line names it (RAIN,
NIGHT). A drawing takes about 1.5 ms at 1280 (p95 2.5 ms), and about 1 ms at 390.

## What is heard

`AyDesk` (`web/reader/spectrum/ay-desk.ts`) is what the worklet plays and what the census renders. It has four parts:

- **The music** plays on one AY.
  - A piece is drawn from a seed, the place and the mood (`Moods.frame`). In play, the mood is the place's, unless a
    fight or a rest overrides it.
  - The place moods are: the inn's fiddle when there are people, the empty hearth, the shrine's bell, a mustered band's
    drum, the singing hall, the levels below by depth, a town, the woods, a marsh, a hold, and the wild.
  - A change of piece is cross-faded over 1.5 s.
  - Night thins the music over a few seconds.
- **The weather** plays on a second AY (`ay-air.ts`), using only its noise.
  - Rain and wind come in slow gusts.
  - A storm's thunder is a low roll eased up and down, never a crack.
  - The weather is quiet: rain sits about 9 dB under the music.
- **The guard** (`AySafety.guard`) runs after every frame.
- **The output stage** (`AyStage`) eases the master gain, caps it and low-passes the result.

## The bounds (AySafety), and what was measured

Every mood is rendered alone and under eleven weathers and lights, for 5 s each at the most gain (1.0). One more seed
is rendered alone and in a storm. A storm coming in is rendered over 45 s. The pins are
`test/features/interface/spectrum-audio.pin` and `spectrum-audio-places.pin`.

| bound | limit | the loudest measured (8 seeds, at the most gain) |
|---|---|---|
| peak | 0.5 | 0.30 (a fight in a storm) |
| loudest second's RMS | 0.125 (-18 dBFS) | 0.075 (-22.5 dBFS) |
| tone | no higher than 5 kHz (the period floored) | guard never needed by the tables |
| noise rate | no more than 14 kHz (the period floored) | guard never needed |
| energy above 12 kHz | 1% | 0.04% (quiet rain) |
| a sample's jump | 0.2 | 0.066 |
| swells of 6 dB a second | 13 | 9 |
| rise of the 300 ms level in 300 ms | 0.05 | 0.048 (a fight) |
| music's energy above 4 kHz | 1% | 0.7% |
| a weather's hiss above 4 kHz, with music | 5% | about 2.7% (a storm) |
| steepest attack (10 ms level) | 0.12 | about 0.06 |

The usual gain is 0.8, set from the census rather than guessed. At that gain the moods' median level is about
-30 dBFS RMS, and every piece holds every ceiling even at the most gain.

## The revisions

Each revision was measured with `scripts/spectrum-audio.ts`, which writes every piece to WAV along with its measures.

1. **r0, the first desk.**
   - The moods were 6.8 dB apart: a fight at -21.7 dBFS, a rest at -28.5.
   - The bass, a buzz in the first octave, held 38–49% of the energy under 150 Hz.
   - Rain was all but inaudible (-47.6 dBFS) and the wind was at -54.
   - The thunder rose to -19 dBFS, louder than the music.
   - A fight in a storm reached the 0.5 clamp.
2. **r1.**
   - The bass went up an octave (`musicOctave`). Its share under 150 Hz fell to 7–32%.
   - The air was made louder (rain level 13, wind 12, thunder 11).
   - It was measured too loud: the clamp was touched and the loudest second went over the ceiling.
3. **r2.**
   - The moods were balanced by `musicLevel`, from six seeds each, to within a decibel of their aims.
   - The flute and choir went up and the horns came down.
   - Rain and wind levels now follow the chip's decibel curve, putting rain at -33 dBFS.
   - The thunder came down to 9.
4. **r3.**
   - The rain sits two levels lower while thunder rolls.
   - The fade-in from silence is slower (master 1 s; a voice's first fade 1.5 s).
   - The flutter measure was moved to 6 dB swells: a note entering over others is a shallower rise, not a tremolo.
5. **Soft (soft-1129, then on this branch).** This answers the owner's "harsh and painful".
   - The chip's output is rounded at 3 kHz and its volume changes are eased.
   - Voices swell in, at levels 8–10.
   - A round bass replaces the buzz everywhere but a fight, and the fight is quieter.
   - No tune goes above E5.
   - Minor modes, slower tempos, and triple time with a rest every two bars.
   - Vibrato is slow.
   - Energy above 4 kHz fell from 1.3–2.8% to 0.2–0.7%. The steepest onset fell from 0.05–0.21 to 0.01–0.06.
6. **Places.**
   - Twelve place moods were added, with soft diegetic voices: a fiddle, a bell, and a low drum played on a tone, since
     the noise is the weather's alone.
   - The air came down about 9 dB under the music.
   - The levels were set again: most moods at about -34 dBFS at a gain of 0.5, a fight, the levels below and the
     shrine further back. The muster bass became held notes, where its gaps had made 0.06 swells.

## Listening sheet

The WAVs are 16-bit mono at 48 kHz, rendered at the usual gain. Their measures are in `measures.md` beside them.

| piece | what it should be | listen for |
|---|---|---|
| title | a slow, minor waltz on the flute or choir over a soft bass | anything still sharp or buzzing |
| town, woods, wild | lilting triple time, the tune never shrill | whether the moods are distinct enough |
| deep1–deep3 | darker and slower as they go down; choir | a muddy bass in deep2 and deep3 (under 150 Hz: 29–33%) |
| inn | the fiddle at the fire | the fiddle's vibrato: slow, not seasick |
| shrine | a bell tolling each bar, ringing down | the bell's strike: soft enough? |
| muster | a low drum under horns | a drum on a tone, not noise |
| fight | the only buzz bass, quieter than before | still too aggressive? |
| quiet-rain, quiet-wind | rain hiss, gusting wind | too hissy, or too quiet? |
| quiet-storm, long-storm-coming-in | the rain thickens over two minutes and thunder rolls in and out, never a crack | the roll's rise: any jolt? |
| long-night-falling | the music thins (third voice, then the tune) over seconds | an audible step |
| long-moods-crossed | each mood cross-faded into the next | a seam |
| tour | title → town → woods → barrow levels 1–3 → night → storm | the whole: is the change of place felt? |

These WAVs were measured but never listened to by their builder. The owner gives the next revision (OR-2695).
