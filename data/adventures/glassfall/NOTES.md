# The Night of the Glassfall: notes

What it is for, who comes to it, and what is open.

## Before you hand it in

```
The author's path (doc/authoring/checklist.md), in this order:
  bin/kyrie names <Surname> <Place> ...           is each name free, across every adventure?
  bin/kyrie lint data/campaigns/glassfall.campaign.json   does it load and lint clean?
  bin/kyrie play data/campaigns/glassfall.campaign.json --choices   does it play as you meant, by hand?
  bin/kyrie inspect --why fact data/campaigns/glassfall.campaign.json "<fact>"   why is something so, or not?
  bin/kyrie reach data/campaigns/glassfall.campaign.json --detail   what does a curious player never reach?
  bin/kyrie voice repeats data/adventures/glassfall   which of your phrases come again and again?
  bun test test/glassfall.test.ts   do its journeys play as written?
  bin/kyrie verify glassfall [--played "who, when, how far"]   all of it at once, before you hand it in
People or scenes in files of their own, if you like: bin/kyrie new character <id> --in glassfall [--major|--companion|…], bin/kyrie new scene <id> --in glassfall.
```

Human play is evidence of its own: say who played it, when and how far (`--played`), or verify says none.

The campaign's company is a test company of one, Tester: no line of the adventure names them, as no line names a player's company (a player comes with their own).

## Integration (integrate4-1201, beyond2-1201)

Studied whole, its dialogue cut within every prose rule, its talk mended (every topic and act teaches or gives what it tells; the promise to Ruel an Objective), its names made free (Maugh Doveton, Holin Kettle, Tibyl Sark and Dorrit Calloway are Haskel Doveton, Ruel Kettle, Gilly Sark and Dorrit Merriot: Leaven's Maugh, Lowlight's Holin, the Still Hours' Tibyl, Rejoinder's Calloway), and its specs ported to specs/ (26 pass). Placed by beyond2-1201 as a province placed after the first country filled (countries.json's late, OR-5910): its way in four hexes or more from the first town and off the roads, in on the country's interior land where its side's edge has no room. The first town's lead after the first return, given after the others', aims there.
