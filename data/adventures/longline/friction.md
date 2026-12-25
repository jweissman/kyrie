# The Long Line: friction

## Creative intent
A funeral kite, a correspondence kept for thirty-one years across a tide-race by kite-line, and the one afternoon and dusk in
which the people who loved the dead woman have to decide who carries her out and what to tell the person at the other
end. Physics is the clock: kites go out to the Anvil only on the dusk land breeze, and come in on the day sea breeze. Nothing
here is a ledger or an obligation; the debts are kindnesses (a rag for the tail from each). story.md holds the first pass of
the fiction.

## What works
- The messenger exchange: three honest ways to treat Aldith (the truth lights a beacon, a kind lie brings her across in a coracle
  and takes the line from the town, silence lands a rider on a dark rock), each a different last evening.
- Preparation is deterministic where it should be (rags, bait, skiff, Merrin's lesson) and rolled once, at the launch.
- Five riders/ways: Merrin, Ysolt (after Merrin gives leave), Corvin (after he reads), you (after Ysolt's lesson), nobody.
- Eleven endings; each journey is a test (test/longline.test.ts, test/fixtures/longline/journey.json).

## Incomplete or weak
- **Not verified in a browser.** `bin/kyrie preview` served (HTTP 200); nobody looked at the pages. No human play.
- Untested journeys: you ride, Corvin rides, Merrin's gull decoy, Aldith-ashore with Ysolt's silk, torn_reel by name
  (torn without skiff is covered, the Corvin/you rides only by lint).
- Endings are final and unconditional text, so an epilogue cannot vary by earlier choices (the pattern sold to Ysolt, the veil)
  without a combinatorial ending per variant. Ysolt's pattern and Hale's veil therefore end up as observations only.
- The ledge of the Anvil is a place nobody can stand on, since landing ends the story. Aldith's ledge talk was cut.
- Start is at eight in the morning, so the first afternoon is a wait. The kite appears at 13:00 and the player has to burn hours.
- Several topics (Merrin's request for leave, the Hale argument) are single checks without a good "failed and tried another
  way" path beyond retrying.
- The ride check is the player's wayfinding roll, not the rider's; the label does not say so.
- Not added to data/adventures/countries.json (a global registry): the adventure plays by its standalone campaign only.
- The Ysolt silk price (patternSold) has no consequence beyond an observation.

## Authoring difficulties
- Talk takes no time, so anything that costs hours must be a SITUATION ... with <person>, separate from the topics.
- `[unless f(party)]` is not accepted; `[when not f(party)]` is. Error texts name the mercy file, not the fix.
- A Kind cannot be counted (`quantity(party, kind)` is refused); a Measure on a thing was the workaround for the tail.
- `On failure { Time … }` is not permitted, so a failed roll can only cost the action's own time.
- Persona manners and words are closed lists found only by erroring (defiant, gruff, charm were all refused).
- Time starts at 08:00 with no way for an adventure to set the first hour.

## Proposed Kyr/Deem improvements
- A way to vary an Ending's text by facts (`[if ...]` inside), or ending epilogue chains.
- A scene `holding`-count phrase, and a failed-check time cost.
- Let an adventure declare its starting hour.
- List valid manners and persona words in the lint error with the nearest match.
