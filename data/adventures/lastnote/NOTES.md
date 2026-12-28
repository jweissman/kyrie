# The Last Note: notes

What it is for, who comes to it, and what is open.

A champion handler dies in the middle of a whistle, and her dog waits at her stone for the end of it. The phrase has
three parts, each held by somebody who keeps it back for a reason of their own: the rival who heard her die from
across the dale (the Out), the stone she cut to sing at evening (the Lift), and the granddaughter who left the fold
(the Home). Under it a peat-face is moving, and the Trial's crowd is to sit below it. The phrase, finished, means
"gather everything", and the dog does. (The story and what it cost to write are kept on the branch
adventure/last-note, 2ba78b4ed3.)

- **Its days.** They are counted from the one the company comes on. The Trial is on the third: the walls fill at one,
  the Lady's Run is at three, and the Scar comes down at four. Tamsen's coach leaves that morning at nine. The Stone
  sings when the evening wind rises, and she hums in the yard after nine at night.
- **Where the company stands.** The Run and the Scar are told to a company in the dale, a first line of their own to
  one at the Stone, in the taproom or on the field. The dog brings a company on the field up with the rest. One that
  was away is told by a boy with a hurdle, and one on the Allotment at four, with nobody to fetch it, is struck.
- **Its ends** turn on two things: whether the Reeve is brought to move the field (by persuasion, by lore, or by
  Osmund's word), and whether anybody finishes the phrase, Tamsen or the company with a borrowed bone.
- **What stands after it.** Osmund says what he made of the Run. Tamsen says it was well done. The Reeve gives up the
  drove-master's purse. The course path, the sheep track and the fold road are under the peat.

## Before you hand it in

```
The author's path (doc/authoring/checklist.md), in this order:
  bin/kyrie names <Surname> <Place> ... --in lastnote   is each name free, across every other adventure?
  bin/kyrie lint data/campaigns/lastnote.campaign.json   does it load and lint clean?
  bin/kyrie play data/campaigns/lastnote.campaign.json --choices   does it play as you meant, by hand?
  bin/kyrie inspect --why fact data/campaigns/lastnote.campaign.json "<fact>"   why is something so, or not?
  bin/kyrie reach data/campaigns/lastnote.campaign.json --detail   what does a curious player never reach?
  bin/kyrie voice repeats data/adventures/lastnote   which of your phrases come again and again?
  bin/kyrie test lastnote   do its specs play as written (data/adventures/lastnote/specs)?
  bin/kyrie verify lastnote [--played "who, when, how far"]   all of it at once, before you hand it in
People or scenes in files of their own, if you like: bin/kyrie new character <id> --in lastnote [--major|--companion|…], bin/kyrie new scene <id> --in lastnote.
```

Human play is evidence of its own: say who played it, when and how far (`--played`), or verify says none.

The campaign's company is a test company of one, Tester: no line of the adventure names them, as no line names a player's company (a player comes with their own).
