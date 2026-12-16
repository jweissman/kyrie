# The owner, 21 December (r4, evening): nightlies green, and a preparatory pass for gamma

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
