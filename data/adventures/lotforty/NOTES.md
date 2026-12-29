# Lot Forty-One: notes

What it is for, who comes to it, and what is open.

A sale is two clocks and a floor. Lot 6, a dead joiner's tools, is called at eleven; Lot 41, the cellar, at three; and
under the parlour sits Tuck, a giant fostered by a human house, who has held up a cracked beam for nineteen days because
he was told to "till I fetch the carpenter". Nobody can let go of anything. The answer is small and literal: somebody
must be the carpenter, with the carpenter's own adze, which he knows by its ring. (The story as it was first told, and
the author's report, are kept on the branch adventure/lotforty, b1a8f9622e.)

- **Its days** are the company's. The sale is on the day it comes, or on the next where it comes after ten, and then the
  day before is a viewing. The book can be kept for Mr. Whistler from ten to eleven, and teaches the hand Mr. Spick
  answers to, as watching him does. Lot 6 stands till noon, or till one where the dealers are at odds or the company has
  kept the book. Lot 41 stands from three to four, or till five once Wennie is at work under it. At five the room goes home. At night everybody but Dilys and the two
  giants is down in Pelle, and Dilys lets a bed.
- **Its ends** turn on two things: whether Tuck is let go (the post wants Wennie, and she wants the chest), and who has
  Lot 41: Gurda, by the salt she pays in; nobody, by Mr. Whistler's word or by Mrs. Nutting's; or Mrs. Nutting.
- **The chest** is thirty gold against the ring, ten while the ring is split, or sixty of Mrs. Nutting afterward.
- **What stands after it.** Tuck answers the letter from Dun Rì that came for Mother Peverin. The nine keep the house
  where nobody bought the cellar, and Rue is in the kitchen. The roof, if it came off, is in the next field.

## Before you hand it in

```
The author's path (doc/authoring/checklist.md), in this order:
  bin/kyrie names <Surname> <Place> ... --in lotforty   is each name free, across every other adventure?
  bin/kyrie lint data/campaigns/lotforty.campaign.json   does it load and lint clean?
  bin/kyrie play data/campaigns/lotforty.campaign.json --choices   does it play as you meant, by hand?
  bin/kyrie inspect --why fact data/campaigns/lotforty.campaign.json "<fact>"   why is something so, or not?
  bin/kyrie reach data/campaigns/lotforty.campaign.json --detail   what does a curious player never reach?
  bin/kyrie voice repeats data/adventures/lotforty   which of your phrases come again and again?
  bin/kyrie test lotforty   do its specs play as written (data/adventures/lotforty/specs)?
  bin/kyrie verify lotforty [--played "who, when, how far"]   all of it at once, before you hand it in
People or scenes in files of their own, if you like: bin/kyrie new character <id> --in lotforty [--major|--companion|…], bin/kyrie new scene <id> --in lotforty.
```

Human play is evidence of its own: say who played it, when and how far (`--played`), or verify says none.

The campaign's company is a test company of one, Tester: no line of the adventure names them, as no line names a player's company (a player comes with their own).
