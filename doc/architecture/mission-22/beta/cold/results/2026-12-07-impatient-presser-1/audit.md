# Cold triage: impatient presser, phone, 7 December (main d8f374ea, iscoed, Edith)

The round is in /var/tmp/kyrie-cold/2026-12-07-impatient-presser-1/ (report.md, log.md, in.txt, and out.txt, the
page's own words). It is a cold agent's reading at 390×844 by touch, never human acceptance. It was triaged read-only:
the code against d8f374ea (the round's revision), the register against origin/r3-1213 (68a9d373f).

**How presses are numbered.** The page's answer to line *k* of in.txt is block *k* of out.txt (split on `@@ end`),
cited here as `o<k>`. The log's P*n* is o(*n*+1) throughout: P30 is o031, P62 is o063, P134 is o144.

**What the life met.** The adit opening (uncontested), Dai and the badger, then Porthalen: Bran's release, the widow's
bounty, the old stones on the hill, and Leif's churchyard job. In 157 blocks the shot is one (shots/001.png, o051).

## 1. Audit

| # | Finding (report) | The page's words | Verdict | Existing row (origin/r3-1213) |
|---|---|---|---|---|
| C1 | A talk row from the four opens the talk showing the same row again: two presses for one question, every time | o004 `[#1] Tell Dai you will get him out` → o005 Dai's talk, `[#1] Tell Dai you will get him out` (not yet said) → o006 said. The same at o026→o027 (`Ask Bran what happened`), o033→o034 (`Ask Owain how many head came down` → `Ask how many head came down`), o044→o045, o052→o053, o084→o085 (`Oswy Tolley: where his drove went` → `Ask where his drove went`), o140→o141 (`Tell Leif of the dead`). Seven times in 146 presses | **confirmed** | **OR-2324** (P2). Progress line below |
| C2 | P30: "Ask Owain how many head came down" in the customs-house gave only "You set your mind to it."; Owain never spoke | o030 `[#1] Ask Owain how many head came down` (no mark, no note; Owain is on the landing, not here) → o031 `You set your mind to it.`, and `Look closely at the ink (gold mark)` | **confirmed**. The row is the aim's follow row, titled with the aim's words: an act that lies | none (OR-7761 is the terminal's wording only) |
| C3 | "You set your mind to it." is a whole press that only recolours a row; at P57 it recoloured nothing | o026, o031, o062. At o062, after `Take up this aim — A widow will pay her savings`, nothing on the page is gold | **confirmed** | **OR-7761** (the same words, the terminal); the "nothing gold" half is new row N1 |
| C4 | The compass ("a companion, that way") reorders rows or adds "More… — 1 of 3": no needle, no words | o049→o050: the four become `To the landing / To the taproom / To the shrine / More… — 1 of 3`; pressed again, back. o080 (one row and the compass), o090, o104–o109 (`More… — 1 of 4` … `4 of 4`, then `1 of 4` again, with `About the landing…`, `The edge of town…`, `The waterside…`). shots/001.png: a compass glyph with a two-heads icon, and the same icon on `To the landing at Porthalen`; no words on the page | **confirmed** | none (OR-7122 names the compass only as a browser walk's step) |
| C5 | The gold walked hill-path → judgement hall → dome → back to the hall → hill-path → old tree; only then "ask Oswy", who had stood on the landing all along | o077 `To the judgement hall (gold)`, o078 `To the dome (gold)`, o079/o080 `To the judgement hall — the way you came (gold)`, o081 `To the hill-path (gold)`, o082 `To the old tree (gold)`, o083 `YOUR AIM'S FIGHT IS BEYOND YOU ALONE: ASK OSWY TOLLEY, AT THE LANDING AT PORTHALEN, TO GO WITH YOU.` | **confirmed** | none; new row N1 |
| C6a | The character page: `INTELLIGENCE dense` against Mental `incisive, profound, tutored` | o066, o091 | **confirmed** (a second round) | **OR-7999** |
| C6b | `Torchlit · 30 min left` in a daylit town | o066 (late morning) and o091 (1:13 p.m.) both `Unhurt · Torchlit · 30 min left`; the torch was lit in the adit at dawn (o003) | **confirmed**. The flame is put out outdoors and keeps its time (screen-model.ts:242-244), but the status line still says Torchlit | none; new row N7 |
| C7 | Reading the notice turned MORNING into AFTERNOON | o067 MORNING → o068 AFTERNOON. Before it: o043 at 10:42 a.m., then the drove taken to the sale-yard (o044), five talks and an aim; o084 reads 1:13 p.m. | **not supported** as a defect: the clock crossed noon on that press | — |
| C8 | "The path up starts behind the houses", but no row for it; the way was "Into the old stones — 20m", page 5 of "Other ways from here…" | o069 `The path up starts behind the houses, and nobody is on it.` (and the four unchanged); o070 › o071 › o072 › o073–o076: `Into the old stones — 20m` on the fifth page | **confirmed** | **OR-7989** (the paging depth); the told way not promoted is part of new row N5 |
| C9 | From the judgement hall on the hilltop, the taproom and the shrine in town are one step away | o078 and o081 (judgement hall): `To the taproom of the Stone Horn`, `To the shrine of Nodens`, `To the landing at Porthalen`; o082, o103 the same from the hill-path | **confirmed** | none; new row N5 |
| C10 | `Ask about the noises · seen for yourself`, though nothing was seen | o113. The topic's ground is `knows(actor, {t}_u_notice)` (the notice, read at o068); the churchyard was first visited at o121 | **confirmed**: the ground says "seen" for a notice read | none (OR-1082 closed); new row N8 |
| C11 | "Ask for news" pressed; the transcript says "Ask Leif about the hum in the hollow beyond the fallen walls" | o143 `[#1] Ask for news` → o144 `Ask Leif about the hum in the hollow beyond the fallen walls` / `Leif has a name for the fallen walls you heard of: Merekeep.` (no fallen walls heard of before). The same imperative echo at o007 `Ask Dai Probert to join the company` and o088 `Ask Oswy Tolley to join the company` | **confirmed** | none; new row N9 |
| C12 | Dai, a terrified trapped child, joins with "It's not as if anything is keeping me here." | o007 | **confirmed** (a second round) | **OR-7995** |
| C13 | `A low.` stands as a line on its own | o009 `A low.` under the badger's name | **confirmed** (a second round) | **OR-8000** |
| F1 | Combat lines printed twice; the end block twice; "DAI PROBERT'S TURN" twice in a row | o011 `Edith strikes … and misses.` / `An old boar badger crouches to spring at Edith, claws out.` / `Edith strikes … and misses.`; o014, o015, o016, o017, o018 the same shape; o019/o020 and o128–o130 the whole end (`They yield.` … `WHAT IT COST…`, `STILL TO DO…`) twice. o017 ends `DAI PROBERT'S TURN` (round 4) and o018 is `DAI PROBERT'S TURN` again (round 5, Dai first) | **confirmed** in the page's text. The second copy is FightStage.Fresh, drawn on a phone by design (OR-7160). Whether both copies stand in view at once needs a **contact sheet** of a fight at 390 (likely: see cause b). The turn twice is **by rule**: initiative is rolled each round | none open (OR-7160 closed, 2 Dec); new row N3 |
| F2 | T after a fight's end does nothing | o019 (end, only `Go on`) → o020 the same page; o129, o130 the same | **confirmed** (the key is not offered; the press is dead) | none; new row N12 (a want) |
| F3 | At P86 a first "←" on the character page did not go back | o091 (character page with tabs `Edith`, `Oswy Tolley`) → `press #1` (the `←` row) → o092 the character page again; o093 a mistyped press; o094 `press ←` goes back. At o066→o067 (no companion, no tabs) the same `#1` went back at once | **confirmed once**; cause not located | none; new row N13 |
| F4 | A broken label: `Tell Leif of the dead — , for you` | o141, o142 | **not supported** as a page defect: `, for you` is an sr-only span (web/reader/stage/talk-stage.tsx:337, `className="for-you sr-only"`) that the cold driver reads as an aside. A **contact sheet** would confirm the visible row reads `Tell Leif of the dead` | **OR-8000** (its second half is the same artefact) |
| F5 | The acolyte sentence twice in a row at the shrine | o112: the paragraph `A figure of grey stone … Offerings of salt lie before it. Under the lamp at the back, a young acolyte … onto a slate.` and then the same acolyte sentence as its own line | **confirmed** | **OR-7265** (a line told twice on one page) |
| F6 | The widow's aim cannot be followed: no gold, "(not now)", and no place called a mound | o062 (taken, nothing gold); o066 `[#16] Following A widow will pay her savings (not now)` (it is the followed aim, so its Follow row is spent); after Oswy is hired, o089, o094–o103: nothing gold anywhere, at the landing or on the hill; the mound is named only in her words (o059: `a great long mound with a door of stone`) | **confirmed** | none (related: OR-7988, OR-7986); new row N1 |
| F7a | Leif's farewell "Come back and tell me how it goes!" after the job is told and paid | o145 | **confirmed** | none; new row N10 |
| F7b | Leif's 15 coin came out as +16 | o140 `9 coin` (at the shrine, before the talk) → o143 `Then 15 coin` → o145 `25 coin`. In the talk the only coin is `Increase quantity(actor, gold) by 15` (data/generation/town/undertown.kyrt:630) | **confirmed**; the extra coin's source not located | none; new row N6 |
| F8 | Within 19 minutes the graves were re-dug, turfed and given fresh headstones | o121 `By the landing at Porthalen, to the churchyard: Day 1, 2:21 p.m.` / `Three graves by the wall have been dug into and filled again badly.` → o135 `Day 1, 2:40 p.m.` / `SINCE YOU WERE LAST HERE` / `The three graves by the wall have been dug again and filled properly, and turfed. A fresh stone stands at the head of each` | **confirmed** | none; new row N11 |
| F9 | Menus page four rows at a time across five or six pages; on a phone the main reason to stop | o070–o076 (Something else… › Something else… › Other ways from here… › More of… ×4); o095–o101 (the same, seven presses); o117–o120; o136–o139; o147–o156 (from the shrine, ten presses, the list ending without `To the country about Porthalen`) | **confirmed** | **OR-7989** (its acceptance: never more than one level below the four); the list's size is new row N5 |
| F10 | A warrior with a battleaxe missed four rounds running; the boy's fist won | o011–o019: four misses (strike, Sweeping Strike, Cleave, strike); the badger is level 4 (data/openings/adit/opening.kyr) and the reckoning said `Should be won … not unhurt` | **not supported** as a defect: a run of misses, by chance | **OR-4510** (the first hour's difficulty curve) |
| X1 | (log only) Leif's job never became an aim with gold; the gold stayed on the widow's | o116 after the job is given: nothing gold; o128 `STILL TO DO A widow will pay her savings…`, nothing of the churchyard | **confirmed** | **OR-7985** |
| X2 | (log only) Owain says "You could come", Bran "Come up the pass", and no row lets the company go to Caer Brynach | o042, o054. Brynach is four days off, across the hex, while the map is hidden | **confirmed** | **OR-7988** (a hook that leads out of the hex) |
| X3 | (log only) Dai joined the company (P6), then left at the drift's mouth (P22) | o007 joined; o023 `He goes off up the hill at a run.` (the opening's `dai_parts`, data/openings/adit/opening.kyr:58) | **confirmed**: by script, but the join row offered a hireling's card and join for a boy who leaves three presses later | **OR-7995** |
| X4 | (log only) Stilted lines: `Bran ap Ifor, the Brynach lead-drover, let out of the customs-house turns to you.` (o045, o048); the tower's `To the south, not far off, the march-stone of Cloudwold; to the south, not far off, the reed landing.` (o146) | as quoted | **confirmed** | none; folded into new row N10 |

**Totals:** 31 findings audited (23 from the report, 4 from the log, and C6 and F7 split into two each). 27 are
confirmed (F3 once only; F1's in-view overlap still wants a contact sheet). 3 are not supported (C7, F4, F10). 1 is
by rule (F1's turn twice, inside F1). Ten existing rows hold or gain evidence. Thirteen new rows are drafted.

## 2. Likely causes (d8f374ea)

**(a) A talk row must be pressed twice.** The four's title for a talk led by a question is the question's words, but
the choice it is taken as is still the person's talk opener:

- `FourWords.title` (src/frame/four-words.ts:79-81): `if (… led && led !== c.command && c.opens === 'talk')` returns
  `Doable.one(...).called ?? row.label`, so the row reads "Ask Owain how many head came down". Its comment (:75-77)
  says so on purpose (MT-18).
- `FourWords.taken`/`acted` (:46-63, :59) keep the choice `c` (a `#talk` with `focus`): `if (c.focus || !kids?.length …)
  return c`. The press only opens the talk.
- The talk question then offers the same question, gold, as its first row.

So the label says one act and does another: the press goes to the talk. OR-2324's acceptance ("a row drawn as an act
does that act, **or its talk holds it**") allows exactly what the page does now.

**(c) "You set your mind to it." and the row that lies.**

- The words are `PlaySession.follow` (src/session/play-session.ts:400-413). By the owner's ruling of 29 November the
  aim is not told again in narration, so the press tells only this.
- The follow row is `HeldActs.follow` (src/presentation/held-acts.ts:104-115). Its label is the aim's own words
  (`AimSaid.act`), with the note `take it up as your aim`. At o025 the note is drawn (`Go to Bran — take it up as your
  aim`). At o030 (`Ask Owain how many head came down`) it is not, so the row reads as a question put to someone who
  is not there. Why the note is lost on that row is not located. Candidates: the four's title (FourWords.title :83,
  `c.alone`) or MenuModel.said replacing the label and dropping the note.
- On a phone the row draws `depth.intent` (RowDepths.phone), which may also drop the note. A contact sheet would show it.

**(d) The compass.**

- The rail's mark (web/reader/stage/scene-rail.tsx:122-129, 145-160) opens the places lens: `Explorer.open(app,
  'go')` (web/reader/stage/explorer.tsx:31-43).
- Its only words are its aria-label, `${words}: ${Signs.sensed('companionship')}` (scene-rail.tsx:154). That is why
  the driver reads "a companion, that way" and the screen shows a glyph and a two-heads icon (shots/001.png).
- The lens pages itself in the client: `useState` and `Paging.of(view.rows, GlanceStage.per, page …)`, with
  `More…` / `n of m` (web/reader/stage/lens-focused.tsx:31-33, 49-55). The page wraps round (src/frame/paging.ts: `at
  = page % pages`, so o108 is `1 of 4` again), and groups ways by quarter (`About the landing…`).

This is a second menu with its own paging. It is drawn by the page, not asked by the engine. It goes against "one
menu, four promoted … there are no lenses" (27 November) and "the page invents no controls".

**(e) Menus at 390.**

- Paging is the engine's and does not depend on the viewport. PlaceQuestion's room is 4 at every size
  (src/frame/place-question.ts:43, `static readonly room = 4`), and its pages are worked out in the engine
  (`turned`/`folded`, :100-175). The compass lens's is 4 too (web/reader/stage/glance.tsx:230, `per = 4`). So a phone
  is paged exactly as a desk is. What differs is the cost of a press: one press for each page, and a scroll.
- The depth comes from `folded` (:146-170). After the four, the "worth" page holds at most four rows: marked rows
  and unvisited ways. Every other row folds by kind, each kind of two or more behind an opener (`Other ways from
  here…`). Each kind's pages turn with `More of …` (:103-107).
- The landing's ways are about twenty: store, loft, boat-sheds, byre, churchyard, customs-house, drill-yard, pens,
  home fields, drift's mouth, quarry, salt-pans, scrivener's, shrine, waterside, herb-shop, the Hall, the old stones,
  the Stone Horn, the country. Twenty ways at four a page is five pages, two levels below the four.
- The source of twenty: MenuModel adds `this.around(screen)` to the scene's own ways (src/frame/menu-model.ts:84-86,
  `const about = [...this.around(screen), …]`). That makes every place of the settlement a way from every place. So
  the hilltop judgement hall offers the taproom and the shrine (C9), and from the shrine the churchyard is `To the
  churchyard — by the landing at Porthalen`.
- The hill's way (`Into the old stones — 20m`) is neither marked nor new enough to be "worth". It is the sixteenth
  way, so it falls to page 5 although the scene had just pointed at the path (o069).

**(b) Combat lines twice, and "X'S TURN" twice.**

- On a phone the fight draws FightStage.Fresh (web/reader/stage/fight-stage.tsx:215-231): the newest two lines of
  the telling (RoundsTold's `latest`) between the field and whose turn. Once the fight is over it also draws the end
  and the Aftermath.
- fight.css:572-575 shows it at `max-width: 899px` or in portrait.
- It was meant for where the log is out of view (OR-7160, closed 2 December). But in the field layout the log is the
  same page's `.beat`, and a layout effect scrolls it to its newest line on each blow (fight-stage.tsx:60-68). The
  newest lines then stand at the log's foot, the foe's coming line under them (`crouches to spring…`), and Fresh's
  copy just below. So it reads "line, coming, line". At the end, `Field` (:198-214) and `Fresh` both draw the
  Aftermath, so the end block is twice.
- Fresh is `aria-hidden`, but the cold driver reads drawn text. The text is certain; how much of both copies is in
  one view at 844 px tall needs the contact sheet.
- The turn twice: initiative is rolled every round (src/battle.ts:17-18, 345-363). Round 4 ended on Dai's turn and
  round 5 began with it. The turn line does not say the round changed between them.

**(f) +16 for 15.** The paying topic gives 15 (undertown.kyrt:628-631: `Increase quantity(actor, gold) by 15`, with
the charm and two potions). The coin reads 9 at o131–o140 and 25 at o145, with only the talk between. The page said
`Edith takes an ashwood ward charm.` and nothing of the bottles (o143). Not located. Candidates:

- a second gain in the same command, such as a hireling's coin settled, or the potions not given and turned to coin;
- the raiser's spoils, counted late;
- the head's coin line not updated at o140.

A replay of o140→o145 with the coin's history (the events' `changes`) settles it.

**(g) Graves mended in 19 minutes.** `Observe {t}_u_graves_mended at {t}_u_yard as fixture when {t}_u_done({t}_u_raiser)`
(data/generation/town/undertown.kyrt:619-621). It holds the moment the raiser falls, with no time and no one to do the
digging. The churchyard's "since you were last here" then tells it 19 minutes later as finished work.

**Others.**

- **The widow's aim (F6, C5, C3's o062).** The kit is data/kits/bounty/widow/patron.kyr. `lair` is a room, and
  `Initially Assert leadsTo(price, lair)`: her word "puts it on the company's map, somewhere to set out for" (:5-6,
  :18). The aim `chief_price` (:25) has no `toward`.
  - Not located: where the lair was placed in this world, and why the gold leads on the hill but not from the
    landing.
  - Two readings. (1) The lair is across the hex while the map is hidden: MenuModel drops every lead across the hex
    (menu-model.ts:72-73, `filter(a => mapped || !far.has(a.choice))`), as in OR-7988. (2) The lead explores the old
    stones' unvisited rooms and ends when they are all seen. Here Outmatched.warning (src/presentation/outmatched.ts:
    110-124) holds it for a helper, and after the hire nothing is led.
  - Either way, a followed aim with nothing to lead to said nothing at all (no AimContinuity.mapless saying, OR-7280).
- **Torchlit (C6b).** The status line lists each condition with its time left (src/ui/screen-model.ts:383). The
  light line beside it says the flame is put out where it is not wanted, and keeps what is left (:242-248). So
  `Torchlit` stands in daylight. The time is frozen at 30 minutes because it does not burn while put out.
- **Seen for yourself (C10).** `TopicGrounds.known` (src/ui/topic-grounds.ts:55-63) reads the company's knowledge's
  `source`. The notice's fact (`{t}_u_notice`) is recorded as `seen` (looked at), not `read`.
- **The echo of a question (C11).** The row is worded by NewsFold (src/presentation/doable.ts:253-258: "one question
  standing for those it folds is said by the scene's words for it"). The talk's record keeps the folded topic's own
  label, in the imperative. A join is echoed the same way (o007, o088).
- **"You heard of"**: src/world/scenario-word.ts:124, `` `{carrier} has a name for the ${seen} you heard of: ${site.name}.` ``.
  It is said on the telling that is the first hearing.
- **The farewell (F7a).** data/voice/farewell.json:9, `farewell.cheerful`, is chosen by manner alone: "Come back and
  tell me how it goes!" whether or not anything is still to go. It is the same family as OR-7995 (chosen by bond
  alone).
- **The greeting (X4).** `{Actor} turns to you.` (src/narrative/telling.ts:21) fills `{Actor}` with the long styled
  name and its appositive role, which has no closing comma. The tower's repeated bearing is the sights joined each
  with its own "To the south, not far off" (src/presentation/line-moments.ts:23; src/world/vantage.ts:55).
- **The ← (F3).** Not located. The character page with a companion draws tabs (`Edith`, `Oswy Tolley`). The first
  press of `#1` may have landed during a re-render, or on the tabs' focus. A browser spec of ← on the company page
  with a companion, pressed once, settles it.

## 3. Progress lines for existing rows

- **OR-2324** (talk-focus, P2): progress (7 Dec, cold impatient presser, 390 by touch): seven talks led from the four
  each took two presses. The row says the question, and the press opens the talk with the same row gold:
  - o004→o006 (Dai);
  - o026→o028 (Bran);
  - o033→o035 (Owain);
  - o044→o046 (Bran);
  - o052→o054 (Owain);
  - o084→o087 (Oswy);
  - o140→o143 (Leif).

  Cause: FourWords.title (src/frame/four-words.ts:79-81) words the row by the question while FourWords.taken/acted
  (:46-63) keeps the talk opener. The acceptance's "or its talk holds it" is what the page does now. Proposed: narrow
  it to "a row titled by a question asks it (the talk opened with the answer said)", and raise to P1. The row hits
  every led talk, and the impatient player reads the first press as dead.
- **OR-7761** (narration, P2): progress (7 Dec): the page says it too. `You set your mind to it.` is the whole answer
  to a press at o026, o031 and o062, and at o062 nothing on the page turns gold. Not the terminal's alone.
- **OR-7985** (gold-thread, P1): progress (7 Dec, a second round, on a phone): Leif's churchyard job was taken with
  the widow's aim followed (o115). Nothing of it was gold from the shrine to the ossuary (o116–o123). The fight's end
  said `STILL TO DO` only the widow's (o128). The character page offered only `Following A widow will pay her savings
  (not now)` (o066, o091).
- **OR-7989** (rows, P2): progress (7 Dec, 390 by touch): the depth is not only a held aim's.
  - The hill's way, just pointed at by `The path up starts behind the houses` (o069), was the fifth page under
    Something else… › Something else… › Other ways from here… (o070–o076).
  - Reaching the shrine or the churchyard took six to ten presses each time (o095–o101, o117–o120, o136–o139,
    o147–o156).
  - The report: "a third of my presses went on paging", "the main thing that made me want to stop". The engine pages
    identically at every size (PlaceQuestion.room = 4).
  - Consider P1 for the phone: it is the round's main reason for stopping.
- **OR-7988** (goings-on, P2): progress (7 Dec): a second hook out of the hex. Bran offers work in Caer Brynach,
  "four days with an empty drove" (o042, o046, o047), and Owain says "You could come. He said so." (o054). No row, aim
  or saying follows, and the gold goes dark (o048).
- **OR-7995** (voices, P3): progress (7 Dec, a second round): the same line (o007). The boy is also offered as a
  hireling: his whole card (`A human commoner of level 1, asking nothing … Constitution impetuous`, o006) and `Ask
  Dai to join the company`. The opening's own script then parts him at the drift's mouth three presses later
  (data/openings/adit/opening.kyr:58-59), so the join reads as meaning nothing.
- **OR-7999** (temperament, P3): progress (7 Dec, a second round): o066, o091.
- **OR-8000** (first-reads, P3):
  - Progress (7 Dec, a second round): `A low.` under the badger (o009).
  - **Re-class the second half:** `— , for you` (o141; Holgar's in the gold-follower round) is likely the cold
    driver reading an sr-only span (web/reader/stage/talk-stage.tsx:337, `<span className="for-you sr-only">, for
    you</span>`), not a visible empty slot. Confirm it on a contact sheet, then close that half or keep it as a
    driver defect.
- **OR-7265** (narration, P2): progress (7 Dec): a second sighting, at the shrine of Nodens. The arrival's paragraph
  ends `Under the lamp at the back, a young acolyte …` and the next line says it again (o112;
  data/generation/town/neighbours.kyrt:49, `{t}_anselm_seen`, told inside the place's paragraph and again on its own).
- **OR-4510** (engagements, P2): a reading, not a defect: the adit's level-4 badger (`Should be won`) took five rounds
  with the warrior missing four (o011–o019). It is a single run, for the curve's measure.
- **OR-7160** (fight, closed): its Fresh is the doubling's cause on a phone (new row N3). Leave it closed. N3 names
  it.

## 4. Drafted rows (no row holds them)

Grouped by cause. No ids assigned. The kind is a defect unless said otherwise.

### P1

| — | what | sources | status | pri | blocked by | capability | when |
|---|---|---|---|---|---|---|---|
| — | **N1. A bounty taken up has no thread: the gold loops the hill, then goes dark once help is hired.** The widow's aim ("A widow will pay her savings to see the raiders' chief dead or run off") is taken up with `You set your mind to it.` and nothing on the page turns gold (o062). On the hill, by a way five pages deep, the gold walks hill-path → judgement hall → dome → back to the hall → hill-path → old tree (o077–o083). There it says `YOUR AIM'S FIGHT IS BEYOND YOU ALONE: ASK OSWY TOLLEY, AT THE LANDING …`. Oswy is hired (o088), and from then on nothing is gold anywhere (o089, o094–o103) and nothing is said. The character page offers only `Following … (not now)` (o066, o091). The mound of her words (`a great long mound with a door of stone`, o059) is named nowhere else. Cause not located (§2, Others): the lair is placed by `leadsTo(price, lair)` "on the company's map" (data/kits/bounty/widow/patron.kyr:5-6, :18), with no `toward`. Either it is across the hex while the map is hidden (menu-model.ts:72-73) or the lead ran out once the old stones were seen. Contracts broken: the gold stays continuous to its destination; a softlock of the thread (a followed aim with no way and no word). Acceptance: from the widow's word, a followed bounty is led to its lair within the hex (compactification), or the aim says what bars it and what lifts the bar. Once the help it asked for is hired, the gold leads on. Pinned by a walk of the widow's kit on iscoed | cold play impatient-presser-1, 7 Dec (main d8f374ea, iscoed, 390 by touch): P57–P58, P61, P72–P85, P95–P103 | open (7 Dec) | P1 | | gold-thread | M22-beta, Game |
| — | **N2. A follow row is worded as a deed in the world: "Ask Owain how many head came down" only takes up an aim.** In the customs-house, with Owain out on the landing, the first of the four reads `Ask Owain how many head came down`, with no mark and no note (o030). Pressed, it says only `You set your mind to it.` and gilds `Look closely at the ink` (o031). Owain never answers; the scene had said he stood "at your elbow" (o024). HeldActs.follow labels the follow row with the aim's own words (src/presentation/held-acts.ts:111-114, `label: act ?? HeldActs.taking`, note `take it up as your aim`). At o025 the note is drawn (`Go to Bran — take it up as your aim`), but at o030 it is lost, cause not located (FourWords' title or MenuModel.said, or the phone's intent depth). Contracts broken: an act that lies; every selectable row's label says its act. Acceptance: a row that takes up or follows an aim says so in its words on every client and at every size (never only in a note a client may drop), and a question's words are never a row that asks nothing; a fragment spec of the four with an aim worded as a question, at 390 | cold play impatient-presser-1, 7 Dec: P29–P30 | open (7 Dec): urgent (an act that lies) | P1 | | gold-thread | M22-beta, Game |

### P2

| — | what | sources | status | pri | blocked by | capability | when |
|---|---|---|---|---|---|---|---|
| — | **N3. On a phone every fight's newest lines are drawn twice, and its end block twice.** At 390 the page reads `Edith strikes at the old boar badger and misses.` / `An old boar badger crouches to spring at Edith, claws out.` / `Edith strikes at the old boar badger and misses.` (o011; o014–o018 alike). At the end the whole block appears twice: `They yield.` / `… each gain 28 experience.` / `WHAT IT COST…` (o019–o020; o128–o130 with `STILL TO DO`). Cause: FightStage.Fresh (web/reader/stage/fight-stage.tsx:215-231; fight.css:572-575) repeats the newest two lines and the Aftermath for a phone where the log is out of view (OR-7160). In the field layout, though, the log is scrolled to its newest line on each blow (fight-stage.tsx:60-68), and the Aftermath is drawn by Field as well (:198-214). The report: "Combat log lines printed twice". Contracts broken: prose economy (nothing said twice); one telling. Acceptance: at 390 by 844 a fight's newest lines and its end each stand in view once, by a contact sheet from the first blow to Go on and a browser spec counting each told line's copies in view. Also: where the same fighter acts last in one round and first in the next (initiative rolled each round, src/battle.ts:345-363), the turn line says the round changed (o017→o018: `DAI PROBERT'S TURN` twice) | cold play impatient-presser-1, 7 Dec: P11–P19, P115–P120 | open (7 Dec): needs the contact sheet to say how much of both copies shares a view | P2 | | fights | M22-beta, Game |
| — | **N4. The compass is a second menu with no words.** `The compass: a companion, that way` is a glyph (with a two-heads icon) whose words are only its aria-label (web/reader/stage/scene-rail.tsx:150-154). Pressed, it swaps the four for the places lens: `To the landing / To the taproom / To the shrine / More… — 1 of 3` (o049–o050). In the dome it shows one row (o080). On the hill it has its own pages, `More… — 1 of 4` … `4 of 4` and round again to `1 of 4`, grouped `About the landing…`, `The edge of town…`, `The waterside…` (o104–o109). The paging is the client's own state (web/reader/stage/lens-focused.tsx:31-33, 49-55; src/frame/paging.ts wraps). The player "never learned what it points at" and pressed it six times. Contracts broken: one menu, four promoted, no lenses (the owner, 27 November); the page invents no controls; the engine owns the question. Acceptance: no second list of ways beside the place question, at any size. What the compass's pip promises (someone who might join, that way) is said in words where the row it points at stands, never only by an icon and an aria-label. The rail mark either opens the engine's own page of ways or is not drawn while there are no lenses | cold play impatient-presser-1, 7 Dec: P47–P49, P74–P76, P83–P84, P95–P99 | open (7 Dec) | P2 | | rows | M22-beta, Game |
| — | **N5. Every place of the settlement is a way from every place, so a town place's ways run to five pages, and the way the scene points at is the last.** From the landing the ways are about twenty, at four a page under `Other ways from here…` (o072–o076). The hilltop's judgement hall offers `To the taproom of the Stone Horn` and `To the shrine of Nodens` as one step (o078, o081). After `Look up at the hill` says `The path up starts behind the houses` (o069), its way (`Into the old stones — 20m`) is on the fifth page. MenuModel adds the places around (src/frame/menu-model.ts:84-86, `this.around(screen)`) to the scene's own ways, and PlaceQuestion's "worth" page takes only marked or new rows (src/frame/place-question.ts:146-170). Contracts broken: one menu, four promoted, the places among them; unity of place; a told invitation leads to its act. Acceptance: a place's ways are its own and its neighbours' (each other place by the one way it is reached); a way the scene's telling has just named is among the first page after the four; on iscoed's landing every way stands within two pages of the four; a walk-based count of a town place's ways, at most two pages. Related: OR-7989 (the paging's depth) | cold play impatient-presser-1, 7 Dec: P64–P71, P73, P88–P94, P107–P111, P126–P131, P137–P146 | open (7 Dec) | P2 | OR-7989 (the depth) | rows | M22-beta, Game |
| — | **N6. Leif says 15 coin and the purse grows by 16.** `Then 15 coin, and from the shrine's chest a charm of ashwood and two stoppered bottles.` (o143). The coin reads 9 before the talk (o140) and 25 after it (o145). Only `Edith takes an ashwood ward charm.` is told; nothing is said of the bottles. The topic gives 15 (data/generation/town/undertown.kyrt:628-631). The extra coin's source is not located: a hireling's coin, the bottles, the raiser's spoils, or a stale head. Contracts broken: a mark has a witness (the purse's change is told); continuity. Acceptance: replayed to o140→o145 with the events' changes read, every coin gained in the command is told by what gave it; the two bottles are taken or said refused; a fragment pin of the paying topic, the purse +15 and the bottles in the pack | cold play impatient-presser-1, 7 Dec: P132–P135 | open (7 Dec) | P2 | | gold-thread | M22-beta, Game |

### P3

| — | what | sources | status | pri | blocked by | capability | when |
|---|---|---|---|---|---|---|---|
| — | **N7. The character page says `Torchlit · 30 min left` in daylight, hours after the torch was lit.** At o066 (late morning) and o091 (1:13 p.m.) the status line reads `Unhurt · Torchlit · 30 min left`. The status line lists conditions with their time left (src/ui/screen-model.ts:383), while the flame is put out outdoors and keeps its time (:242-248), so it says lit what is out. Acceptance: a flame put out is said as carried, with its time left, never as lit; pinned on a torch lit in the adit and the landing's character page | cold play impatient-presser-1, 7 Dec: P61 | open (7 Dec) | P3 | | expedition-economy | M22-beta, Game |
| — | **N8. A notice read grounds a question as "seen for yourself".** `Ask about the noises · seen for yourself` (o113). Its ground is the notice read at the well-post (o068): `knows(actor, {t}_u_notice)`, undertown.kyrt:547. The churchyard had not been visited, and nothing had been seen. TopicGrounds reads the fact's source (src/ui/topic-grounds.ts:55-63), and a notice's fact is kept as `seen`, not `read`. Contract broken: knowledge's provenance said truly (a question asked on grounds says which). Acceptance: a fact taught by reading a notice, a letter or a book is `read` (`read in the notice`), by a fragment pin of the notice and the priest's question | cold play impatient-presser-1, 7 Dec: P105 | open (7 Dec) | P3 | | knowledge-provenance | M22-beta, Game |
| — | **N9. The talk's record says another question than the one pressed, in the imperative.** `Ask for news` (o143) is recorded as `Ask Leif about the hum in the hollow beyond the fallen walls` (o144): NewsFold words the row by the scene's words and the record by the folded topic's (src/presentation/doable.ts:253-258). The join is recorded the same way: `Ask Dai Probert to join the company` (o007) and `Ask Oswy Tolley to join the company` (o088), where every other line reads `You ask …`. The same answer says `Leif has a name for the fallen walls you heard of: Merekeep.` when nothing had told of fallen walls before (src/world/scenario-word.ts:124). Contracts broken: narration is durable and says what the player did; questions on grounds. Acceptance: the record of a pressed row tells it as the row said it (`You ask Leif for news`), every act in the second person; "you heard of" only where the company had heard of it, else the telling names it as new | cold play impatient-presser-1, 7 Dec: P6–P7, P82, P134 | open (7 Dec) | P3 | | talk-focus | M22-beta, Game |
| — | **N10. Voice lines chosen by manner alone contradict the moment, and two slips of joining.** Leif, the job told and paid, calls `Come back and tell me how it goes!` (o145; data/voice/farewell.json:9, chosen by manner `cheerful`). `{Actor} turns to you.` (src/narrative/telling.ts:21) gives `Bran ap Ifor, the Brynach lead-drover, let out of the customs-house turns to you.` (o045, o048: an appositive with no closing comma). The tower view says `To the south, not far off, the march-stone of Cloudwold; to the south, not far off, the reed landing.` (o146), one bearing said twice. Acceptance: a farewell that looks forward is said only where something given by that person is still to do; an actor's long name in a slot is closed with its comma, or said short; sights on one bearing are said once ("To the south, not far off: the march-stone of Cloudwold and the reed landing"). Related: OR-7995 | cold play impatient-presser-1, 7 Dec: P45–P47, P135–P136 | open (7 Dec) | P3 | | voices | M22-beta, World |
| — | **N11. The churchyard's opened graves are mended, turfed and given fresh stones 19 minutes after the raiser falls.** o121 (2:21 p.m.) `dug into and filled again badly`; o135 (2:40 p.m.) `SINCE YOU WERE LAST HERE` … `dug again and filled properly, and turfed. A fresh stone stands at the head of each`. `{t}_u_graves_mended` (data/generation/town/undertown.kyrt:619-621) holds the instant `{t}_u_done({t}_u_raiser)` holds. Contract broken: what the world keeps (a change in the world takes the time and hands it takes). Acceptance: the mending comes after a night, or after the priest is told, and until then the churchyard says the graves still open; a pin of the churchyard's lines over the evening after the ossuary | cold play impatient-presser-1, 7 Dec: P124 | open (7 Dec) | P3 | | world-goes-on | M22-beta, World |
| — | **N12. (A requirement) T, the fight's quick key, does nothing on the fight's end.** The impatient player pressed T after the last blow, and the page stayed (o019→o020, o128→o129→o130): `Go on` is the one row and T is not offered. Wanted: the fight's own quick key, held through a fight, takes its one way on at the end, as Enter does; or the page says Go on is the key. A wanted scenario of fights' feature file | cold play impatient-presser-1, 7 Dec: P19, P119–P120 | open (7 Dec) | P3 | | fights | M22-beta, Game |
| — | **N13. The company page's ← did not go back on its first press with a companion's tab drawn.** At o091 (tabs `Edith`, `Oswy Tolley`) `press #1` (the `← — the landing at Porthalen` row) left the page as it was (o092). A later `←` went back (o094). With no companion it went back at once (o066→o067). Cause not located (a press during the tabs' render, or the tabs taking focus). Contract broken: a control that does nothing at a press. Acceptance: a browser spec at 390 by touch: the company page with a companion, ← pressed once, the place drawn | cold play impatient-presser-1, 7 Dec: P86 | open (7 Dec): seen once; reproduce first | P3 | | rows | M22-beta, Game |

**Not filed.**

- C7 (morning to afternoon): the clock crossed noon.
- F4's empty slot: likely the driver reading sr-only text (see OR-8000).
- F10 (the misses): chance, under OR-4510.
- The Back row's green mark (o056) is the fold of the page behind it, by design (place-question.ts:110-123).
- The crypt key never needed (o121–o122): not read in out.txt as a contradiction. The lock's rows stand beside an open
  way, as in the gold-follower round's F22.
