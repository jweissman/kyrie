# judge: shapes-tafofuwe-careful (human cleric Ifor, a20041fcc)

Read: log.md, report.md, agent.txt, lines.txt and every turn of out.jsonl. There are no pictures (terminal runner). counts.json is not written (OR-8134), so the counts below are my own. The player was kind to the game. I am not.

The round is one expedition, not three. It went out from Fenrun, did the town's chains, entered the cisterns once, cleared the gate-hall and the master sluice, and stopped inside the dungeon with Ifor at 0/10 and the way home gilded but blocked. There was no return home and no second expedition. The two criteria that need them score 0 or near it.

## 1. Failures met (by the table of caps)

Press numbers are the log's turn numbers (T) or lines.txt move order.

- **A control that said nothing of what it did** (caps trust, agency).
  - T71 (the last `follow` of the bats aim): it printed nothing, as the player's own report says. The aim had just turned into "Tell Bryce", and the gold lead stopped without a word.
  - T17/T18 `focus:on` ("Ask Sibyl/Orm to go on"): the label does not say what it does. T8 `focus:on` ("Ask K'nar to go on") is the same.
  - T4 "Say you have come for herbs" gave a bog-myrtle lead with no aim. No place was ever found to gather or sell it, so the lead is a dead end.
  - T71 "Rest six hours" was offered in the still room (T70, it is in the move list) and is gone from the next page. Nothing says why.
- **An act whose consequence went untold** (caps agency, trust).
  - T46 the Wick card slotted into "spells and effects": its effect is never said. The player guessed the tier.
  - T69 `mend`, "bound wounds (Ifor wakes at next rest)": the player's reading, and the wake-up then does not come, because the rest row vanished.
  - T40 the Wizard's "Forever candles, a penny each" and T38 Pelakra's "Rope and lamp oil sell out soonest" invite a purchase. No buy row or ware ever shows, in either shop. The promise is spoken and not kept.
  - T29–T36 Emric says the lamp has no oil and the player carries a flask. The give row appears only after an unrelated topic (the stones), so for seven turns the world seemed to ignore the obvious act.
- **A gold lead that stopped without a word, or an aim that waits on something unsaid** (caps anchors).
  - The going line read "Nothing here bears on your aim now: what it waits on is still to be found." for about 25 turns (T11–T48). It says something, but nothing of where to look. The player wandered the green, the shrine, the stones and back (T27–T33), and the shrine to the stones twice, before the shop and the wizard.
  - T71 as above, the follow with no word.
- **A page with more than four rows** (caps economy).
  - Every town and dungeon page lists 3 promoted rows and then 10–17 rest rows. These include four near-identical "Prepare Confuse/Shadow Cloak in place of Bless" rows and a four-way "Wait…" ladder.
  - T74–T77 fights list 20+ rows (Taunt/Sweep/Cleave ×4 foes). Fights may unfold, but the permutations are noise.
  - T34: Emric's Talk row was found only among the rest rows, so the player took him for gone.
- **A fight won without risk on every try**: not met. T74–T78 cost Ifor 10→0. The player's complaint is the opposite: the danger was not forewarned.
- **A wait remarked on**: none.
- **A softlock, lost state or lie**: not cleanly shown. Ifor is down with the rest row removed and the way back gilded "carried to a healer, first", with no row that does it. That is a stall at the end of the session, and I count it as a near-softlock, not a proven one. No 50 cap applied. Three kinds of failure were met, so the 70 cap applies, and it does not bite.

## 2. Counts (mine)

- 93 moves. Meaningful outcomes: about 30. These are the places first reached (about 11), the people met (about 9), 3 hires and payments, the sturgeon freed, the riddle read, the card, the gems and coin, 2 fights, and the trap spent. That is about 3 presses per outcome, which is decent.
- Wasted presses: about 14. These are 4 bare `look`s, 4 `take_leave`s, 2 `focus:on`, the dead `follow`, the shrine/stones shuttle (T27–T33), the second Oswy topic, and a Pelakra "ask again" that told nothing new.
- Lines repeated: the "Nothing here bears on your aim now…" going line sat on about 25 consecutive pages. No repeated prose sentence in narration that I found.
- Pacing targets (owner, 2 December):
  - Talk by press 1: met. Atlas by screen 2: met.
  - A fight by 5: not met. The robbery was bought off at press 2 and the first fight was press 58.
  - A confrontation by 10: the robbers, bought off, count only as a talk. A real fight came at press 58, well past it.
  - Exploration by 20: met (the mill-race at press 15).
- Counts against scores: the trust and agency scores are low and the untold counts are real (about 6), so they agree. Pacing is low and the count agrees.

## 3. The fourteen criteria

The brief gives only the six new names. The first eight are my reading of version 2's set.

| Criterion | Score | Why |
|---|---|---|
| clarity | 2 | Row labels were plain and the robbery's prices sat on the rows (T0). The `focus:on`, Wick-tier and herb-lead rows were muddy (T4, T8, T17, T46), and the vanishing rows made the end confusing. |
| anchors | 1 | Capped: the dead `follow` at T71 and about 25 pages of "waits on something still to be found". The gilded "going" line did explain Ifor down (T72), which is to its credit. |
| agency | 1 | Capped by the silent controls and untold consequences above. The player did choose among pay, fight and go on at T0, and chose a safe way past the trap at T59, which is the high point. |
| trust | 1 | Capped. A spoken wares promise has no row, a rest row appears and vanishes, and the follow is silent. |
| economy | 1 | Capped by the 10–17 rest rows per page and the 20-row fights. |
| pacing | 1 | The first fight came at press 58 and the first real confrontation after about 50 presses of talk, errand and shop. The player was patient, not drawn. |
| wanting to go on | 3 | The sturgeon chain (T18–T22), the riddle that needed a look (T31–T36) and four named pulls are real. The stalled ending pulls the other way. |
| discovery | 3 | "A closed eye, not a heron" (T32) is a grounded answer. The trap, with a safe option and a "look closely" first (T58–T60), is good design. |
| return | 0 | Never got home from an expedition: no return, no second one. |
| variety | 1 | One expedition. Inside it, the activities differed (a riddle, wax chores, a trap, eels, frogs, bats), but every fight was melee against 1–6 HP things. |
| responsiveness | 2 | No wait remarked and no lag shown. Nothing remarkable. |
| danger | 2 | The bats' 4 and 7 bites took Ifor from 10 to 0 in two rounds (T76–T77), a real risk with a fair-seeming loss. It was not forewarned: "Together they could bring Ifor down" appears only after the attack (T74). The eel fight was without a scratch. |
| prose | 2 | There are voices ("Mind the floor!", Pelakra's "Look after yourself. I mean it.", Avice's "Got 'em!"). Pelakra's wares line and the wizard's prices are the prose breaking its own promises. Nothing was told twice. |
| memory | 2 | Emric warms to the oil (T47), bonds are shown, and the sturgeon wheel turns. No revisit tested whether Bryce, the child or the miller remember the deed. |

Sum: 22 / 56 = 39.3.

## 4. Caps applied

- The two-kinds cap of 70 applies (it did not bite).
- The 50 cap for a softlock or lost state: not applied, because the stall is a gilded way home with no row to take it, and I could not show it to be a true lock. The player stopped there.

## 5. What would most raise this round

The round is held down by the places where the game says one thing and shows another, and these are all small and mendable.

1. Make every control say what it did: the `follow` that printed nothing, the `focus:on` rows, and the herb lead that makes no aim.
2. Give the downed-companion end a row. "Ifor is down, carried to a healer, first" needs a way to carry or rest, and the rest-six-hours row must not disappear in the room where it was just offered.
3. Either give the two shops wares, or have their keepers stop speaking of sales.
4. Name where the gatehouse is. The "waits on something still to be found" line ran for 25 pages while the answer sat under the stones.
5. Forewarn the bats before the attack, since the warning comes only after the first blow.

Beyond these, the round needs the loop it did not reach: carry the 15 coin home and go out a second time, which is what version 2 exists to score.

TOTAL: 39 / 100
