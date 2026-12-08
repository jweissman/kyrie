# Cold triage: wanderer, 8 December (Sable, catfolk thief, died; Edith, human warrior)

Round: /var/tmp/kyrie-cold/2026-12-08-wanderer-1 (main b45f9d9f, world iscoed, 1280x800, painted). A blind cold
agent, not human acceptance. Read-only triage against origin/main b3bcea8d1. b45f9d9f is its parent with documents
only, so line numbers hold for the build that was played.

**Press numbering.** `oNNN` is the NNNth `@@ end` block of out.txt, which is also line NNN of turns.txt. The report's
P numbers are the agent's own count, and they run about 5 to 25 behind the o numbers. Mapping used: P16–17 = o019–o020
(o021 the hold); P59–63 = o066–o070; P101 = o115; P116–119 = o128–o132; P122 = o136; P138 = o157; P145–157 =
o162–o178; P160 = o182; P176 = o199; P178–181 = o202–o206; P203 = o228.

## 1. Audit

| # | claim (report) | presses | the page's words | verdict | row |
|---|---|---|---|---|---|
| C1 | "drawn a darker card": catfolk blood or low birth? | o018; out:186 | `Your catfolk blood has drawn a darker card.`, after the standing's `Difficult — Low birth: a darker card is drawn at the end of the making.` | confirmed | none (new, P3) |
| C2 | Carries a knife, but the sheet has a dagger and a laborer's shovel | o024, o043; out:316 | summary `Carries — A knife`; sheet `A dagger`, `A shovel … Yours from your days as a laborer`, head `once a laborer`; the calling page said `CARRIES Thieves' tools`, and the sheet has none | confirmed | none (new, P3) |
| C3 | the sheet contradicts itself | o043 | `STRENGTH weak` vs Physical `… mighty …`; `WISDOM superficial` vs Social `… wise` | confirmed (third round). The AC worry is not supported: the sheet says `a common foe needs 17 or more` | OR-7999 (open, P3) |
| C4a | Holgar greets his own hand as a stranger | o065→o066, o070 | o065: `'Where were you? … I can't leave the pans. You can.'`; o066: `Holgar takes in your road dust. 'What do you need?'`; o070: `'If you've a back, I'll pay for it. Get me fuel and there's work here after.'` | confirmed | none (new, P2) |
| C4b | Gwil: "A stranger!" to a salt-worker of the town | o115 | `'A stranger!' says Gwil Pryce. 'Sit. Ask.'` | confirmed | none (same new row) |
| C4c | Carlin: "A stranger!" | o228 | `'A stranger!' says Carlin. 'Sit. Ask.'` | **not supported**: Edith's life is the drover's (o180 `DOWN THE DROVE ROAD`), newly come down from the hills, so in Porthalen she is a stranger. The line is the same stock one (address.json:126) | — |
| C5 | "the fallen walls you heard of" that I had not heard of | o071 | `Ask Holgar about the bend in the old road at the fallen walls` / `'Merekeep: the fallen walls …'` / `Holgar has a name for the fallen walls you heard of: Merekeep.` | **not supported** as a grounding defect: the walls were heard of in the same answer. What it does show is the pressed "Ask for news" recorded as another question | OR-8010 (open) re-confirmed |
| C6 | "for the Gaffer" never explained | o100–o101 | `'All I have, for the Gaffer.'` | confirmed: the chief is named by his name before anyone has told of him (data/kits/bounty/widow/patron.kyr:21, `{chief}`) | none (prose row, P3) |
| C7 | the drover story leaked into a life that never shared it | o132 | `'He knew they'd be waiting,' says Owain. 'He threw the stick to you, not to them.'` | confirmed as a line that presumes a past this life never had. **Not a leak across lives**: Sable's life came first, and life 2 tells the drover past by its own event (o216, `He threw his tally-stick down for you.`). Campaign isolation is not shown broken | none (new, P2) |
| C8 | "One touch starts the old orrery…" before it is touched | o162 | `One touch starts the old orrery. Every ring takes up another ring's motion. The sky in the dome becomes a diagram …` before `Set the old orrery's rings in motion` is pressed | confirmed (editorial) | none (prose row, P3) |
| C9a | death page: "set upon as you went to wait a while" | o178 | `You were set upon as you went to wait a while.`, where the act pressed was `Stand your ground` (o165) | confirmed: an act misnamed in the durable record | none (new, P2) |
| C9b | "the country … remembers you", and nothing remembered | o178 | `Begun again, the country is as it was on its first day, and remembers you.` | **not supported**: the memorial is written where the life fell (src/memorial.ts; src/cli/runner-ending.ts:22-23), and Edith never went to the dome. A later round should visit the place of a death | — |
| C10 | "a shin barked … You take 0 physical damage" | o182 | `On hands and knees over the wet stone, a shin barked on a fallen prop …` / `You take 0 physical damage (14 HP left).` | confirmed | none (prose row, P3) |
| C11 | "does not tear the old boar badger's armour" | o199 | `The blow does not tear the old boar badger's armour. The old boar badger turns the worst of it aside.` | confirmed | none (prose row, P3) |
| F1 | "Set the cards aside" pressed twice, nothing, no word | o018→o019→o020, o021 | o019 and o020 are identical to o018; only `hold` (o021) went on. The step's line reads `Press a card to turn it over; hold it to keep it.`, and no `Hold it, or press again` arms on this row as it does elsewhere (o023) | confirmed | OR-7997 (open, P3), progress line below |
| F2a | Backstab "only while Hidden", just after "Sable is hidden", did nothing | o167, o169, o171→o172 | o167 `Sable uses Smoke Screen. Sable is hidden.`; o169 Sable attacks and misses, and the note still says `Smoke Screen: the whole company is hidden for 6 turns`; o171 `Backstab — only while Hidden`; o172 is identical | confirmed. The row does give its reason, but the page never says the hiding ended: Sable's own attack removed it | none (new, P2) |
| F2b | "Back" in that submenu did nothing | o173 | `More than one control fits "Back": [#2] Backstab … [#5] Back — Esc` | **not supported**: the harness refused an ambiguous name, and the page was never pressed | — |
| F3 | "Heave the fallen prop up alone": two presses and a hold, nothing | o201→o204 | the row `Heave the fallen prop up alone — Edith takes the weight` stays on offer; o203 and o204 are identical to o202, with no Result, no strain and no state change | confirmed | OR-7120 (open, P1), progress line below |
| F4 | after the yield: "Attack — Long-press again to repeat", and a red "Put out … light" | o206 | `[#1] Put out Edith's light for good (red mark)` / `[#2] Attack — Long-press again to repeat` | confirmed for the Attack row: it names no one, and the badger has yielded and gone into its sett. The red mark on putting out a light underground is plausibly a real danger, so that part is not supported | none (new, P2) |
| F5a | one curious press killed a 6 hp thief, with no warning on the row | o162–o177; shots/001.png | o163 `Stand your ground — The lights in the dome will not wait for it`, drawn neutral with no estimate (the screenshot shows no mark at all); o165 `They are more than you can take.`; o177 `Sable falls. The fight is lost.` Compare the badger's row (o187): `Attack an old boar badger — Should be won: … (red mark)` | confirmed | none (new, **P1**) |
| F5b | wisps that come "after dark" came in the afternoon | o162 | head `AFTERNOON, RAINY`; the warning is given and kept | confirmed (found in triage): the wisps are `Seen when hour(clock) >= 19 or hour(clock) < 6`, with the role `… after dark` (outskirts.kyrt:109-112) | same new P1 row |
| F5c | Flee "3 in 4" failed twice | o176–o177 | `Flee: 3 in 4 · ends the fight for all`; `Sable tries to get away, and cannot.` twice | **not supported** as a defect: two failures have a 1 in 16 chance. Wanted: a seeded check that the stated odds are the roll's odds (lowest rung) | — |
| F6a | P122: "Into the Stone Horn" gone when pressed | o118 → o135/o136 | o118's four held `Into the Stone Horn by the door`; after Owain's talk, o135's four are `Search for the four … / To the customs-house / Weave the garland a little / Walk out along the sea-wall`; o136 `Nothing to press says "Into the Stone Horn"` | confirmed: the four retaken by new rows | OR-7989 (open), progress line |
| F6b | P138: "To the judgement hall" gone | o155–o157 | o155 offers `To the judgement hall — further in` on the first page; the agent pressed `Something else…` (o156), then the name (o157) | **not supported**: the agent's own navigation | — |
| F7a | the dome has no painting | shots/001.png | the left panel is empty dark, under the title `The dome` | confirmed. Needs a contact sheet and an asset check to tell a missing plate from a selection failure | none (new, P2) |
| F7b | "Your character" twice | o163, o149 | o163 `[#3] Your character` … `[#6] Your character`; o149 (Yourself…) `[#1] Your character` … `[#9] Your character` | confirmed (also in the Yourself fold) | none (new, P3) |
| F8a | "Awarrior fights for a living" | out:270 | `Awarrior fights …` (the source reads `A warrior`, data/catalog/classes.json:8) | **needs a contact sheet**: probably a drop cap's textContent. If the page draws it apart, the accessible text still runs the words together | — |
| F8b | "WHAT IT COSTSable unhurt" | out:1214, o177 | `WHAT IT COSTSable unhurt · Dai Probert unhurt` | **needs a contact sheet**: a label span with no separator (web/reader/stage/fight-stage.tsx:185). The accessible name runs together either way | (fold into OR-8000 if drawn) |
| F8c | stray "A low." under DANGER | out:983, 1002, 1019, 3444 | `A low.` | confirmed | OR-8000 (open, P3) re-confirmed |
| F8d | the Guldríce agent's line breaks off at a comma | o095 | `'… from the last of the princes,' says the Guldríce agent,` / `YOU KNOW NOW — …` / then (go on) `'and I have the parchment …'` | confirmed: a sentence split across a press, with a notice in between | none (prose row, P3) |
| F8e | the "— , for you" row | o095 | `Ask for something to go down with · the Guldríce agent told you — , for you (green mark)` | confirmed | OR-8000 (open, P3) re-confirmed |
| F9 | no non-violent way past the badger | o187 | the only non-attack row is `To the old gallery — An old boar badger will not wait for it` (a retreat) | confirmed as a gap, but it is a direction or requirement, not a defect | wanted scenario (draft R1) |
| W1 | the tree invites a strip of cloth, and no row ties one | o146, o152 | `There is room on the low branches for another strip of cloth.` The act exists (`Change tie "Tie a strip of cloth to the old tree, as the folk do"`, outskirts.kyrt:102), drawn as `[#1] the rags on the old tree` under Something else (o146), and the agent never opened it | **not supported** as "no act". Confirmed as a remainder of OR-2080's contract: a thing holding one act is drawn by its name, not its act, outside the four | none (new, P3) |
| W2 | "Ask Holgar why the pans are cold" only opened the talk | o065→o066 | the four's `Ask Holgar why the pans are cold — an aim (blue mark)` gave `Holgar takes in your road dust. 'What do you need?'` and the question one press deeper (o067) | confirmed (not in the report's list) | OR-2324 (open, P1) re-confirmed |
| W3 | "Ask Owain how many head" only takes up an aim | o233 | `You set your mind to it.` | confirmed | OR-8003 (open) re-confirmed |
| W4 | the town hidden behind four pages of Other ways | o137–o142 | `Something else…` › `Something else…` › `Other ways from here…` › `More of other ways…` ×3 | confirmed | OR-8006 / OR-7989 (open) re-confirmed |
| W5 | Water the drove: "no text change" | o240 | `Bucket after bucket from the trough, until your arms go and the bawling stops …` | **not supported** | — |

**Count:** 27 confirmed (counting C4a and C4b as one, and the W rows), 8 not supported, 2 needing a contact sheet.

## 2. Causes (origin/main)

**(a) Controls that do nothing and say nothing**
- *Set the cards aside.* src/creation/card-draw.ts:73-76 deals the aside as one more card of the draw step. The step's
  `how` is `Press a card to turn it over; hold it to keep it.`, so a press reads or turns it. The aside has no face
  to turn, so the press changes nothing and says nothing (its `say: 'You begin with no card.'` is never drawn). The
  rows that take by "press again" arm with `Hold it, or press again` (web/reader/creation/take-row.tsx:19,
  set-out.tsx:27); this row never arms.
- *Backstab while "hidden".* Smoke Screen gives `status: hidden` for 6 (data/sources/orsino/registry.json:2546-2550).
  Hidden is lost on the bearer's own attack (`onAttack: removeStatus Hidden`, registry.json:71386-71389). Sable
  attacked in round 2, so the hiding ended, and no line says so. The Smoke Screen note (`hidden for 6 turns`) stays
  under the menu (OR-8001's family). Backstab is then drawn as a disabled choice with its reason
  (src/ui/unusable.ts:28-29; src/presentation/choice-list.ts:385-387) under a page that last said
  `Sable is hidden.` A press on a disabled row gives no answer.
- *Heave the fallen prop.* This is OR-7120's cause, unchanged: the drawn row is the prop's likeness
  (`adit__prop#look`), not `heave_alone`. The act itself is well formed and its Requires held: clear (badger
  yielded), lit, Dai not along, no crowbar held (data/openings/adit/opening.kyr:121-127).
- *"Back" in the abilities submenu.* The harness's ambiguity (o173), not the page.

**(b) Stranger and old friend in the same hour**
- The greeting is chosen by bond (src/narrative/voice-context.ts:50-66). The pans origin
  (data/origins/pans/origin.kyr) asserts no `homeOf(party, …)` (only data/origins/kin/origin.kyr:6 does) and no bond
  with the salter. So everyone in Porthalen, Holgar included, is bond `stranger`, and the moment is `first`: the
  salter's own Event speech (data/openings/adit/after.kyrt `--- pans`) is not a meeting (voice-context.ts:30).
- The manner lines carry no `bond` condition and say "stranger" in their words: `'A stranger!' … 'Sit. Ask.'`
  (data/voice/address.json:126, cheerful) and `takes in your road dust` (:294, compassionate). They are chosen for
  every non-kin bond.
- Holgar's topic is written for a hired stranger: `'If you've a back, I'll pay for it. Get me fuel and there's work
  here after.'` (data/goings-on/iscoed-pans/situation.kyr:51). It does not read the pans origin, whose salter owes
  this life a week's wage.

**(c) The drover's past said to a salt-worker**
- `Topic owain_bran … "Ask Owain about Bran" when not freed(party) and not sent(party) once`, saying `He threw the
  stick to you, not to them.` (data/goings-on/iscoed-drove/situation.kyr:118-120). It has no condition on the life
  being the drove's. The module already knows the distinction: `held_seen` is "seen by a company the drove is not
  theirs" (same file, about :22-24), but this topic does not use it. One situation module, not two lives' state, so
  no isolation breach.

**(d) A curious press kills, with no witness**
- The wisps (data/generation/town/outskirts.kyrt:108-113) are `Temperament territorial. Lair {t}_stones_dome`, a
  weighted variant (`--- dome wisps 3` against `--- dome quiet 1`), and `Seen when hour(clock) >= 19 or
  hour(clock) < 6`. The warning is computed by Patience.warning (src/presentation/patience.ts:17-31), which checks
  able, routed, peaceable, tolerates and lair, but never the creature's `Seen when`. So "pale lights … after dark"
  warn and come on at mid-afternoon.
- While warned, the frame offers the short wait relabelled `Stand your ground` (src/presentation/engaged.ts:50 and
  :73 for `does === 'wait'`; the frame's camp at :50). The row carries the patience note (patience.ts:50) but no
  DangerSense estimate and no danger mark. The attack row carries both: o187's `Should be won … (red mark)`. The
  reckoning `They are more than you can take.` is said only once the fight has begun (o165). OR-1391's closed
  contract ("each dangerous class has a truthful witness before it … asks before it is joined") is held for attacks
  and dungeon bands, not for a threat answered by standing.
- Flee: two misses at the stated 3 in 4 are a 1-in-16 event. Not evidence of a defect.

**(e) The death page names another act**
- src/narrative/obituary.ts:91-97 (`began`) words the prelude's action by its operator's name
  (`campaign.operator(event.prelude?.action …).name`). The pressed row was the `wait` operator, relabelled
  `Stand your ground` by Engaged (engaged.ts:73), so the obituary says `as you went to wait a while`. It also treats
  the company's own choice to stand against a warned threat as being "set upon" (only `Provocation.of(action)` is
  excepted).
- The "remembers you" line (obituary.ts:64-65, :85-86) has a keeper, the memorial (src/memorial.ts). Not shown false.

**(f) Rows gone when pressed**
- P122 is the four retaken by new rows after a talk: o135's `Weave the garland a little` and `Walk out along the
  sea-wall`, besides the new aim's two. The Stone Horn, on the four moments before, was folded
  (src/frame/place-question.ts:92-107, as OR-7989 cites). P138 was the agent's own navigation.

**(g) Wording**
- `You take 0 physical damage`: the hazard `dark_knock` deals 1d4 `unless dexterity save` (opening.kyr:28). A held
  save is still told as an amount, src/presentation/combat-presenter.ts:40 (`takes ${event.amount} … damage`),
  tidied by narration.ts:94. The Result prose `a shin barked` (opening.kyr:34) is said whatever the save.
- `does not tear the old boar badger's armour`: the shred condition's `held` line (data/voice/conditions.json:591)
  is said of a beast whose armour is its hide.
- `One touch starts the old orrery …`: the Wonder's description (outskirts.kyrt:87) is drawn as present-tense
  narration while the orrery is still.
- `for the Gaffer`: patron.kyr:21 fills `{chief}` with a name no one has given.

**(h) The dome and "Your character" twice**
- No painting: the screenshot's left panel is empty. The cause is not located (no plate for the dome, or a selection
  falling through to nothing). It needs the contact sheet and the asset index, which this triage cannot read (the
  assets are not in a sparse checkout).
- `Your character` twice: in the warned frame (o163) and in the Yourself fold (o149), the party's own row is drawn
  among the rows as well as in the rail. Cause not located; the Yourself fold and Engaged.screen's party acts
  (engaged.ts:54) are the candidates.

## 3. Progress lines (existing rows re-confirmed)

- **OR-7120** (open, P1, testing): 8 Dec, met in play by the wanderer cold round (cold-1208-wanderer, o201–o204): `Heave
  the fallen prop up alone — Edith takes the weight` offered on the page after the badger yielded, pressed twice and
  held, with no Result, no strain and no change. A player-facing act that does nothing, not only a walk's red.
  Suggest moving its capability to openings (or rows) with "when" M22-beta, Game.
- **OR-7997** (open, P3, creation): 8 Dec, met again by the wanderer cold round (o018–o021): `Set the cards aside`
  pressed twice did nothing and said nothing; only a hold took it, with no `Hold it, or press again` armed. A silent
  control, not only a mixed grammar (card-draw.ts:73-76: the aside is a card under "press to turn over"). Suggest P2.
- **OR-7999** (open, P3): 8 Dec, met a third time (wanderer, o043): `STRENGTH weak` against Physical `mighty`;
  `WISDOM superficial` against Social `wise`.
- **OR-8000** (open, P3): 8 Dec, met again (wanderer): `A low.` under the badger in both lives (out:983, 3444); `Ask
  for something to go down with · the Guldríce agent told you — , for you` (o095). If the contact sheet shows the
  `WHAT IT COST` label run into its text (fight-stage.tsx:185) or `Awarrior` (classes.json:8 is clean), add them here.
- **OR-7989** (open): 8 Dec, met again (wanderer, o118→o136): `Into the Stone Horn by the door`, on the four before
  Owain's talk, was folded after it by `Weave the garland a little` and `Walk out along the sea-wall`, and the press
  found nothing.
- **OR-8006** (open): 8 Dec, met again (wanderer, o137–o142): the landing's places at four a page, three `More of
  other ways` deep.
- **OR-2324** (open, P1): 8 Dec, met again (wanderer, o065→o067): the four's `Ask Holgar why the pans are cold`
  opened the talk on a greeting, with the question one press deeper.
- **OR-8003** (open): 8 Dec, met again (wanderer, o233): `Ask Owain how many head came down`, pressed in the taproom,
  says only `You set your mind to it.`
- **OR-8010** (open): 8 Dec, met again (wanderer, o071): `Ask for news` recorded as `Ask Holgar about the bend in the
  old road at the fallen walls`.

## 4. Drafted rows (buglist form; no ids)

Urgent first. Kind in brackets.

| — | what | sources | status | pri | blocked by | capability | when |
|---|---|---|---|---|---|---|---|
| — | **[defect] A warned threat answered by "Stand your ground" carries no danger witness, and it killed a first-day life.** In the dome above Porthalen (a town wonder, a curious press away from the landing), after `Set the old orrery's rings in motion`, the frame offered `Stand your ground — The lights in the dome will not wait for it`, drawn neutral with no estimate and no mark (o163, shots/001.png). Pressed, it opened `They are more than you can take.` (o165), and the 6 hp thief died in four rounds (o177). The attack row on the badger says `Should be won … (red mark)` (o187). Engaged relabels the wait (src/presentation/engaged.ts:73) and adds only Patience's note (patience.ts:50); DangerSense is not read for it. Besides: the wisps are `Seen when hour(clock) >= 19 or < 6`, with the role "after dark" (data/generation/town/outskirts.kyrt:109-112), yet warn and come on at mid-afternoon, because Patience.warning (patience.ts:17-31) does not read `Seen when`. Contracts: Danger is genuine, and has a truthful witness before it is joined (OR-1391's closed contract, here unmet for a threat answered by standing); what the world keeps (a creature of the dark abroad in daylight). Acceptance: every row that lets a warned threat come on (stand, wait, an act that spends the patience) carries the same reckoning and mark as an attack on it; a creature `Seen` only at night neither warns nor comes on outside those hours; a fragment with a territorial pair and a level-1 thief proves both, headless | cold play wanderer-1, 8 Dec: o162–o178, shots/001.png | open (8 Dec) | P1 | | genuine-danger | M22-beta, Game |
| — | **[defect] The death page names an act the player did not choose.** `You were set upon as you went to wait a while.` (o178), where the act pressed was `Stand your ground` (o165). Obituary.began (src/narrative/obituary.ts:91-97) words the prelude's action by its operator's name, and the stand is the `wait` operator relabelled (engaged.ts:73). It also calls the company's own choice to stand "set upon". Contracts: narration is durable, and history keeps the text the player saw; an act does not lie in the record. Acceptance: the obituary names the act by the words of the row pressed (`It began when you stood your ground against the lights in the dome.`), held by a fragment death after a stand | cold play wanderer-1, 8 Dec: o165, o178 | open (8 Dec) | P2 | | death-leaves | M22-beta, Game |
| — | **[defect] The salt-pans life is greeted as a stranger by its own master and town.** Holgar, who has just said `Where were you? … I can't leave the pans. You can.` and owes the life eighteen coin (o065), answers the next press with `Holgar takes in your road dust. 'What do you need?'` (o066) and `If you've a back, I'll pay for it … there's work here after.` (o070). Gwil on the landing: `'A stranger!' … 'Sit. Ask.'` (o115). Causes: the pans origin (data/origins/pans/origin.kyr) asserts no `homeOf` and no bond with the salter, so VoiceContext.bond (src/narrative/voice-context.ts:50-66) gives `stranger` and the moment `first`; manner-only lines whose words say stranger (data/voice/address.json:126, :294) are chosen for any non-kin bond; Holgar's topic (data/goings-on/iscoed-pans/situation.kyr:51) is written for a hired stranger. Contract: identity and continuity (who the life is to the people of its own town, as its opening told it). Acceptance: a life of the pans is a neighbour in Porthalen and expected by the salter; no line whose words say "stranger" or "road dust" is chosen for a neighbour, employer or creditor; a pin over each Iscoed origin's first greeting by its master | cold play wanderer-1, 8 Dec: o065–o070, o115 | open (8 Dec) | P2 | | voices | M22-beta, Game |
| — | **[defect] A town situation speaks to every life as the drover.** To Sable, a salt-worker who never came down with the drove, Owain says `He threw the stick to you, not to them.` (o132). The topic `owain_bran` (data/goings-on/iscoed-drove/situation.kyr:118-120) is ungated on the life's origin, though the module already keeps `held_seen` for "a company the drove is not theirs". Not a leak across lives (Sable's life came first, and the drover's life is told the stick by its own event, o216). Contract: identity (a line presumes a past only where the life has it). Acceptance: `owain_bran` for a company not of the drove says what Bran did without "to you"; a census over the Iscoed situations' topics for second-person pasts that read no origin | cold play wanderer-1, 8 Dec: o132; o216 for contrast | open (8 Dec) | P2 | | bonds | M22-beta, World |
| — | **[defect] A status lost in a fight is never told, and the ability that needs it is a dead row under "X is hidden".** `Sable uses Smoke Screen. Sable is hidden.` (o167). Sable then attacks (o169), which removes Hidden (data/sources/orsino/registry.json:71386-71389, `onAttack: removeStatus`), and nothing says so; the note `Smoke Screen: the whole company is hidden for 6 turns` stays under the menu. `Backstab — only while Hidden` (src/ui/unusable.ts:29) is drawn, and a press on it gives no answer (o171→o172). Contracts: every state that gates an act is witnessed (a pip has a witness); a selectable row that does nothing says why when pressed. Acceptance: a status's ending is told in the round it ends (`The smoke thins; Sable is seen.`); a disabled choice pressed answers with its reason; a fragment fight with Smoke Screen → attack → Backstab proves both | cold play wanderer-1, 8 Dec: o167–o172 | open (8 Dec) | P2 | | fights | M22-beta, Game |
| — | **[defect] After a beast yields, a bare "Attack" is offered with the repeat hint.** At the drift, the badger yielded and gone into its sett, `Something else…` (red mark) holds `Attack — Long-press again to repeat` (o206): no one named, a repeat of the act that began the fight (src/session/repeat-guard.ts:16), against a beast that has yielded. Contracts: every selectable row has an intelligible label; the Atlas red means an opportunity in the scene now. Acceptance: a yielded or routed creature is not offered as an attack's target; a repeat row keeps its object's words | cold play wanderer-1, 8 Dec: o206 | open (8 Dec) | P2 | | rows | M22-beta, Game |
| — | **[defect] The dome above Porthalen is drawn with no painting.** At 1280×800 the resting scene's painting panel is empty dark under `The dome` (shots/001.png, o163). Not located: a missing plate for the dome, or a selection that falls through to nothing. Contract: a painting is never replaced by text, and a place is never drawn with none. Acceptance: the outskirts' places (old stones, tree, judgement hall, dome) each draw a painting on the contact sheet at 1280 and 390 | cold play wanderer-1, 8 Dec: shots/001.png | open (8 Dec): needs the contact sheet and the asset index | P2 | | paintings | M22-beta, Game |
| — | **[defect] "Your character" is drawn twice.** In the warned frame at the dome (o163: `[#3] Your character` … `[#6] Your character`) and in the Yourself fold at the old tree (o149: `[#1]` … `[#9]`), the life's own page is a row and also the rail's. Contract: one menu, from one source. Acceptance: the character's page is offered once on any page | cold play wanderer-1, 8 Dec: o149, o163 | open (8 Dec) | P3 | | rows | M22-beta, Game |
| — | **[defect] A thing that holds one act is drawn by its name, not its act, outside the four.** The old tree says `There is room on the low branches for another strip of cloth.` Its act `Tie a strip of cloth to the old tree, as the folk do` (outskirts.kyrt:102) is drawn as `the rags on the old tree` under Something else (o146), and a curious player searched every page for it and did not find it (P131–137). OR-2080's closing carries a thing's one act by its words in the four (PlaceQuestion.alone) only. Contract: a told invitation leads to its act; a row says what it does. Acceptance: on every page of the place question, a thing with one act open is drawn as that act | cold play wanderer-1, 8 Dec: o146–o152 | open (8 Dec) | P3 | | rows | M22-beta, Game |
| — | **[defect] Creation's carries and its darker card say other than what the life gets.** The summary reads `Carries — A knife` (o024); the sheet holds `A dagger` and `A shovel … Yours from your days as a laborer` (o043), an origin never asked, and not the thieves' tools the calling page promised (out:316). The card step says `Your catfolk blood has drawn a darker card.` (o018), though the standing said `Low birth: a darker card is drawn` too: CardDraw.dealt names only the first difficult choice (src/creation/card-draw.ts:53, `difficult(…)[0]`). Contract: creation's summary is what the life sets out with; the reasons said are all the reasons. Acceptance: the summary's Carries lists what the sheet holds on arriving (origin's gear included, named as the sheet names it); the card step names every choice that drew the card | cold play wanderer-1, 8 Dec: o018, o024, o043; out:186, 316 | open (8 Dec) | P3 | | creation | M22-beta, Game |
| — | **[defect] Words that disagree with the event.** (1) `a shin barked on a fallen prop …` / `You take 0 physical damage (14 HP left).` (o182): a held save is told as an amount (src/presentation/combat-presenter.ts:40, narration.ts:94), and the act's Result (data/openings/adit/opening.kyr:34) says the hurt whatever the save. (2) `The blow does not tear the old boar badger's armour.` (o199; data/voice/conditions.json:591) of a beast's hide. (3) `One touch starts the old orrery … The sky in the dome becomes a diagram …` (o162) while the orrery stands still: a Wonder's description drawn as present narration (outskirts.kyrt:87). (4) `All I have, for the Gaffer.` (o100), the chief named before anyone has told of him (data/kits/bounty/widow/patron.kyr:21). (5) `'… from the last of the princes,' says the Guldríce agent,` cut at a comma across a press, with a notice between (o095). (6) `It could go wrong. — It could go wrong. Choose it again to do it.` (o181). Contract: the prose says what happened; empty words are an obstacle. Acceptance: a held save tells no amount and the Result has a held variant; the shred line says "hide" of a beast; a Wonder's still state is told as still; a name is said only once grounded; a speech is not split mid-sentence; a caution is said once | cold play wanderer-1, 8 Dec: o095, o100, o162, o181, o182, o199 | open (8 Dec) | P3 | | narration | M22-beta, Game |

**Wanted scenarios (not defects):**

| — | what | sources | status | pri | kind | capability | when |
|---|---|---|---|---|---|---|---|
| — | R1. A way past the adit's badger that is not a fight: bread from the bait-bag thrown to it, or backing off and waiting until it goes to its sett. The opening's `clear` already reads `routed` and `yielded` (opening.kyr:100), so a non-violent route should end in one of them. Feature file: openings | cold play wanderer-1, 8 Dec: P39, P165 | open | P3 | requirement | openings | M22-beta, World |

**The raise builder's language friction (capability: forms, doc/features/V-language/forms.feature):**

| — | what | sources | status | pri | blocked by | capability | when |
|---|---|---|---|---|---|---|---|
| — | **[requirement] A module's turn does not depend on how its declarations are split across files.** In whaleface, keeping the raised Kyr in the script's order moved the rule-then-ending turn by one step, and reach fell 113→112. Within a module, rules are asked once a pass in declaration order (OR-7793's closing kept that default; `Rules settle.` is opt-in). Across files, that order is the file order (sorted names, e.g. src/cli/scene-lint.ts:41 `readdirSync(dir)….sort()`), which an author does not see and raising changes. Wanted: a raised or multi-file module is order-free within a watch: `Rules settle.` by default for modules raised to scenes, or the lowering keeps the source module's declaration order. Lint warns where an Ending's or Event's condition reads a fact a later-declared rule asserts in the same pass. Acceptance: whaleface's reach at 113 with its Kyr in any file order; a fragment with a rule and an ending in two files, both orders, the same turn (the oracle agreeing) | raise builder, 8 Dec (whaleface) | open (8 Dec) | P2 | | forms | M22-beta, Instruments |
| — | **[defect] The scene lint drops a module file it cannot parse, without saying so, and reports false bind errors.** SceneLint.compiled reads the folder's companion `.kyr` files into the vocabulary with `try { ModuleParser.parseWithin(…) } catch { /* the Kyr lint's */ }` (src/cli/scene-lint.ts:42). A file that fails to parse adds nothing, so PersonaLint (scene-lint.ts:51) reports every name it declares as unbound in the scripts, and the true fault is not said. SceneTool.claims does the same (src/cli/scene-tool.ts:71, `catch { return []; }`). Contract: the lint says each fault at its place (`bin/kyrie lint` is the gate); a failure is never swallowed into a misleading one. Acceptance: a companion `.kyr` that fails to parse is an error at its own line in `scene lint`, and the bind check is skipped for its folder (or its names marked as unknown, not unbound); a fixture folder with a broken companion proves it | raise builder, 8 Dec | open (8 Dec) | P2 | | forms | M22-beta, Instruments |

## 5. Not filed, with why

- Flee failing twice at 3 in 4 (a 1-in-16 event). A seeded check of stated odds against the roll is cheap and worth
  adding to fights.feature if not held already.
- "Back" in the submenu (the harness's ambiguity), P138's vanished row (the agent's navigation), Carlin's "A
  stranger!" (true of the drover), "remembers you" (a memorial is kept at the place of death), and Water the drove
  (its text is there).
- The fen-boat bought and held as an aim from Gatesend, not a thing carried (P105, P120). The boat is presumably kept
  at Gatesend. Its sale says `walks you down to the water`, with no word that she is moored elsewhere. Worth a look by
  the World stream, but it has no evidence of a lie yet.
