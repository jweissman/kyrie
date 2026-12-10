# The language track unblocked: OR-5201, OR-6503, OR-6504, OR-8067 (13 December)

The owner, 13 December: "spend a cycle deliberately unblocking the language track (or at least derisking things)".
Each row read against main as it stands (after the scene dialect's values, rounds 10 to 19, and the start's profile),
with what blocks it, its smallest first slice, the oracle that proves the slice and the measure that shows it.

## OR-8067: one generated family handed to the bundle as values (P2 → the first of the language track)

- **Blocker: none left.** It waited on OR-7968 (one binding identity per declaration), closed 8 December. The values
  path it asks for exists: ModuleSource's Declared channel, which the scene lowering now uses for nearly every kind
  (rounds 10 to 19, 2 declarations of 3 619 left as Kyr).
- **What the start's profile found (13 December):**
  - A world's writers already make many declarations as values: Observe, Initially, passages, and template fields
    (ModuleSource.observed, initially, passage, field, filled).
  - But each value still travels as a marked line of the writer's text: serialized whole (`JSON.stringify`), parsed
    back (`ModuleSource.read`, `JSON.parse`), with its Kyr twin built eagerly beside it for inspection.
  - The region's files are about 610 ms of a warm fresh start's 3.7 s (RegionWriter.files). Its writers are spread
    thin, 50 to 70 ms each: region works, settlements, gates, border rumours, deep sites, about 200 ms of templates
    filled as text.
- **First slice:** one family (the region's Initially facts, the largest by count: 1 683 on s0) handed to the file's
  `declared` list directly, as `FileSource` already carries them. No marked line, no JSON round trip, and its twin
  written only when asked (a fault, the inspection tool); the family's line path deleted.
- **Oracle:** the module made from the values equals the text path's, fact for fact, across seeds (the scene oracle's
  way: test/scene-values-corpus). A bad value refused at its generator, by its provenance.
- **Measure:** quality's `text` count falls; the warm fresh start's RegionWriter.files and its compile measured before
  and after (a CPU profile of the fourth start in one process, as here).
- **Size:** one round for the first family; the families after it a round or less each, ordered by startup gain.

## OR-6503: an act done with a person (P2)

- **Today:** Kyr still writes a person's presence by hand in 2 119 Requires clauses `at(<someone>, …)`, re-counted
  13 December. Of these, 1 185 in 69 owners were counted on 1 December as an act's participant.
- **Blocker: a decision, not code.** Does the form belong to Kyr (`Action … with <person>`) or to the scene dialect,
  where most new content is written? The dialect's choices already know their speaker; the hand-written presences
  are mostly in older Kyr adventures.
- **The lead's call:** the form in Kyr, since that is where the 2 119 are, lowered to `at(<person>, site)` and the
  act's Speaker, with the codemod converting them.
- **First slice:** the form and its lowering in the parser, one adventure converted by codemod, the corpus digest
  unchanged for it.
- **Oracle:** the corpus digest, fact for fact, after each owner's conversion.
- **Measure:** the count of hand-written presences, a ratchet that only falls.

## OR-6504: an act's price said once (P3)

- **Today, checked 13 December:** the dialect's 218 "for N coin" are a cast's stock (`Sells rations for 2 coin from
  6`), which is already one structured form, the shop's. An act's price in the dialect is a phrase, "(pay N gold"
  (33), and in Kyr a hand-written guard and changes (323 guarded prices in 54 owners on 1 December). So the form the
  row asks for exists for selling, and for acts in neither language.
- **First slice:** `for <n> gold` on a dialect choice (paid to the one it is with, or spent), lowered to the guard and
  the changes the phrase writes today; the 33 phrases moved to it. Then the same on Kyr Actions and Topics, and `using
  up <kind>`.
- **Oracle:** a gold census: every price paid reaches its payee or the void, by the form, over the corpus.

## OR-5201: the page and the engine reading meaning from words (P2, defect)

- **Today:** test/small/text-inference-ratchet holds 11 word reads and 1 id spelling in web/reader, and the engine's
  own word reads (LineMoments, Narration.shared and tidy, ChoicePrice.lesson, Promotion.allowed). Each has its
  field named in the row.
- **Blocker: none.** It is a list of small, independent cuts, each a field the engine adds and the reader reads.
- **First slice:** the engine's own: LineMoments reading its own sentences back for a moment, a level, a roll and a
  sight. The fields exist since OR-2223 (ExchangeLine.ended, levelled, roll, sight). Then Narration.once, which reads
  "said again in other articles" by words; it could read each line's source event instead.
- **Oracle:** the ratchet falls; the kept traces and the told words unchanged.

## Order

1. **OR-8067:** language and startup at once. The helper takes it after round 36 (KeptParts), as the Kyr-to-zero
   plan's first round.
2. **OR-5201's engine half:** small and independent. The lead takes it in the foreground between landings.
3. **OR-6504's check:** one reading, which decides whether the dialect half is done.
4. **OR-6503:** the parser form and one codemodded adventure, after OR-8067's first family.

## Found on starting them (13 December, evening)

- **OR-8067:** the marked JSON lines are also how a kept country's writings are stored between starts
  (CountryWritings, a country kept to disk), so "values, not text" keeps a serialized form for a kept country; only a
  fresh start's in-memory path can skip the lines. The JSON round trip itself is well under 100 ms of a start, by the
  profile. A fresh start's larger costs are the generation itself, the templates still parsed as text (about 200 ms:
  TemplateShapes) and validation. So the first family's gain is the language track's (no generated Kyr in the core),
  and a modest start's. The start's own levers are the templates as values and validation trusted for writer-made
  values.
- **OR-5201's engine half:** what LineMoments still reads by words is the view from up high (OR-5204). Those lines
  are written by the world's generator (region-sights.ts, vantage.ts) as observation text, then told, then parsed
  back by the narrator to lay the view out. Typed at the source means a sight part on the Observation value, carried
  through Spoken.by to the narrator: several layers, a round of its own rather than a reader's fix.
