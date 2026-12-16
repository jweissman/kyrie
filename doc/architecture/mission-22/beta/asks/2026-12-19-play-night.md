# The owner, 19 December (r4, night): a play on pufopude, four things for the register

Verbatim ("Some minor things to think about, nothing to interrupt your flow for but please do capture them"):

> - Only heroes should choose heroic classes (there should be some items already about this, including a rename of the standings)
> - I'm not sure about the other openings, the one I got was very unclear and chaotic and it felt like I eventually just walked out? Let's keep to one until we're sure we understand what beats are needed and then can work out the variances
> - There a potential companion advertised but then I couldn't ask them (I don't think I had enough coins but in that case it shouldn't be advertised)
> - I got told to go climb a tower at cloudtower (I've been there in previous runs, and there is _not_ a tower there, it's really disappointing) -- but there's no map, so I can't go. Golden path still seems to peter out

The page's report of the play (pasted):

```
commit f3bacb50 · engine 27e6f708e7645635
seed pufopude · scenario world-pufopude.campaign.json
installed canon, region, regions1grows, factors, word1, players, word2, sink, brood, word3, den, word4, tower, word5, quarrel, word6, drover, oxen, word7, circus, word8, arcology, word9, howe, word10, keep, word11, fellowship, word12, walk, word13, raidersHold, raidersFolk, raidersWord1Lead, raidersWord1Name, raidersWord1Teller1, tollKeepers, pricePatron, hole, holearmymorning, origin, labour, standing, arrival
life Averil, human, thief 1 · standing commoner · origin wanderer
at the landing at Streamvillage (region__s1_green) · region region__region · hex 230
time Day 1, 11:12 a.m. (tick 19) · turn 57
last Take your leave of Wat · take_leave(region__s1_th_wat) · engine 10 ms, screen 8 ms, telling 19 ms · page 4 ms · total 24 ms
last 20 acts: go(holearmymorning__mouth,region__s1_hole_hole) | change_thing_spending(holearmymorning__standard_mend,holearmymorning__head) | follow:region__w1_sought | go(holearmymorning__mouth,region__s1_hole_farm) | go(region__s1_hole_exit,region__s1_approach) | go(region__s1_approach_way,region__s1_green) | take-up:factors,players,broodhollow,arcology,boundhowe,silentlord,fellowship,walking,raidersWord1Teller1,toll | go(region__s1_shrine_door,region__s1_shrine) | talk_to(region__s1_priest) | region__s1_rite | region__s1_rite_sun | take_leave(region__s1_priest) | go(region__s1_shrine_door,region__s1_green) | focus:page:1 | focus:page:2 | focus:page:3 | talk_to(region__s1_th_wat) | region__s1_th_game | take_leave(region__s1_th_wat) | focus:page:1
census collided 0 · twinned 0 · pruned 0 · caught 0
timings start 79 ms · 63 decisions, median 54 ms, p90 125 ms, slowest 242 ms
slowest acts: 242 ms travel:region__s1_hole_road (engine 27, screen 41, narrative 49) | 212 ms light_item(region__party_1__candle) (engine 72, screen 104, narrative 34) | 196 ms go(region__s1_shrine_door,region__s1_shrine) (engine 50, screen 35, narrative 110)
median by quarter of the session: 66 ms → 45 ms → 56 ms → 51 ms
earned (nothing yet) · ?earned earns every one
save checkpoint v1 · kept v2
viewport 1438×954 @1x
agent Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36
```

## Filed and done

- One opening: every new life draws the oubliette alone again (the variation stream, at once); the hole, the undercroft,
  the ravine and the adit kept in the data, their knots proved by choosing them by name, drawn again only once the
  oubliette's beats are understood. The census's openings ratchet falls to 1 by this direction.
- OR-8850 (P1): a commoner chose a heroic calling (Averil, a commoner thief); only a hero takes a heroic calling, the
  commoner the commoner's (beside OR-8615, the standings' rename, the direction).
- OR-8851 (P1): someone advertised as a companion who cannot be asked (the company short of their fee): what cannot be
  had now is not advertised.
- OR-8852 (P1): the gold peters out at a lead to "climb a tower at Cloudtower": the tower is not there in the owner's
  earlier runs, and the place lies across the country with no map to go by (with OR-8094, OR-8840).
