# Cold triage: gold-follower round 1, 7 December (main d8f374ea, iscoed, Edith)

The round is /var/tmp/kyrie-cold/2026-12-07-gold-follower-1/ (report.md, log.md, turns.txt, and the page's own words
in out.txt). It is a cold agent's reading, not human acceptance. Triaged read-only against origin/main (d8f374ea).

**How the presses are numbered.** The report's P-numbers are the agent's log numbers. The page's answer to each
command is block *k* of out.txt (split on `@@ end`), and block *k* answers line *k* of in.txt. Below, a quote is cited
as `o<k>`, the out.txt block. The log's P*n* is roughly o(*n*+8) early in the round and o(*n*+14) late. For example,
P46 (the landing) is o053, P88 (WEARY) is o101 and P127 (the last landing) is o140.

**Note on the opening.** This life began in the adit opening ("The fall in the old adit", o018), not the oubliette.
`data/openings/adit/opening.json` is a plain, uncontested opening.

## 1. Audit

| # | Finding (report) | Log/out evidence | Verdict | Register | Pri | Capability |
|---|---|---|---|---|---|---|
| F1 | The gold stays on the first aim ("Earn your living") for the whole round, and there is no way to change which aim is followed | o055: `[#23] Following Earn your living in Porthalen (not now)`, the only row under four aims listed. The gold sends the player to the salt-house at o040, o053, o061, o093, o101, o118, o126 and o140 | **confirmed** | none. OR-5141 (closed) is about the notes' words, not this | P1 | gold-thread |
| F2 | In the dungeon of a job taken, the gold points out, toward the first aim, and the job's own step is unmarked | o061 `[#1] To Holgar's salt-house — your aim (gold mark)` / `[#2] Down to the corn-store cellar — another aim`. Also o068 `Up to the old corn-store — toward your aim (gold mark)` / `To the rat-runs — another aim`, o074 and o084 | **confirmed** (same cause as F1) | none. NP-06 (P3) holds only that "Another aim" says nothing | P1 (with F1) | gold-thread |
| F3 | The gold leads to the salt-house when nothing there can be done: no gold on arrival, and work refused while WEARY | Arrivals with nothing gold: o054 (evening), o062, o127 (WEARY). o101: `Nobody will take you on again until you have slept.` … `WEARY` … `[#1] To Holgar's salt-house — your aim (gold mark)`. **Correction:** in the evening the hire *was* offered, two pages down and unmarked (o058 `[#1] Hire on at the store for the day, 3 coin — 8h`). So "no work was offered" is wrong for the evening; the work was offered but not gold | **confirmed**, with that correction | related, not held: OR-2015 (P2, the World measure of aims seen through by arriving alone), OR-176 (P2, gold back to a spent talk), OR-7537 (P2, weary, so the gold leads to the aim and not to a bed) | P1 | gold-thread |
| F4 | The aim is never said to be done, or how far along it is | commoner.kyr:10 ends the aim at `wages(party) < 20`. The player earned 3 + 2 = 5. No progress is said anywhere (o044, o101) | **confirmed** | related: OR-6163 (wanted, P2: a followed aim's row says how the errand stands) | P2 (with F3) | gold-thread |
| F5 | The job's place sat four menus deep | o057→o060: `Something else…` › `[#5] Something else…` › `Other ways from here…` › `More of other ways from here…` › `[#1] To the old corn-store`. Done twice (o063–o067). The top four were new ways (o054: boiling-house, taproom, shrine, chandlery) | **confirmed** | none. NP-06 is only the words | P2 | rows |
| F6 | Paid for a bed and found no way to sleep | o117: `‘Top of the stair. There is a chest…’`. **o119 (the next press) offered `[#3] To your room upstairs`** under Something else…, and the agent pressed past it to o120 | **not supported** as "no way". What is confirmed: with a room paid and WEARY, the four led the gold to refused work (o118, o126) and never to the room | the bed half is **OR-7537** (P2, open): add this round as a source. The way the bed is found by talk is FH-13 (P2) | P2 | lodging |
| F7 | "Wait until first light" passed the night and left the company WEARY | o125→o126: `Wait until first light — 7h 10m` → `It is morning.` … `WEARY`. labour.kyr's weary lifts only by sleep, so this is by rule. Nothing says that waiting is not sleeping | **confirmed** (as a silence, not a rules bug) | none | P3 | lodging |
| F8 | The fuel-boat aim has no thread: no topic, no way to Reedbridge | o041 states the crisis. Holgar's five topic pages (o128–o136) hold nothing on the boat. The compass shows no Reedbridge (o139). The aim `cold_aim … toward ianto` (iscoed-pans/situation.kyr:140) leads to Ianto at the fuel village's staithe, a settlement in another hex, while the map is hidden. Also, o043: the one pans topic said only `‘No fuel.’` with `[#1] Ask Holgar to go on` pending, and the gold was on `Hire on` (o043 #2). The topic's full Says (situation.kyr:50–51) names the boat's village and asks for help; the player took the gold hire and never heard the rest | **confirmed** | none for the first town's urgent situation leaving the hex. OR-7112/OR-7280 (closed) say a *followed* mapless aim and lead to the map; this aim could not be followed (F1) | P2 | goings-on |
| F9 | The Bonfire ("you never want for light") began in the dark and later had NO LIGHT | o013 `THE BONFIRE — GIFT — It burns in the dark: you never want for light.` o018 `DARK, A LIGHT TO HAND` / `Edith: light a candle`. o090 `Edith's candle burns down to nothing.` `NO LIGHT`. o055 lists `The Bonfire` among the things carried | **confirmed** | none. belongings.feature's met scenario "the Bonfire: … it burns in the dark" passes on a fragment | P1 | belongings |
| F10 | The gold "Hire on" opened a talk instead of hiring | o041 `[#1] Hire on at the store for the day, 3 coin — Holgar (gold mark)` → o042 is Holgar's talk with the hire inside it | **confirmed** | **OR-2324** (P2, open: "a person's row drawn by the act within it opens their talk") | P2 | talk-focus |
| F11 | "Ask why the pans are cold" got only "No fuel.", already told | o043 `‘No fuel.’` + `Ask Holgar to go on` | **confirmed**, cause in F8: the reply is cut in turns and the gold led away from the rest | with F8 | P2 | goings-on |
| F12 | "The fallen walls you heard of": the player had heard of none | o047 `Holgar has a name for the fallen walls you heard of: Merekeep.` | **confirmed** | **OR-1082** (open: specific questions without grounds) | as filed | grounded-questions |
| F13 | "What the matter is" gets "Trade is poor", not his crisis; "Ask where next" answers about his own life | o048 `‘Trade is poor,’ says Holgar. ‘Folk talk of the old places…’`. o137 `‘Out,’ says Holgar. ‘One more winter behind this counter…’` | **confirmed** | none | P3 | topics-from-awareness |
| F14 | Ancestry drawn twice (cards and rows), so "Human" was ambiguous | o001 `[#2] HUMAN — Quick to any trade` … `[#8] Human — Quick to any trade`. o002: `More than one control fits "Human"` | **confirmed** | none | P3 | creation |
| F15 | "Hold it, or press again": holding and pressing mixed in creation | o005 `[#14] Be born under these stars — Hold it, or press again`. Elsewhere: `hold it to take it` (o001) | **confirmed** | none | P3 | creation |
| F16 | Keen-eyed gives Lore +2 | o009 `Keen-eyed` / `Has read and remembers… Lore +2, for old histories, scripts…` | **confirmed** | none | P3 | creation |
| F17 | INTELLIGENCE "dense" against Mental "incisive, profound, tutored" | o055 `INTELLIGENCE` `dense` … `Mental` `incisive, profound, tutored, hopeful, bold, charismatic` | **confirmed** | none. OR-7410 (words with numbers) is a different defect | P3 | temperament |
| F18 | The boy calling is forgotten after the candle, and the town's errand is offered at the hook | o018 `you heard a boy calling from the old adit`. o020 (lit): no word of him, and `[#2] Earn your living in Porthalen — take it up as your aim`. This is how the gold came to be bound to the living aim at P16 | **confirmed** | none | P2 | openings |
| F19 | The trapped, terrified boy joins with "It's not as if anything is keeping me here" | o026 `‘Why not,’ says Dai Probert. ‘It's not as if anything is keeping me here.’` (data/voice/join.json:26, the stranger line) | **confirmed** | none | P3 | voices |
| F20 | Cleave showed only its description; the "hard fight" was over in two rounds, unhurt | o078: Cleave **was** used (`Edith uses Cleave on the old buck rat, and misses.`), and its description line stays under the menu after the act (`Cleave → the old buck rat: 3 in 5 · …`). The hard fight: o080 | stale line **confirmed**; "did nothing" **not supported**; the easy fight **confirmed** | easy fight: **OR-214** (P2, open: the corn-store's first fights cost the warrior nothing), OR-1391. Stale line: none | P2 / P3 | fights |
| F21 | The buck rat's ring, described pointedly, cannot be taken | o075 `…with a ring round one forefoot. It does not run from your light: it watches what you carry.` (undertown.kyrt:435). o084: nothing to take. No ring item is written | **confirmed** | none | P3 | discovered-things |
| F22 | The trapdoor still weighted, and the padlock pried, after the prop and with the key held | o089: the prop is the culvert's ("let the air down the culvert"), not the floor trapdoor. o092 `Pry at the corn-store padlock with the bar` with the key held, yet the way out worked (o093) | **not supported** as a contradiction. The padlock rows while holding the key are noise | NM-09 family (the locked corn-store) | — | — |
| F23 | The surveyor's son "gone before light", yet back the next day | Seen at o053 (`Talk to the surveyor's son`, 5 p.m., Day 1). At o093, about an hour later the same evening: `he was gone before light, with a spade`. At o140 (Day 2): there again, selling the measure | **confirmed** (the told time contradicts what was seen) | none | P3 | world-goes-on |
| F24 | "Read the notice on the well-post" vanished | o140/o141: not among the top rows, and `Something else…` (green) was not opened | **not supported** | — | — | — |
| F25 | The calling promised a longsword and ring mail; the warrior fought with a dagger and no armour | o007 (calling) says so. The summary o016 says `Carries` `A knife` | **not supported** as unsaid (the summary says a knife). "Knife" against "dagger" is a minor naming slip | — | — | — |
| F26 | Text: "A low." / "A long." fragments | o028 `A low.` under the badger's name. o085 `A long.` under the centipede's. This is the Threat card's first `says` line (web/reader/stage/place-stage.tsx:157) | **confirmed** | none | P3 | first-reads |
| F27 | Label "Tell Holgar … — , for you" | o096 `[#1] Tell Holgar the rats … nest and all — , for you (green mark)` | **confirmed** | none | P3 | rows |
| F28 | "Awarrior", "WHAT IT COSTEdith", "STILL TO DOEarn" | o007, o073, o080. The data has the space (classes.json:8 "A warrior fights…"). Probably the cold driver's text join across elements (a first-letter or heading element). No screenshot covers these | **unverified**: needs the contact sheet | — | — | — |
| F29 | The painting credit "Rembrandt van Rijn, Nicolaes Ruts" shown as the heading above INNKEEPER | o100. Probably the portrait's caption read in DOM order. Holgar, with no portrait, has none (o042) | **unverified**: needs the contact sheet at 1280 | — | — | — |

Totals: 29 findings. 22 confirmed (two with a correction: F3, F6's bed half). 5 not supported (F6 as "no way to sleep",
F22, F24, F25, and F20's "did nothing"). 2 unverified (F28, F29). Five are already held: OR-2324, OR-1082, OR-214,
OR-7537 (F6, add the source) and FH-13.

## 2. Likely causes (origin/main d8f374ea)

**(a) Why the gold stays on "Earn your living", leads to the salt-house when nothing can be done, and is not on the
job taken.**

1. **No surface to change the followed aim.** The backstage page (the journal unearned) draws only the first matter's
   rows: `web/reader/company-goals.tsx:16`, `const rows = matters[0]?.rows.filter(...)`. The other aims are plain
   `<li>`s, though its own comment (line 8) says "each to follow". The engine does offer a `Follow <aim>` row for each
   held aim (`src/frame/notebook.ts:74`). The page drops them, which breaks the one-projection rule from the client
   side.
2. **A job taken is never followed.** `Undertakings.followed` returns only the player's chosen aim
   (`src/presentation/undertakings.ts:44-48`). Its "followed on into" rule (line 22) covers only the same errand's or
   story's next part. The rats job, from the same giver, is a separate aim, so it stays "another aim"
   (`affordances.ts:367`), unmarked, and every way out reads "toward your aim".
3. **The lead is unconditional.** The living aim is `toward shop` (`data/standing/commoner/commoner.kyr:10`), and its
   text also names "or split wood at the house", which it never leads to. AimLeading leads `toward` the named place
   whenever the company is elsewhere (`src/presentation/aim-lead.ts:65`). Nothing asks whether the act that advances
   the aim can be done there. `hire_store` requires `not dark() and not weary(actor)`
   (`data/standing/labour/labour.kyr:17`), and the `spent` rule (labour.kyr:12) makes the company weary after two jobs.
   So once WEARY, the gold leads to work the rule refuses.
4. **Nothing gold on arrival in the evening** (o054, where the hire was offered two pages down at o058): not pinned
   down. A candidate is LedAgain (`src/presentation/led-again.ts`), which lets the step's act go after it was led and
   taken here (P35/P37) while AimLeading still leads to the place from elsewhere. That would be two derivations of
   one step disagreeing, as in OR-532. A replay of o053→o054 with the glance's whys would settle it.
5. The aim ends at 20 wages, and nothing says the count (F4).

**(b) Why a paid room gives no way to sleep, and waiting leaves the company WEARY.** There is a way: `To your room
upstairs` sits on Something else…'s first page (o119), but the four never lead to it while WEARY. The followed aim's
`toward` outranks the need: exactly OR-7537's mechanism (named aim against a tier-2 need; LedUnchosen). "Wait until
first light" is a wait, not a sleep; labour.kyr's weary lifts only on `lastSlept > toiledFrom`. The Bonfire's fever
(`data/rules/arcana.kyr:199-200`: weary at twelve hours) brought WEARY early, which is by design and said on the card
(o013).

**(c) The fuel-boat aim without a thread.**

- `cold_aim … toward ianto` (`data/goings-on/iscoed-pans/situation.kyr:140`) leads to Ianto at `staithe` in
  `fuelvillage`, a settlement place, across the hex.
- Under compactification the map is hidden. MenuModel drops every lead across the hex while the map is hidden
  (`src/frame/menu-model.ts`, `const shown = … filter(a => mapped || !far.has(a.choice))`). The mapless-aim saying
  (OR-7280's AimContinuity.mapless) fires only for a *followed* aim, and this one could not be followed (cause a1).
- The only topic, `trader_cold` (situation.kyr:50-51), is `once`. Its reply is told in turns: o043 shows `‘No fuel.’`
  and `Ask Holgar to go on`, with the gold on Hire on beside it. The player took the gold, and the rest of the reply
  (where the boat is, "If you've a…") was never heard. The same choice also made "No fuel." read as redundant (F11).

**(d) The job reached only four menus deep.** `PlaceQuestion.turned` (`src/frame/place-question.ts:92-107`): the first
page is the glance's four; the next pages hold rows whose mark bears an opportunity or whose way leads somewhere unseen;
the rest fold by kind ("Other ways from here", then "More of…"). A held but unfollowed aim's way carries no mark (only
the followed aim gilds), so four new ways took the four and the next page, and the corn-store fell to Other ways page 2.
The "one menu, four promoted" rule is met in count. It fails in substance: the aim the player is pursuing never
surfaces, and the paging nests three deep, against "Elsewhere rows are one flat level".

**(e) The Bonfire gives no light.** Darkness is `benighted` (`data/rules/core.kyr:147-148`: `unlit(?p) and not
capable(a, light)`). The Bonfire's light is `bonfire_light` asserting `granted(?c, light)`
(`data/rules/arcana.kyr:205-207`), which `CreatureCapabilities` turns into `capable`
(`src/campaign/creature-capabilities.ts:18-22`). The pin (`test/features/character/the-black-cards.pin.test.ts:84-94`)
proves it on a fragment holding the card from the first watch. In a made life the company was benighted at the
adit's first frame (o018) and again after the candle (o090). The cause is not located. To check:

- whether the card drawn in creation is a member's `ownedItem` when the opening begins (`holding`,
  `data/rules/passages.kyr:58`);
- whether `light` is among the capabilities projected there.

Separately, `CompanyLight.of` (`src/presentation/company-light.ts:18-20`) counts only `brings(m, light)` or a light
item owned, not a granted light. So even once lit, the leads that steer around the dark would ignore the card.

**Others.**

- **F23:** `{t}_tie_goes` fires on the clock at watch 60 (`data/generation/town/ties.kyrt:91`), but the told line
  (ties.kyrt:94) says "gone before light", which contradicts the evening the player saw him in. `{t}_tie_returns` at
  watch 130 (line 93) brings him back the next day without a word.
- **F18:** `Undertakings.held` withholds the origin's errand only in a *contested* opening (`undertakings.ts:33`). The
  adit is uncontested, so "Earn your living — take it up as your aim" stands at its hook.
- **F19:** a stranger's join line (`data/voice/join.json:26`) is taken whatever the situation.
- **F21:** the ring is only words (`undertown.kyrt:435`); no item is written.
- **F26:** the Threat card draws `c.says?.[0]` (`place-stage.tsx:157`). Its source of "A low." / "A long." is not
  located: a size or stature word cut to a sentence is likely.

## 3. Drafted rows (not held), ready for doc/architecture/bugs.md or a feature file's wanted scenario

Grouped by cause. Ids are not assigned. All are filed as defects unless said.

| — | what | sources | status | pri | blocked by | capability | when |
|---|---|---|---|---|---|---|---|
| — | **The gold cannot be turned from the first aim taken up, and never follows a job taken after it.** Edith took up "Earn your living" at the adit's hook (P16), then took the rats job from Holgar (P43), and held four aims. For the whole round the gold followed the first. Her character page offered only `Following Earn your living in Porthalen (not now)` (P48), with no way to follow another. Down the corn-store, the cellar, the rat-runs and the nest, the gold led out "toward your aim" while each step of the job she was doing was "another aim", unmarked (P53, P55–59, P60, P66). The engine offers a `Follow <aim>` row for each held aim (src/frame/notebook.ts:74), but the backstage page draws only the followed aim's rows (web/reader/company-goals.tsx:16), and a job from the same giver is not "followed on into" (src/presentation/undertakings.ts:22, 44-48). Contracts broken: the gold follows the aim pursued; one projection (a client dropping the engine's rows). Acceptance: from the backstage alone (no journal), any held aim can be followed by an engine row every client draws; a job taken while the followed aim cannot be advanced here is offered as the one to follow (or followed, by a stated rule); pinned on the gold-follower's corn-store walk | cold play gold-follower-1, 7 Dec (main d8f374ea, iscoed): P16, P43, P48, P53–P66 | open (7 Dec) | P1 | | gold-thread | M22-beta, Game |
| — | **The gold leads to an aim's place when the act that advances it cannot be done there, and says nothing of how the aim stands.** "Earn your living" is `toward shop` (commoner.kyr:10). AimLeading leads toward it from anywhere (aim-lead.ts:65), whether or not `hire_store` can be had (labour.kyr:17: `not dark()`, `not weary`). After the second job: `Nobody will take you on again until you have slept.` and `WEARY`, with `To Holgar's salt-house — your aim` still gold (P88). The player followed it there four times to find nothing gold (P47, P54, P114, P127). In the evening the hire was offered two pages down and unmarked (o058), so the gold's witness was missing at its destination. The aim's text names "or split wood at the house", which is never led to except from inside the taproom. Its end (20 wages) is never said: at 5 of 20 the player could not tell whether it was done (P37). Contracts broken: the gold stays continuous to its destination; a mark has a witness. Acceptance: a followed aim whose every advancing act is refused here and now is led as waiting, with its reason (until you have slept; until the morning), or toward what lifts the bar (the bed), never toward the refused place; the aim's progress is said where it is followed; a pin on the WEARY turn. Related: OR-2015, OR-176, OR-7537 | cold play gold-follower-1, 7 Dec: P37, P46–P47, P53–P54, P81, P88, P113–P114, P127 | open (7 Dec) | P1 | | gold-thread | M22-beta, Game |
| — | **The Bonfire's gift, "you never want for light", is not kept in play.** A commoner warrior who chose the Bonfire (P12–13; o013: `It burns in the dark: you never want for light`) began in the adit `DARK, A LIGHT TO HAND`, lit a candle (P15–16), and later read `Edith's candle burns down to nothing. NO LIGHT` in the rat-runs (P78), the card still carried (P48). The met scenario (belongings.feature, "the Bonfire: … it burns in the dark"; the-black-cards.pin.test.ts:84) holds on a fragment, not in a made life. Likely cause: `bonfire_light` (data/rules/arcana.kyr:205) not granting `light` for a card drawn in creation, so `benighted` holds (core.kyr:147). Also, CompanyLight (src/presentation/company-light.ts:18-20) ignores a granted light. Contracts broken: an act that lies (a gift chosen at creation that does nothing); promise fidelity. Acceptance: a life made through creation holding the Bonfire is never benighted in an unlit room, by a pin through the made life's opening | cold play gold-follower-1, 7 Dec: P12–P16, P48, P78 | open (7 Dec) | P1 | | belongings | M22-beta, Game |
| — | **The first town's urgent hook leads out of the hex, with no thread inside it.** At Holgar's salt-house the scene opens on the cold pans (`I can't leave the pans. You can.`, P34), and the aim "Find out what has become of Holgar's fuel boat at Reedbridge" is held (P48). But its step is Ianto at the fuel village's staithe (iscoed-pans/situation.kyr:140), across the hex while the map is hidden. The compass shows no way (P124), and Holgar's five pages of topics hold nothing on the boat (P115–123). The one topic that did, `trader_cold` (`once`), was cut at `‘No fuel.’` with `Ask Holgar to go on` pending while the gold stood on Hire on (P36, o043). The player took the gold and never heard the rest, so "No fuel." read as a repeat. Contracts broken: compactification's one place (an adventure's needs generated within the hex); the first town's quests connect forward; the gold never leads away from words owed. Acceptance: the cold pans resolve within the hex (Ianto's boat come down to the town's landing, or a way to it among the scene's ways), or the aim says what bars it and leads to the map's earning; a talk reply cut in turns keeps its "go on" gold over a hire beside it | cold play gold-follower-1, 7 Dec: P34–P36, P48, P115–P124 | open (7 Dec) | P2 | | goings-on | M22-beta, World |
| — | **A held aim's way is folded four presses deep while new ways take the four.** At the salt-house in the evening the four were four new ways (boiling-house, taproom, shrine, chandlery: o054). The corn-store, the place of the rats job just taken (a held aim), was reached only by `Something else…` › `Something else…` › `Other ways from here…` › `More of other ways from here…` (P49–52, and again P55–59). PlaceQuestion folds every unmarked row by kind (src/frame/place-question.ts:92-107), and a held but unfollowed aim's way carries no mark. Contracts broken: one menu, four promoted; elsewhere rows are one flat level; the first dungeon unmistakable from the first town. Acceptance: a held aim's way stands on the first page or the next one, never under a kind's second page; the paging is never more than one level below the four outside a fight | cold play gold-follower-1, 7 Dec: P49–P52, P55–P59 | open (7 Dec) | P2 | | rows | M22-beta, Game |
| — | **The town's errand is offered at an opening's hook, and the hook is forgotten.** In the adit (an uncontested opening), the first lit frame says nothing more of the boy who was calling (o018 → o020). It offers `Earn your living in Porthalen — take it up as your aim` second among four (P16). A gold-follower took it, and that bound the gold to the town's errand for the rest of the life. Undertakings.held withholds the origin's errand only in a contested opening (src/presentation/undertakings.ts:33). Contracts broken: composition by contrast (the hook stands out); the opening's drama leads. Acceptance: in any opening, the origin's errand waits for the town, and the first lit frame keeps the hook (the boy) present | cold play gold-follower-1, 7 Dec: P15–P17 | open (7 Dec) | P2 | | openings | M22-beta, Game |
| — | **A night waited out in a taproom says nothing of the sleep it was not.** Weary, with a room paid upstairs, "Wait until first light — 7h 10m" passed the night and left the company `WEARY` (P113, o126), with no word that waiting is not sleeping or where the bed is. Acceptance: a wait taken weary where a bed is known says so ("You doze on the bench; it is no sleep"), and the room is among the four | cold play gold-follower-1, 7 Dec: P103–P113 | open (7 Dec) | P3 | OR-7537 | lodging | M22-beta, Game |
| — | **The surveyor's son is told gone "before light" an hour after he was seen, and is back the next morning unsaid.** He was offered on the landing at 5 p.m. on Day 1 (P46). About an hour later: `he was gone before light, with a spade` (P81). On Day 2 he is there again, selling the measure (P127). `{t}_tie_goes` fires on the clock at watch 60 (data/generation/town/ties.kyrt:91) under fixed words (:94), and `{t}_tie_returns` (:93) brings him back with no line. Contract broken: told things framed as told, never contradicting what was seen | cold play gold-follower-1, 7 Dec: P46, P81, P127 | open (7 Dec) | P3 | | world-goes-on | M22-beta, World |
| — | **A creature's pointed detail with nothing behind it.** The old buck rat "sits on the heap with a ring round one forefoot … it watches what you carry" (P66; undertown.kyrt:435). After the fight the nest holds nothing to take (P72). The ring exists only in the prose. Contract broken: what the world keeps (prose must not be the only place a thing exists, when it is offered as present) | cold play gold-follower-1, 7 Dec: P66, P72 | open (7 Dec) | P3 | | discovered-things | M22-beta, World |
| — | **Generic replies to a giver's own crisis.** Holgar, whose pans are going cold, answers "what the matter is in Porthalen" with `‘Trade is poor … trouble under the town.’` (P41). "Ask where next" gets his own life (`‘Out … One more winter behind this counter’`, P123) | cold play gold-follower-1, 7 Dec: P41, P123 | open (7 Dec) | P3 | | topics-from-awareness | M22-beta, World |
| — | **A stranger's join line for a trapped boy.** Dai Probert, trapped by a beast in the drift, joins with `‘Why not … It's not as if anything is keeping me here.’` (P21; data/voice/join.json:26, chosen by bond alone) | cold play gold-follower-1, 7 Dec: P21 | open (7 Dec) | P3 | | voices | M22-beta, World |
| — | **Creation draws the ancestries twice.** The ancestry page draws each ancestry twice: as cards (`HUMAN — Quick to any trade`) and as rows (`Human — Quick to any trade`), both pressable, so "Human" was ambiguous (P1–2). Contract broken: one menu, from one source | cold play gold-follower-1, 7 Dec: P1–P2 | open (7 Dec) | P3 | | creation | M22-beta, Game |
| — | **Creation mixes holding and pressing.** It says "hold it to take it" (o001), but the stars' row reads `Be born under these stars — Hold it, or press again` and took two presses (P3–4) | cold play gold-follower-1, 7 Dec: P3–P4 | open (7 Dec) | P3 | | creation | M22-beta, Game |
| — | **Keen-eyed's gift is Lore +2** ("Has read and remembers… old histories, scripts and the workings of magic", P7): the name promises the eye, the gift is the book | cold play gold-follower-1, 7 Dec: P7 | open (7 Dec) | P3 | | creation | M22-beta, World |
| — | **The character page contradicts itself on the mind.** It says `INTELLIGENCE dense` and, under "Who they are", `Mental incisive, profound, tutored` (P48) | cold play gold-follower-1, 7 Dec: P48 | open (7 Dec) | P3 | | temperament | M22-beta, Game |
| — | **Text fragments and an empty slot.** The Threat card's first line reads `A low.` under the badger (P23) and `A long.` under the centipede (P73) (web/reader/stage/place-stage.tsx:157, `c.says[0]`; source not located). A talk row reads `Tell Holgar the rats … nest and all — , for you` (P83), with an empty slot before ", for you" | cold play gold-follower-1, 7 Dec: P23, P73, P83 | open (7 Dec) | P3 | | first-reads | M22-beta, Game |
| — | **An ability's line stays under the menu after the act.** After Cleave was used and missed, `Cleave → the old buck rat: 3 in 5 · a killing blow carries on to another · again after 3 turns` stays under the menu (P67–70), and the player took the act for not done | cold play gold-follower-1, 7 Dec: P67–P70 | open (7 Dec) | P3 | | fights | M22-beta, Game |

**To add to existing rows (no new row):**

- **OR-7537** (lodging, P2): the second sighting. Weary at the Stone Horn with a room paid; the gold on the salt-house
  (refused work), the room under Something else… (P88, P104–P113). Consider raising it to P1 with the gold-loop row.
- **OR-2324** (talk-focus, P2): the gold `Hire on … — Holgar` opened his talk (P35).
- **OR-1082:** "the fallen walls you heard of" (P40).
- **OR-214** (fights, P2): the buck rat "hard fight", two rounds, unhurt (P66–71).
- **FH-13:** the bed is found by paging Kynes's talk, page 3 of 4, about 11 presses (P93–P103).

**Unverified, for a contact sheet:**

- "Awarrior" / "WHAT IT COSTEdith" / "STILL TO DOEarn" (P5, P28, P64): the data has the space. This is likely the cold
  driver's join.
- The portrait credit above INNKEEPER (P87).
