# The Wake at Kettlewarm: notes

What it is for, who comes to it, and what is open.

## Before you hand it in

```
The author's path (doc/authoring/checklist.md), in this order:
  bin/kyrie names <Surname> <Place> ... --in kettlewarm   is each name free, across every other adventure?
  bin/kyrie lint data/campaigns/kettlewarm.campaign.json   does it load and lint clean?
  bin/kyrie play data/campaigns/kettlewarm.campaign.json --choices   does it play as you meant, by hand?
  bin/kyrie inspect --why fact data/campaigns/kettlewarm.campaign.json "<fact>"   why is something so, or not?
  bin/kyrie reach data/campaigns/kettlewarm.campaign.json --detail   what does a curious player never reach?
  bin/kyrie voice repeats data/adventures/kettlewarm   which of your phrases come again and again?
  bin/kyrie test kettlewarm   do its specs play as written (data/adventures/kettlewarm/specs)?
  bin/kyrie verify kettlewarm [--played "who, when, how far"]   all of it at once, before you hand it in
People or scenes in files of their own, if you like: bin/kyrie new character <id> --in kettlewarm [--major|--companion|…], bin/kyrie new scene <id> --in kettlewarm.
```

Human play is evidence of its own: say who played it, when and how far (`--played`), or verify says none.

The campaign's company is a test company of one, Tester: no line of the adventure names them, as no line names a player's company (a player comes with their own).
