# The Skirl: notes

What it is for, who comes to it, and what is open.

## Before you hand it in

```
The author's path (doc/authoring/checklist.md), in this order:
  bin/kyrie names <Surname> <Place> ...           is each name free, across every adventure?
  bin/kyrie lint data/campaigns/skirl.campaign.json   does it load and lint clean?
  bin/kyrie play data/campaigns/skirl.campaign.json --choices   does it play as you meant, by hand?
  bin/kyrie inspect --why fact data/campaigns/skirl.campaign.json "<fact>"   why is something so, or not?
  bin/kyrie reach data/campaigns/skirl.campaign.json --detail   what does a curious player never reach?
  bin/kyrie voice repeats data/adventures/skirl   which of your phrases come again and again?
  KYRIE_ADVENTURE=skirl bun test test/adventures.test.ts   do its specs (specs/) play as written?
  bin/kyrie verify skirl [--played "who, when, how far"]   all of it at once, before you hand it in
People or scenes in files of their own, if you like: bin/kyrie new character <id> --in skirl [--major|--companion|…], bin/kyrie new scene <id> --in skirl.
```

Human play is evidence of its own: say who played it, when and how far (`--played`), or verify says none.

The campaign's company is a test company of one, Tester: no line of the adventure names them, as no line names a player's company (a player comes with their own).

## Integration (integrate-1202)

Studied whole. A province now (countries.json), placed after the first country filled: south, the Skirl, on heath and fell, its marker the cantor; the first town's lead after the first return (a carter's cask of wedding perry on the green, asked of the innkeeper) aims there. The wedding went down the Steps at dusk on the first day while saying "the second": it goes at dusk on the second day. Its dialogue cut within every prose rule (14 faults to none). Six talks whose words were all they did teach what they tell; what Philomena says of the wedding is an aim toward the cantor, and once the Span is up, toward the wedding at the lip. Hesper Rennick is Gwenllian Rennick, Odile Pauncefoot is Philomena Pauncefoot and Cantor Ambrose is Cantor Ursula (the given names many others'). Its test/skirl.test.ts is its folder's specs now (specs/span.kyr, specs/mended.kyr; 13). Friction carried: OR-7222 (its thin parts), OR-7223 (its Kyr proposals), OR-7226 (a closing mark after a dash curled as opening, a defect).
