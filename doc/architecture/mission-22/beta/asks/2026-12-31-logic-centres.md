# The centres that change all the time (the owner, 31 December 2026)

> Kind of unrelated and not sure you even really have an agent on things like this but -- I still sort of think we should think about massively
> refactoring whatever is going in these logic centers that change all the time and are defect magnets?
>
> ```
>   hotspots   src/campaign/campaign.ts ×84 (3 defects fixed) · src/presentation/glance.ts ×126 (2 defects fixed)
>              src/presentation/affordances.ts ×86 (2 defects fixed) · last 30d
> ```
>
> Ideally each of them becomes a simple integration point with whatever components are being composed there injected

Asked before on 24 and 25 December (DR-387, DR-429).

## What was measured

| | 28 days ago | 14 days ago | now |
|---|---|---|---|
| glance.ts, lines | 526 | 537 | 227 |
| campaign.ts, lines | 465 | 474 | 484 |
| affordances.ts, lines | none | 650 | 700 |
| the fifty files of the aim, lines | 2084 | 2598 | 5698 |

In 30 days 400 commits touched the files of the aim, 324 of them naming a row. By week they were 15 of 268 commits to the sources, 22 of 291,
78 of 508 and 269 of 1525: from one in eighteen to one in six. Of glance.ts's 126 commits, 77 changed six lines or fewer.

Ruled on in DR-704. Rows: OR-14208, OR-14209, OR-14210.

## The longer list, the same night

> Here's the broader list of components with 2+ defects against them -- ofc we should preserve whatever the fixes are, but -- ideally just make
> them churn a lot less by virtue of stucture somehow

With it came campaign, glance and affordances again, and six more. What was found of those, over the same 30 days:

| File | Commits | Why it changes |
|---|---|---|
| src/session/play-session.ts | 69 | it has a part in everything; 11 of pending-placements.ts's 30 changed it too, about what is made ahead and when |
| src/campaign/pending-placements.ts | 30 | the same concern: what is held back, and the moment it is taken up |
| src/campaign/creature-facts.ts | 31 | a new thing that a creature can have is a new branch in one class |
| src/paintings/sittings.ts | 25 | one more reason why this likeness and not that; 10 of 25 with the list of pictures |
| scripts/atlas-census.ts | 24 | 16 of 24 were six lines or fewer: the walk knows the game's rows by heart, and the game moves |
| scripts/continuity-census.ts | 23 | 11 of 23 with the list of what is excused (consequence-policy.ts) |

## What the changes to the aim were for

One in four of the 403 commits, 101 of them, each sorted once by one reader; nothing was run.

| Cause | Of 101 | Would one search have had it |
|---|---|---|
| a way's danger: a foe beyond the company, a drop, a snare | 14 | yes: a price on each leg |
| a need not read: light, coin, a bar, words not learnt | 11 | yes: what an act asks |
| where a thing is, or how it is come to | 9 | yes, with an unseen room as an act that may give what is wanted |
| tried, spent or undone | 8 | yes: what has changed since the last try |
| the page's words: met, ended, why nothing leads | 18 | no; some five, if the search says what stopped it |
| care and manners: a friend asked first, the hurt rested | 10 | no; perhaps four as prices of danger |
| attention: which aim, and what leads while one waits | 7 | no |
| an ending its author forked | 1 | no |
| upkeep: moves, speed, ratchets | 23 | it changed nothing that a player meets |

So 42 of the 78 that a player meets.
