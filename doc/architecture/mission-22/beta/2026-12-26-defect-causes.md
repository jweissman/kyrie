# The causes under the open defects

26 December, after the triage of DR-466. The register held 544 live defects this morning; 349 are left. This page says
what lies under them: which one mend would close the most rows, where in the code it goes, what it risks, and the spec
that would hold it. For the lead and the builders.

The causes were found by reading every live row and, for those below, the code each names. The number of rows a mend
would close is a judgement, not a measurement: a row is counted only where its own acceptance would be met. "First
hour" says whether a new life in the reference game meets it. Causes 1, 2, 3, 4 and 8 were mended the same day, each
with the number of rows that it did close.

| | Cause | One mend closes | Rows in the family | First hour |
|---|---|---|---|---|
| 1 | Anything new anywhere counts as the story moving, so the page leads to the same act again | 8 (mended: 5) | 14 | yes |
| 2 | A line of voice is chosen by manner and bond, and not by what stands between the two | 5 (mended: 3) | 11 | yes |
| 3 | Five scrollers do not use the one cover for a line cut through | 5 (mended: 5) | 22 | yes |
| 4 | Where the aim stops, the page says what bars it, and does not lead to whoever has the opener | 5 (mended: 1) | 23 | yes |
| 5 | The first dungeons' kinds fight by Orsino's numbers | 5 | 7 | yes |
| 6 | A condition is read as it is written, and a name in it is not opened | 4 | 8 | seldom |
| 7 | The scene compiler drops or misreads a line and says nothing | 2 (mended here) | 9 | no |
| 8 | A draw or a cache is keyed without its world | 4 (mended: 4) | 8 | seldom |
| 9 | An act of hours is one step, with nothing told inside it | 4 | 10 | yes |
| 10 | The page reads the world's truth, and not what the company knows | 3 | 8 | yes |
| 11 | The prose names a thing the world does not hold | none; each its own | 10 | yes |

## The first five

**1. The page leads to the same act again.** `src/presentation/led-again.ts:261`: `if (fresh.length) { r.mark++; }`. A
lead is not repeated while the story's mark stands still, and any new fact at all moves it: a torch bought, one more
piece of news told, a way in or out. So a storekeeper was led to some sixty times and a warrior was led to one
question fifty-seven times. Beside it, `timed` (line 75) lets a camp be led again whether or not it healed anyone.

- Mended (26 December). What a lead was led for is what lets it be led again (`LeadBears`): one for the aim, something
  that bears on the aim (a failed try that left its own check easier among it, OR-8094) or another step of it; a talk
  for what they have heard or sell, the company come there again; a way for no aim, something of where it goes or of
  the aim. The mark itself still moves with every new fact, since a place not led from before has nothing else to go
  by. Held by test/small/idle-aim, test/small/way-led-once and test/leaving.
- Rows closed: OR-9576, OR-11163, OR-10845, OR-10843, OR-11721. OR-11329 is left for its other half, that the page says
  when a sleep will do good. OR-8071 is not of this cause: it wants the care to say that no healer can be paid.
- Twelve lives of a hundred acts, before and after: a lead taken again where it was taken 189 times and then 168, a
  third time or more 50 and 39, within ten acts 103 and 87, pages with nothing led 1 and none, aims finished 111 and
  109. The two that finished fewer (s48's warrior, thorn's cleric), read on to two hundred acts, finish 20 before and 21
  after, and lead again 89 times and then 65. The page overrated it: most of what is led twice in these lives is led
  for a reason that had come.
- The first mend tried held too much. With any way out of a new room no longer the aim's, s0's warrior was led by a
  flute in a barrow's recess and finished 7 aims where it had finished 12.
- A company come to a town by night with its aim's way at a risk is led in to a bed, and by the aim straight out again
  (s48's warrior, moves 85 and 86). That is cause 4's: the stop is not known from the next room.

**2. Voices.** `src/narrative/voice-context.ts:18` (`VoiceContext.of`) gives the tables in data/voice the bond, the
manner, the hour and whether someone is held. It does not give whether an errand of theirs is still out, or that they
are in trouble themselves; so Leif, paid, calls "Come back and tell me how it goes!" (data/voice/farewell.json:9), and
a boy trapped by a beast says that nothing is keeping him here (data/voice/join.json:26).

- Mended (26 December). The tables are given `errand` (out, or done: `Processes.given`), `plight`, `known` and `home`,
  and a line may say what its words would be false of (`unless`), which a match on `when` could not; the pans' origin
  says whose town Porthalen is. Beside them, a name is said as far as its first comma, and sights on one bearing
  together. Held by test/small/greeted-by-sight over the tables, and test/voice over Iscoed's three lives.
- Rows closed: OR-8011, OR-7995, OR-8043. Left, each its own: OR-7994 (a merchant's stock answer about the town,
  src/world/town-matters.ts:33), CL-63, and OR-8044, whose acceptance wants a census of Iscoed's topics.

**3. Lines cut through.** `web/reader/stage/scrolled.ts` measures a line shown in part and covers it with a sign that
more is to be read. A scroller had it only by asking (`Scrolled.useCue`), and these did not: `.dialogue .answer >
.choosing`, `.lines` and the upright `.talk .dialogue` (web/reader/talk.css), `.zx-foes` with `.zx-log`, and
`.zx-coming` (web/reader/spectrum.css).

- Mended (26 December). A talk, upright and at a desk, a fight's telling and its newest lines, and the Spectrum's foes
  and what they mean to do now show a line whole or not at all, with the one sign that there is more; the painted
  page's cover is said once, in foundations.css. An outlined paragraph's edge goes with its first line and its last
  (`Scrolled.edges`). Held by test/talk-composed-browser and test/fight-fit-browser at 1280 and 390, and the contact
  sheets' own `cut`, which now measures a scroller inside its borders.
- `useCue` alone was not enough on the Spectrum: with four foes at 1280 there was no room for even three lines of what
  they mean to do together. Four or more are drawn smaller there (`ZxField.whole`), what each means on one line of its
  own.
- Rows closed: OR-10907, OR-11013, OR-11631, OR-11630, OR-8019. The other seventeen are names and captions cut by an
  ellipsis, or a region too short for its words, and each wants its own room.

**4. A stop with no opener.** `src/presentation/aim-led.ts:103` (`stands`) says what bars the aim's way and hands over
to whatever is near. `AimMeans.unshut` (src/presentation/aim-means.ts:71) leads to whoever tells where a key lies, and
passes over whoever sells what the bar wants.

- Mended first, the saying of it (OR-11723): a bar the company stands at, or has stood at, says what it wants and who
  sells it, as one seen from further off did already (`Shut.wants`, `Shut.stood`; test/small/bar-said-again).
- Mended (26 December). From the bar, and from anywhere its way comes to it, the aim's step is whoever the company
  knows sells what it wants, where it has the coin (`AimMeans.opener`), the buying in gold too, and then the way back.
  Whoever is known to refuse the company is passed over, there and wherever a seller is said (`Means.sources`), and
  whoever has gone from where they were last seen comes after the rest. Where nothing it knows of opens the bar,
  another aim held that has a step is offered, in gold (`AimMeanwhile.barred`).
- Two things stood in the way that the page had not named: the lead beside a site is `beyond` or `toward` and never
  `barred`, so that the bar was not known a room off; and a place that had said that nothing there bore on the aim went
  on saying so once its step was somebody there (`WaysOfAim.ends`).
- Row closed: OR-11549. Left: OR-10841 and OR-10842 are their adventures' own, OR-10887 is a company hurt and held in,
  and R11-04 is an aim short of coin. While the one known seller is out, the page says still what the bar wants and who
  sells it, and leads no further.
- Led lives of a hundred acts, with this mend and without it on one build. s7's thief, whose portal at Swallet the row
  names, is led to Usk, buys the shovel, digs the portal out and is through it by the seventieth, where the hundred had
  ended with it shut. The next bar inside it, the Calx Gate, is of the same kind and does not say what its wheel wants,
  and that life goes to and fro before it: 19 leads taken twice, and not 11. s12's mage has a crowbar and Goldford's
  strongroom open by the twenty-third and finishes 4 aims in 44 acts, falling by night on the howe, where one had been
  finished in the 96 before a hired storekeeper stopped the game (OR-12021, mended with this). s4's mage, one of the
  company down, goes round the goblins by another way (13 and 11; aims finished 14 and 14), and s48's warrior is the
  same act for act. On the build before it, ten of twelve lives were the same.

**5. Orsino's numbers.** The kinds in the first two levels of data/generation/deep that no SRD block answers are
listed by test/small/slice-stat-blocks (`owed`, line 38): sixteen of them, fourteen owed by a row.

- Rows: OR-10321, OR-10327, OR-11034, AB-03, OR-4510.
- Smallest mend: one kind a landing, the cave spider first, since the old workings field it in every world.
- Risk: high. Placed together on 26 December, five breeds moved 44 of CI's world walks.
- Spec: slice-stat-blocks, whose list only shortens, and the world gate read before and after.
- Begun (26 December): the old workings' cave spider is the SRD's Small monstrous spider (spider/pit), held by
  test/pit-spider. The row had said the Medium. Over two hundred fights a lone thief of the first level beat the
  spider as it was 48 times in a hundred, the Medium 20 and the Small 74; and the deep's own words, as big as a cat,
  are the Small's. The two at the barrow's portal stone are the same breed.
- What held the rest back is their number. The SRD's dead were placed one for one, and are far stronger than ours.
  Fights won of two hundred, first level, alone or a warrior with a thief beside her:

  | The band | Warrior | Thief | Mage | Cleric | Warrior and thief |
  | --- | --- | --- | --- | --- | --- |
  | two zombies, as now | 73% | 32% | 17% | 56% | 97% |
  | two of the SRD's (zombie/mound) | 30% | 2% | 0% | 9% | 65% |
  | one of the SRD's | 93% | 23% | 20% | 55% | 97% |
  | three ghouls, as now | 11% | 1% | 0% | 10% | 63% |
  | three of the SRD's (ghoul/barrow) | 0% | 0% | 0% | 0% | 1% |
  | one of the SRD's | 19% | 4% | 5% | 33% | 56% |

  So the next landings are one zombie/mound for two zombies, then one ghoul/barrow for three ghouls, each with its
  words made one. The old wolf as the SRD's (wolf/grey) takes a lone thief from 68% to 38%, and wants another answer.

## The next

- **6, names in conditions.** `src/process/process-due.ts:13` and its fellows (days, bars, openings, supplies) take
  `def.when` as written, where `ProcessNeeds` opens it. One reader that gives a condition back opened would close
  OR-11552, OR-11556, OR-11557 and OR-11678; test/small/named-condition-contract is the place. OR-11551 wants a word
  of the language first.
- **7, the scene compiler.** Mended here for OR-11510 and OR-11750 (`ScenePages.unguarded`, test/small/scene-traps): a
  guarded line that would be told whatever holds, and an effect a talk would never do, are refused at their line, and
  a choice marked `[once]` is done once. All 754 scripts and personas still lower. The next is OR-8053: scene-lint.ts
  swallows a file it cannot parse.
- **8, keys.** The caches are mended (26 December). OR-1365 and OR-792 had been met by earlier landings. OR-8711 was
  real: the canon read among one installation's kinds was given to the next, whose own kind of that name means another
  thing (`ModuleCanon.parsed`); and an adventure's head was kept without how its declarations are written, as values
  or as their Kyr (`AdventureHeads.kept`). Held by test/small/kind-definition-keys and test/small/heads-made. The
  draws above ground (OR-11177) have their country in their key: over 40 worlds the wolves of the first den had been
  one kind of wolf in all 40, and are in 7 at most now. Held by test/worlds-apart-above. Every world's travellers,
  gardens and gossip moved once. Of the specs that walk a world three had to be re-pinned: the kept climb of Wren's
  tower, the place where a son wins his first fight (test/honest-start), and which of two Nests is spoken with on
  Gatesend's green (test/voice; the fault it found is OR-12020).
  Left: OR-8740, whose life drawn at creation is keyed by its country's name, OR-10651 and R11-06.
- **9, long acts.** AR-15 is the cause, that a wait does not stop at a warning; BO-06, R9-05 and PL-04 are met by most
  lives. It wants a design, not a patch.

**One set of pictures would settle fourteen rows.** No walk of the contact sheets photographs the map with its route
card, the Spectrum's Options, or a page at Larger text. One that did would show whether NM-03, NM-08, NM-11, OR-6198,
OR-6211, OR-6212, OR-6213, OR-7262, OR-10131, OR-10343, OR-10344, OR-10345, OR-7799 and OR-2863 still stand; none
could be judged from the code.

## The inflow

Between the evening of 21 December and this morning 506 rows were filed in bugs.md, about a hundred a day, and 368 of
them were closed or folded in the same days. None of the 113 at P0 or P1 is left; of the 393 at P2 and P3, 138 were
left, and they are more than the whole rise from 471 to 544, the older rows having fallen by 65. By the words of their
evidence (a rough count) a third came from our own reading of led lives, censuses and gates, a fifth from cold runs, a
fifth from builders in passing, an eighth from reading code, and one in thirteen from the owner. The cold runs' rows
are nearly all closed, eight left of about a hundred. The led lives' are not: 52 are left, most of them one more place
where the gold stops or goes round.

Few of the new rows were false: the triage closed five of the 138. What fills the list is one row for each sighting.
Of the 133 left, 59 belong to one of the eleven causes above. So the rule that would have saved most: **a P2 or P3
found by reading a walk is filed under its cause.** Look for the live row whose code would be mended; if there is one,
add the sighting to its evidence (the world, the life, the move) and take no new id; if there is none, the new row
names the file it thinks is at fault. That would have made about eleven rows of 59. Two lesser rules: a thing wanted
goes to its .feature at once (56 of the 544 were wants), and a census files one row with its list in a data file (28
were one census).
