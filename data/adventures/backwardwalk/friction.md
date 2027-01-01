# The Backward Walk: friction

## Intent
A small adventure about forty-four years of a wave across a gorge. Sabine Tholl (rope-dancer, 71, going blind) wants to walk a rope her brother Corin cut; the rope has to be laid by three walkers going backward in a dark shed, hauled across by sisters who must not look, and crossed in the one hour the wind drops. The hidden centre is that Sister Ide asked for the cut. Whether Sabine learns it is the player's to decide. Rope quality (hemp x third walker) decides whether she crosses, hangs in a parcel ring, or falls. Story first draft: STORY.md.

## What works
- Three routes to the hemp (Corin's loft, Fendler's window by gold or by telling her why, junk), two to Corin's consent (Sabine "hiring" him, or Ide's secret), two to Sabine's strand (the loft, the truth, or a check). Different combinations give visibly different lays and four endings, plus guarded lines for truth told, rope kept, hemp from the loft.
- Mother Caing's fear and the backs-to-the-wall answer; Ide's "I would sooner watch her walk than watch her stop".
- Rope strength is in the world (`strength`, `sound()`) and is *heard* by plucking the post, so the company can learn it is bad before deciding to hold Sabine back.

## Verification
`bin/kyrie verify backwardwalk`: compiles, lint clean, 10 specs pass (journeys for all four endings, the truth path, the stopped ending, the empty run). Reach (greedy) saw 30/37 topics and only the_hand; the rest are covered by the journey specs, not by reach. Preview served (HTTP 200) but I did not look at the page or play it in a browser. No human play.

## Incomplete / weak
- **Timing is slack.** A company that moves well has the rope hauled by 5:40 pm on day one and then waits a night. The slack is day two, 6 pm; the pressure is in the lay (5 h, gated by hemp, consent, walker), not the clock. A same-day slack would be tighter but depends on arrival hour.
- No Fendler-free-hemp, persuasion-won strand, hild_stay success, or sab_stop success is walked in a spec beyond what's listed (hild_stay is a "one try" check: a failed roll cannot be retried).
- Sabine's truth is told only through the company; Corin and Ide never speak. The lay scene is events only (no choices inside the lay).
- Dob Fendler and the lay itself have no choices of pace or tension; strength is a sum.
- Not registered in data/adventures/countries.json (a global registry I left alone), so it plays from its campaign but is not met in a generated world.
- scene lint advice (about 125 items) is mostly "overused word"/clause notes on dialogue that I left; ide_who is flagged inert.
- 'Sabine has nothing more to say to you now' shows when she walks off; fine but blunt.
- Hild's "rope stays" only changes an ending line.

## Authoring difficulties
- Getting a walk's starting room right in specs was the most costly part; a way to say "from wherever" (or a spec step that reports the room) would help. `?` optional steps did the job.
- `Set x to n` inside a scene topic works but is undocumented in the scene section.
- A Grave action prints "asked first" in play but specs accept it silently.
- The day count is 1-based (`=day 2`), which is not said next to the step table.

## Proposals
- Kyr: a "craft" action with a running sum (strands, pace) instead of hand-built Relations/Measures.
- Deem: a table of lay-scene variants by walker and hemp (the shed's talk is the best part and it is hard-coded).
- Scene: allow choices inside a timed EVENT (a lay "in progress" page).
