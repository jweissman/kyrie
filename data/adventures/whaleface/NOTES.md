# A Face for the Whale: notes

What it is for, who comes to it, and what is open.

## Before you hand it in

```
The author's path (doc/authoring/checklist.md), in this order:
  bin/kyrie names <Surname> <Place> ...           is each name free, across every adventure?
  bin/kyrie lint data/campaigns/whaleface.campaign.json   does it load and lint clean?
  bin/kyrie play data/campaigns/whaleface.campaign.json --choices   does it play as you meant, by hand?
  bin/kyrie inspect --why fact data/campaigns/whaleface.campaign.json "<fact>"   why is something so, or not?
  bin/kyrie reach data/campaigns/whaleface.campaign.json --detail   what does a curious player never reach?
  bin/kyrie voice repeats data/adventures/whaleface   which of your phrases come again and again?
  KYRIE_ADVENTURE=whaleface bun test test/adventures.test.ts   do its specs (specs/) play as written?
  bin/kyrie verify whaleface [--played "who, when, how far"]   all of it at once, before you hand it in
People or scenes in files of their own, if you like: bin/kyrie new character <id> --in whaleface [--major|--companion|…], bin/kyrie new scene <id> --in whaleface.
```

Human play is evidence of its own: say who played it, when and how far (`--played`), or verify says none.

The campaign's company is a test company of one, Tester: no line of the adventure names them, as no line names a player's company (a player comes with their own).

## Integration (integrate-1202)

Studied whole. A province now (countries.json), placed after the first country filled: east, Ostrel Mere, on lake, fen and meadow, its marker Mererid Hoyle; the first town's lead after the first return (a carter's crate of Ostrel moonlight on the green, asked of the priest) aims there. Its dialogue cut within every prose rule (37 faults to none). Five talks whose words were all they did teach or give what they tell: Rhodri's winter, Pellick's plan, the tyre-iron (lent when asked, no longer lying on the green), Tippet's reading of the song, Olwen's reason; the wait at the dunes teaches the ebb. A whale told only by its size, and a capstan wedged, are read at the release. Its test/whaleface.test.ts is its folder's specs now (specs/walk.kyr, specs/mended.kyr; 16). Friction carried: OR-7221 (its thin parts), OR-7223 (its Kyr proposals), OR-7225 (a ferry told in the road's voice, a defect).
