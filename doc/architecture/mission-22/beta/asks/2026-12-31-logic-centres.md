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
