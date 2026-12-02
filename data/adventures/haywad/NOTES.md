# A Whale on Skelder Moor: notes

What it is for, who comes to it, and what is open.

## Before you hand it in

```
The author's path (doc/authoring/checklist.md), in this order:
  bin/kyrie names <Surname> <Place> ...           is each name free, across every adventure?
  bin/kyrie lint data/campaigns/haywad.campaign.json   does it load and lint clean?
  bin/kyrie play data/campaigns/haywad.campaign.json --choices   does it play as you meant, by hand?
  bin/kyrie inspect --why fact data/campaigns/haywad.campaign.json "<fact>"   why is something so, or not?
  bin/kyrie reach data/campaigns/haywad.campaign.json --detail   what does a curious player never reach?
  bin/kyrie voice repeats data/adventures/haywad   which of your phrases come again and again?
  bun test test/haywad.test.ts   do its journeys play as written?
  bin/kyrie verify haywad [--played "who, when, how far"]   all of it at once, before you hand it in
People or scenes in files of their own, if you like: bin/kyrie new character <id> --in haywad [--major|--companion|…], bin/kyrie new scene <id> --in haywad.
```

Human play is evidence of its own: say who played it, when and how far (`--played`), or verify says none.

The campaign's company is a test company of one, Tester: no line of the adventure names them, as no line names a player's company (a player comes with their own).

## Integration (beyond2-1201)

Studied whole. Haywad Moor is Skelder Moor (the Still Hours' village is Haywad); the id stays `haywad`. Its dialogue cut within every prose rule (42 faults to none); thirteen talks whose words were all they did teach what they tell, or are seen where they stand (Ledbetter at the wound, Marit on the Back); Ledbetter's fourteen years made eleven; Otty's count said in numbers (nine to fourteen); Hesper's fate goes with her letter. Its specs ported to specs/ (14), the two endings the branch reached by asserting Marit's word played to it instead. Placed by beyond2-1201 as a province placed after the first country filled (countries.json's late, OR-5910): its way in four hexes or more from the first town and off the roads, in on the country's interior land where its side's edge has no room. The first town's lead after the first return, given after the others', aims there.
