# The Straw King of Nanthaver: notes

What it is for, who comes to it, and what is open.

Two villages crowned the same stranger on the same day, The Straw King of Nanthaver (adventure/strawking) and The Straw
King of Stallow (adventure/the-tuning-of-saint-orrin), and this is both. The frame is Nanthaver's: the cake, the three
Edicts, a knot of straw on the King's cloak for each house's trouble of the year, the Burning Stone. From Stallow come
three of the knots with their people (the drummer in the miller's loft, the drowned boy and the girl who dared him, the
Reeve), its Edicts, and the day's second half, when anybody may say anything to the King's face.

- **What the world draws.** Four knots of six a year: the Lady's always; the grey mare or the drummer, each with a
  sergeant of its own; and two of the three houses, the wall, the race and the tin. And the sky at dusk.
- **What it is about.** A day's licence mends nothing by being taken: an Edict opens a door, and somebody has still to go
  through it. At the Stone the King may burn the knots, as it is done, or untie them and give each back to its house;
  while they are not burned the day's peace holds, and nobody can be hit, sued or locked up.
- **What stands after it.** The morning after has everybody where the day has left them, with something to say of it.

## Before you hand it in

```
The author's path (doc/authoring/checklist.md), in this order:
  bin/kyrie names <Surname> <Place> ...           is each name free, across every adventure?
  bin/kyrie lint data/campaigns/strawking.campaign.json   does it load and lint clean?
  bin/kyrie play data/campaigns/strawking.campaign.json --choices   does it play as you meant, by hand?
  bin/kyrie inspect --why fact data/campaigns/strawking.campaign.json "<fact>"   why is something so, or not?
  bin/kyrie reach data/campaigns/strawking.campaign.json --detail   what does a curious player never reach?
  bin/kyrie voice repeats data/adventures/strawking   which of your phrases come again and again?
  bin/kyrie test strawking   do its specs play as written (data/adventures/strawking/specs)?
  bin/kyrie verify strawking [--played "who, when, how far"]   all of it at once, before you hand it in
People or scenes in files of their own, if you like: bin/kyrie new character <id> --in strawking [--major|--companion|…], bin/kyrie new scene <id> --in strawking.
```

Human play is evidence of its own: say who played it, when and how far (`--played`), or verify says none.

The campaign's company is a test company of one, Tester: no line of the adventure names them, as no line names a player's company (a player comes with their own).
