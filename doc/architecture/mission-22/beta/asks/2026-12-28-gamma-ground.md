# The unbuilt two-thirds, decomposition, consolidation, Deem's seed, independent workstreams (the owner, 28 December)

The afternoon after [2026-12-28-retro.md](2026-12-28-retro.md). Verbatim, in order:

> How can we make progress against the 2/3rds unbuilt? How much of that is pure engine work versus content?

> Yeah, I would say please update things so they're consistent, especially AGENTS since every contributor looks there?

> Yes, a big prelude to gamma needs to be decomposing the existing adventures into repeated situations -- you could derisk and propose a strategy there perhaps

> Well, I guess I meant 'decompose' in the sense of -- (a) turn scenes from existing stories into scenario tables you can roll on; (b) reassemble larger stories as frame stories with rollable components and variable elements; (c) extract picaresque stories that don't logically _need_ to be part of a larger mission into a table of picayunes that can be attached to any generated element; (d) assemble more things organically through procgen and world assembly level (a lake gets a fishing-hut generated, which may spawn a fisherman, which may have adventure hooks/history of his own). In the end there should be almost no _literal_ adventures left, and tons of headroom hopefully (we shouldn't count recurring scenario prose towards the headcount basically)

> It would be interesting to think about the overlap with the language expressivity as well as the broader maturity initiative; ie are there changees to architecture or the language itself that would make variation in this way easier to achieve? But maybe good to spin up an agent to investigate this a little more deeply -- possibly even prototype to try to discover what's blocking lifting into repeatable story shapes

> I guess one big thought I'm having is just consolidating docs/memories/guidance to contributors and maybe even purging old docs (anything _already_ archived from previous housecleaning?) -- it would also be good to think about how to begin prep for r5 proper

> Yes, I think so. As long as it's definitively outdated and the actual info is captured _somewhere_. But yes, to the extent we can purge/prune/archive pretty aggressively -- at some point we could also declare register bankruptcy and compact things back down, but probably good to do that very deliberately; that said it could be good to go through feature map and buglist to see if anything is low-hanging

> "Deem ignores the seed" sounds impossible, how is anything deterministic without that?

> I mean, you could do the deem side fix now if you like? There's no formal release process there

> I guess another thought I'm having is -- it would be nice to finish package-extract, once we're actually ready for it of course, but to permit multiple truly independent workstreams (more or less, they'd still fight but we could also design for this -- ie version packages within the monorepo). It would be nice to have an agent _just_ living in kyr-lang and working its issues down

> Please keep analyzing a little bit. Maybe try to synthesize all the architecture documents

**The lead's calls:**
- **The unbuilt two-thirds:** by a hand sample of the open rows, about half content, a quarter to a third engine and
  performance, a sixth the page, the rest instruments. Content waits mostly on the engine's generative units, so the
  engine work comes first (decomposition-strategy.md, "The engine's prerequisites").
- **Consistency:** AGENTS.md made true to the code (layers, packages, Tethys, machine load, the push-lane rule).
- **Decomposition:** decomposition-strategy.md, in the owner's four moves; the story-shapes investigation and its
  prototypes in story-shapes-findings.md. Its correction: counted both ways, 1–3% of adventure words are detachable as
  written; lifting is rebinding state as roles, and threads make it one binding a story.
- **Consolidation:** doc/history and superseded notes archived at the tag docs-archive-2026-12-28, listed with where
  each one's content lives in doc/ARCHIVE.md; the lead's memory compacted. Bankruptcy is a ruling for the owner, with
  the register sweep's rule and counts (register-sweep-2026-12-28.md).
- **Deem's seed:** narrow. Only `lookupUnique` fell back to `Math.random`, used by the Orsino registry's forenames
  alone; fixed in Deem (12cebde), Kyrie's pins moved, KX-02 closed on test/small/deem-unique-seed.test.ts.
- **Independent workstreams:** kyr-lang is already extracted, so the extraction gate does not hold it. Deem is the
  model (its own tests, a pin moved after a full-lane run). Within the monorepo a workspace package cannot be pinned
  at a version, so its independence is a contract: a public-API snapshot that a change bumps, the corpus's lint as its
  contract test, and its own lane and CI job. Proposed for r5's ground; a kyr-lang agent at r5's end or gamma's start,
  working the language aspect's wanted scenarios and the story-shapes blockers (condition and default roles, threads,
  beats). It would amend the one-builder ruling of 26 December, so it waits on the owner.
- **The architecture synthesis:** under way.
