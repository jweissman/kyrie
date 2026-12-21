# The r5 builder's brief, and the unlanded experiments (the owner, 28 December)

Verbatim, in order:

> You are the r5 builder for Kyrie. Read, in order: doc/BIBLE.md, AGENTS.md, doc/DECISIONS.md, doc/architecture/mission-22/beta/r5.md, critical-paths-2026-12-28.md and handoff-r5-builder.md. Nothing else unless a task needs it.
>
> Work the critical path in its order. Keyed choice everywhere (OR-10361), then the trust floor from the cold-play caps, then property specs for the adventures lifted first, then the start in the page under a snapshot, then RegionElements and the first generative chain. Before starting anything, name the path step it advances. If it advances none, don't do it; file it, or tell me.
>
> Every day, report readings rather than activity:
>
> cold-play caps, and Return and Variety;
> the slice's P0/P1 count;
> the start time in the page;
> the variation census;
> the share of landed commits on the critical path.
> Rules of work:
>
> You are the only builder. Land small, through the queue, with a full-lane CI run before any change to what a page offers, the rules, data, fights or lives.
> Delete as you go: when a note is superseded, archive it the same day. Don't grow doc/.
> My new asks go verbatim to asks/ the same day and into DECISIONS.md as a DR entry, and nowhere else.
> Take ordinary calls yourself and report each as a trade-off. Bring me only direction-level and artistic choices, and keep the bible's §9 list of open decisions current.
> Measure before you claim. If a number is estimated, say so.
> r5 ends on its readings, in about a week, never on an open tail.

> Most of what isn't landed I think are experiments that shouldn't be merged due to not being better than what's already there

**The builder's reading:** r5's order is the critical paths' five nodes, and nothing is started that advances none.
The daily report is five readings, not a list of work. The paused builder's `r5-*` branches are not a source to
cherry-pick from: node 1 (OR-10361) is built fresh from main and measured against what main does now.

**Rows:** none new; the brief orders OR-10361 and the rows critical-paths-2026-12-28.md names.
