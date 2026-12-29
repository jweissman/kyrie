# Friction: The Wake at Kettlewarm

## Intent
A warm, odd, funny-sad piece about what a village owes a neighbour it has been using as a stove. The dragon is not dead:
she is testing whether anyone loves her or only her warmth, and a wake is the one place people say true things to
someone who cannot answer. Patience is the clue (an hour at her side, where the village sits twenty minutes). Three
ways to stop the cut (buyer's honour, a bluff on the old Slaying, stolen knives), five true things to say to her, one
quiet climax where she speaks. Deliberately not about ledgers or inspection; the buyer is a mourner with a rule.

## What works
- The hour: a plain wait with no roll that rewards attention. The strongest moment.
- Quail's route: knowing her secret opens the door without a check.
- The third dusk answers the truths the player actually said (guarded lines).
- Journeys (specs/first.kyr): hour, stay, rise, cut, left-to-her, knives, baker armed. 11 pass.
- verify: compiled and lint clean; reach 23/23 topics, 5/5 rooms; e_rose and e_cut reached by greed.

## Incomplete / not satisfying yet
- Not placed in any country: countries.json untouched (a global registry), so it plays only as its own campaign.
- Gaul's bluff and the dice routes (q_bring_hard, bluff_gaul, take_knives) are not walked except knives, and that
  spec depends on seed c (seeds a, b, d fail the stealth roll). The bluff itself has no journey.
- Wystan never travels with the company (`joins` needs the people package, which duplicates acts); he is moved by an
  assertion. So the baker does not ride out visibly with her except in ending prose.
- Consequences after the ending are prose only; nothing keeps Wystan gone or the Rows cold. Needs a world-keeping pass.
- Dialogue still trips the prose lint's advice (long turns, clause chains). Not read aloud by a human; no human play.
- look_eye is an inert set-piece; knivesWatched is write-only; objectives repeat discovery wording (voice repeats).
- Deem was not used. Honest gap: nothing varies between runs but dice.

## Authoring difficulties
- Scene speaker must be a cast member: a silent dragon had to become a PERSON, and a PERSON is talkable ("Talk to the
  Brazier"), which has no good way to be silent.
- `settled`, `unasked` collide with shared rules (found only at lint/verify).
- Measures are nullary (heardTruths() not heardTruths(party)), found by error.
- Walking a clock-gated ending needs `=until` on a query; dice make specs seed-brittle.

## Proposed Kyr/Deem improvements
- A narrator-only speaker for a presence that cannot be spoken with.
- `joins` should not require a conflicting package; a lighter "walks with you" form.
- A spec way to say "this check succeeds/fails" instead of hunting seeds.
- Name-collision check at scene lint, not later.
