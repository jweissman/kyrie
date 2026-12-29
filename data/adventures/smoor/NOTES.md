# The Common Fire: notes

What it is for, who comes to it, and what is open.

A town on one fire, on the day it is out. The ember waits in the Hob, under the crag, and the child who carries it is shut
in by a fall that a soot-factor's diggers made with the Master Sweep's leave. Every hearth is a door into the Flue, so the
company meets each house from the inside. The question is small and real: what makes a fire the same fire, and who may say
so. Nobody is a villain. (The author's report is kept on the branch adventure/smoor, cc56f8faf1.)

- **Its day** is the company's: the day it first comes into the square, which it may from six in the morning until eleven.
  Come at any other hour, it finds a rope across the Crag Street and the fires still in. The ember has fuel until three;
  the bell is at six; at seven the Hall goes down with picks, if the girl is not up; at nine it is a cold night.
- **Its ways down** are four: Mossop's word, the Warden told the truth, the back of Tegan's oven, the Almshouse range. The
  Craw, below the Drop, is dark, and Mossop's lantern has a flask of oil with it.
- **Its fires** are four: the ember fed in time; a coal struck in the Hob, told or hushed; the old men's pan, with the
  Warden's leave or past her. Handed a cold pot, she says that she wants a thing that is a fire, and the page leads to
  the Almshouse, where Dorcas may be told so.
- **What stands after it.** Every hearth is lit, nobody goes down a chimney with a fire in it, and Mossop asks how it went.
  Pim is on his quilt. Cressy is gone where he was made to say it, or was let go. Where the company
  brought no fire it was lit at midnight; and where Pim was brought up to a cold hall, Jonty Bodkin's chair is empty.

## Before you hand it in

```
The author's path (doc/authoring/checklist.md), in this order:
  bin/kyrie names <Surname> <Place> ... --in smoor   is each name free, across every other adventure?
  bin/kyrie lint data/campaigns/smoor.campaign.json   does it load and lint clean?
  bin/kyrie play data/campaigns/smoor.campaign.json --choices   does it play as you meant, by hand?
  bin/kyrie inspect --why fact data/campaigns/smoor.campaign.json "<fact>"   why is something so, or not?
  bin/kyrie reach data/campaigns/smoor.campaign.json --detail   what does a curious player never reach?
  bin/kyrie voice repeats data/adventures/smoor   which of your phrases come again and again?
  bin/kyrie test smoor   do its specs play as written (data/adventures/smoor/specs)?
  bin/kyrie verify smoor [--played "who, when, how far"]   all of it at once, before you hand it in
People or scenes in files of their own, if you like: bin/kyrie new character <id> --in smoor [--major|--companion|…], bin/kyrie new scene <id> --in smoor.
```

Human play is evidence of its own: say who played it, when and how far (`--played`), or verify says none.

The campaign's company is a test company of one, Tester: no line of the adventure names them, as no line names a player's company (a player comes with their own).
