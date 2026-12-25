# The owner, 16 December (r4, evening): nightlies green, and a preparatory pass for gamma

Verbatim:

> Please keep pushing if you can! Would be really good to get nightlies passing again. Might also be nice to do a preparatory pass over things for gamma -- ideally we hit the full housecleaning/reorganization here, so that ie `data` is broken down into `setting` (global campaign details) and `scenario` with specific stories/adventures. Restoring authorability surface is part of the motivation of this phase too (in addition to getting to a playable experience worthy of the content push, with well-fashioned UI components etc). A lot of the clarity of arch boundaries was to enable more expressiveness in scripting, but that's hardly worthwhile as long as the prose is so monstrous (it would be good to do a massive pruning/decomposition pass); and keep in mind the perf work is intended to improve inner loop before anything else, but also give us headroom to experiment with different kinds of visual processing/motion design, and providing deeper experiences in the players/themes in general since we don't have to cede so much compute time to the engine

## Read by the lead

- **Nightlies green.** Main's last whole night (49749664734) was red in eight jobs, each already a row:
  - browser specs 2/6 and 5/6 (OR-8924, mended on defects15-1221, queued);
  - browser 1/6 and 6/6 (green on every dispatch since);
  - quality, sentences of more than one sense (OR-9440);
  - the world gate's five reds (OR-8103, OR-7114, OR-2016, OR-7128, OR-2823 and OR-2824);
  - the long descents (OR-8921);
  - the funnel, red while the browser lane is.

  A whole night is dispatched on main once the queued branches land, never on a branch.
- **`data` as setting and scenario.** This is OR-8329 (P1, M22-beta; data-layout.md holds its census and its order). In
  the owner's words, `setting` holds the global campaign details and `scenario` the specific stories and adventures.
  Today's `data/scenarios/` holds placement records, not stories: it is renamed or dissolved beside its stories
  first.
- **Authorability restored** is a motive of this phase, beside a playable experience worthy of the content push and
  well-fashioned UI components. The boundaries were drawn for scripting's expressiveness.
- **The prose pruned and decomposed** at scale: OR-9211, the corpus to half a million words, by decomposing stories into
  situations and kits, never by deleting them (AGENTS.md: prune by decomposing).
- **Performance serves the inner loop first** (OR-9508: check:fast took 111 to 168 seconds today in a fresh worktree,
  against the 30 stated). Then it is headroom: visual processing, motion design and deeper players and themes, with
  less compute ceded to the engine.
- **The gamma-prep pass** (OR-9509) is the order these are taken in.

## The owner's second message, the same evening

Verbatim:

> The whole point is to install all the adventures, not to kick them out arbitrarily? In any case, just something to keep in mind about architecture and perf: I keep thinking that if we isolate/lower/cheapen tests to the appropriate layer (without making them vacuous), as well as pruning back full-world tests so they are very few and journey-oriented, we could save so much time. If there were clear kyr-runtime and kyr-player targets I think a lot of tests could move there. Adventure specific tests could be colocated there. We need to break apart the testing monolith somehow

(It answered the lead's plan, gamma-prep.md, whose step 3 had the default setting install only the adventures that
work. Withdrawn: every adventure stays installed. Pruning edits within each story, and the install's cost is the
engine's to cut. The test monolith is OR-9510.)

## The owner's third message, the same evening

Verbatim:

> I mean, I think the full guideline would be -- not only don't _exclude_ the adventures, but _include_ them into the world -- make them accessible. You could start an agent just on that if you like (compactification, hex map etc)

(OR-8125, P1 in the slice since 9 December: every adventure placed in the reference hex with a findable entry. A
helper was started on it that evening, reach-1221.)
