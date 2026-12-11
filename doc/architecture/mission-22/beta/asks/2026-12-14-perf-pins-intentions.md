# The owner, 14 December (evening): performance to playfeel, Fun Friday pins, people as a world query layer

Verbatim:

> - How is performance doing? Maybe you could make your goal today to close things out there, or to round out the
>   architecture/language improvements to actual gains in playfeel (getting rid of generated Kyr in the runtime would be
>   good if only to enable authors to make experiences as connected and powerful as the deepworks)
> - We should add at least a few activity/experience pins for fun friday from the pleasant activities list
> - Just thinking but -- we had an idea that we could make conversation very general over people (maybe voiced
>   according to setting and social class etc); in other words to use people as a general world query layer ("the
>   nearest X" is the simplest version but I'm sure we can think of other things). But individual objects in certain
>   cases could be instruments (clairvoyant spells too). However the real thing here would be a more general language
>   around intentions, contexts and sensible possible interactions. It would be nice to have simulationism be one of the
>   "shocking depths" here overall

## Where performance stands (CI's baselines, scripts/quality/baseline.json, against beta's targets)

| | CI | target |
|---|---|---|
| a decision, median | 17 ms | under 15 ms |
| a still turn, median | 63 ms | under 30 ms |
| a journey leg, median | 17 ms | under 5 ms |
| an act settled on the page, p95 | 152 ms (local) | under 300 ms (met) |

The cost is breadth, not a hotspot (turn-breadth-2026-12-14.md): the screen works out every view every turn. The
views framework (OR-8587) moves them out one by one, each held by an oracle.

## Rows

- Performance: OR-8587 (the views drawn when drawn), with its two held commits to land once the mended core sheet
  pictures them.
- Generated Kyr out of the runtime: OR-8360's census (161 sites read back; a drawn world writes and parses 3,738
  declarations, CI's `text`), each family moved to values as the Persons were (0 → 810).
- Fun Friday pins: by fun-fridays.md's own ruling no register rows; its coverage record is their accounting.
- People as a world query layer: OR-8358 (talk as a query of the world, 12 December). The wider language of
  intentions, contexts and sensible interactions, with objects as instruments and simulationism as a shocking depth:
  OR-8595.
