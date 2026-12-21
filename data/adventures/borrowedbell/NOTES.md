# The Borrowed Bell: notes

What it is for, who comes to it, and what is open.

## Before you hand it in

```
The author's path (doc/authoring/checklist.md), in this order:
  bin/kyrie names <Surname> <Place> ...           is each name free, across every adventure?
  bin/kyrie lint data/campaigns/borrowedbell.campaign.json   does it load and lint clean?
  bin/kyrie play data/campaigns/borrowedbell.campaign.json --choices   does it play as you meant, by hand?
  bin/kyrie inspect --why fact data/campaigns/borrowedbell.campaign.json "<fact>"   why is something so, or not?
  bin/kyrie reach data/campaigns/borrowedbell.campaign.json --detail   what does a curious player never reach?
  bin/kyrie voice repeats data/adventures/borrowedbell   which of your phrases come again and again?
  bun test test/borrowedbell.test.ts   do its journeys play as written?
  bin/kyrie verify borrowedbell [--played "who, when, how far"]   all of it at once, before you hand it in
People or scenes in files of their own, if you like: bin/kyrie new character <id> --in borrowedbell [--major|--companion|…], bin/kyrie new scene <id> --in borrowedbell.
```

Human play is evidence of its own: say who played it, when and how far (`--played`), or verify says none.

The campaign's company is a test company of one, Tester: no line of the adventure names them, as no line names a player's company (a player comes with their own).

## What this slice proves

- `story.scene` uses claims, testimony and explicit scene flow without private
  plot latches for the witness route.
- `shard.scene` keeps the thing's material states apart from the conversation
  page.
- Mara and the company can make a local witness, loosen the fragment, promise a
  replacement, and hand the shard on.
- The `factors` scenario's single recurring Brother Cavel exports the rubbing
  and the road to Bell Landing when that herald is present.
- The standalone campaign still plays the same local consequences without the
  generated-world clues.
- The unresolved route records that the old rule was removed without a
  replacement.

See the interoperation passes (doc/adventures/the-borrowed-bell/interoperation.md (archived: docs-prune-2026-12-28))
and [the friction register](../../../doc/adventures/the-borrowed-bell/friction.md).
