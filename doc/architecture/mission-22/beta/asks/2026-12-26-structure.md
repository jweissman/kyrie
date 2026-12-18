# Superficial fixes, and structure first (the owner, 26 December)

Verbatim:

> This seems to be _finding_ things but I worry we're just issuing superficial fixes. In any case it would be nice to make progress on architecture and maturity today; it sounds like we have more than enough cold play issues for now although it would be good to get a clean run through, that may not be possible _until_ arch/trust/structure are repaired

The lead's call: agreed. Five runs of cold play v3 have each failed. The failures fall into a few families, and each
family is one missing invariant of the engine. Patching the cases one by one leaves the family open, so the next run
finds a new member of it. From here, a cold run's failure is mended only by the invariant behind it, at the one act
lifecycle (PlaySession.command, OR-9503) or the one query a fact has. The cold runs pause until these land. Then one
run of each kind checks them.

The families, from careful-reader v3-1 to v3-5 and impatient-presser v3-1:

1. **The telling written apart from the change.** Examples:
   - a blow told that changed no hit points;
   - "without a wound" after a wound;
   - a charge told that never came;
   - healing, a level or a ration with no word.

   The fight's lines, its summary and the rules' notices are composed by code paths of their own, then compared with
   the world after the fact. The invariant: what an act changed is told from its command's structured delta (OR-9505),
   each change naming what wrote it. This is OR-9912 and OR-9913, then **OR-10210** for the fight.
2. **One fact, several reckonings.** Examples:
   - the goblins' estimate differing between the banner and the row, and from hour to hour;
   - a shrine's banner not knowing the healer who sells there;
   - a "should be won" that lost.

   The invariant: one query per fact, read by every surface (banner, row, gold), keyed by what it depends on
   (OR-9974). A forecast's odds are calibrated against the fight engine itself over the walks' fights (OR-10069). This
   is **OR-10211**.
3. **An act with nothing behind it, and a told event told again.** Examples:
   - "Sit in the straw" doing nothing;
   - a second rest that reprinted noon's hanging in the afternoon.

   The invariant, at command(): an offered act yields a change or a told refusal with its reason, and an event told
   has an identity and is never told again as new. Its identity is the start of OR-9742 (lineage). This is
   **OR-10212**.
4. **Words the world does not keep.** Examples:
   - Myriil's notice by the well, and an inn no row reaches;
   - "in a few minutes" that never came;
   - a notebook's bar that nothing reads.

   What the world keeps (29 November): a lead, a place or a time told in the present is a fact written to the world,
   which the rows read. Otherwise the line is not said. This is **OR-10213**, beside OR-9741 (an obstacle asks for
   what is needed).

The fixers of runs 5 (run5fight, run5world, run5pit) were turned from case patches to these, each landing the first
real step of its family with a contract the told walk reads. Every cold-run row they file closes on the family's
proving spec.
