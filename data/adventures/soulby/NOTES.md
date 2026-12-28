# The Hill Goes Home: notes

What it is for, who comes to it, and what is open.

A grief story played as a matter of three days. A hill that has stood for six hundred years walks after the bones of the
shepherd who sang to it. It is not angry. She hummed a last verse every evening and never gave it words, since then it
would have left her; it is waiting to be told that it may. Six people each hold a piece of that (three verses, the pipe,
the hour, the truth), and the hardest is for a nine-year-old to decide. (The story and what it cost to write are kept on
the branch adventure/soulby, 83e3401adf.)

- **Its days.** They are counted from the one the company comes on. The Fair opens on the third, and the hill comes that
  night and sits at midnight. What people are asked for takes hours; Posy asks the hill on one night and it has thought
  by the next; the bones are lifted after dark, and are back in the grave at daybreak if they are not in the Bed.
- **Its price.** The hill comes to meet the bones by the straight way, over eleven rows of the damsons, unless Posy walks
  in front of it or it has been sung to.
- **Where the hill is** is one fact (`standsBy(hill, …)`, hill.kyr), and one way up it goes there with it.
- **What stands after it.** Where the hill came to rest; the trees, which can be stood up again; Gerrold's barn, if it
  was paid for; Posy in the hollow; and Dorrit Sedgwick, who is going to Dun Rì.

## Before you hand it in

```
The author's path (doc/authoring/checklist.md), in this order:
  bin/kyrie names <Surname> <Place> ... --in soulby   is each name free, across every other adventure?
  bin/kyrie lint data/campaigns/soulby.campaign.json   does it load and lint clean?
  bin/kyrie play data/campaigns/soulby.campaign.json --choices   does it play as you meant, by hand?
  bin/kyrie inspect --why fact data/campaigns/soulby.campaign.json "<fact>"   why is something so, or not?
  bin/kyrie reach data/campaigns/soulby.campaign.json --detail   what does a curious player never reach?
  bin/kyrie voice repeats data/adventures/soulby   which of your phrases come again and again?
  bin/kyrie test soulby   do its specs play as written (data/adventures/soulby/specs)?
  bin/kyrie verify soulby [--played "who, when, how far"]   all of it at once, before you hand it in
People or scenes in files of their own, if you like: bin/kyrie new character <id> --in soulby [--major|--companion|…], bin/kyrie new scene <id> --in soulby.
```

Human play is evidence of its own: say who played it, when and how far (`--played`), or verify says none.

The campaign's company is a test company of one, Tester: no line of the adventure names them, as no line names a player's company (a player comes with their own).
