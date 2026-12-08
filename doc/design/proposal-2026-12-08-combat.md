# Combat, rethought: a design before the build (OR-8025, OR-8024)

A design helper's study for the lead, 7–8 December. It changes nothing; it says what is wrong, the three ways the
owner named, a page, and what to prove first. Sources: src/battle.ts, src/ui/combat-model.ts,
src/presentation/choice-list.ts (`combat`, `pace`), src/press-on.ts, src/presentation/danger-sense.ts,
web/reader/stage/fight-stage.tsx, web/reader/fight.css, the contact sheets of the hall of the bones
(01–08, fight1x1 and fight2x3, at 1280×800 and 390×844), the 7 December cold rounds, and the 29 November study
(doc/design/direction-2026-11-29-combat.md).

## 1. Diagnosis

**1.1 A choice rarely changes the fight.** The 29 November study measured it: on the same seed, the game's tactics
and the plain blow ended a fight differently in 15% of fights, against 24% from the next seed's dice alone. The
choice matters less than the luck. The tactics beat the plain blow beyond chance in 30 of 128 band × calling pairs,
and the thief, mage and monk alone have nearly no choice that moves a fight. The hand holds 8 kinds of act and a
fight takes 1. The cold round confirms it: the impatient presser won fights by pressing T, "Let X fight this turn",
eight presses for the ossuary fight and its candle. With no choice to make, the player takes the button that skips
the choosing.

**1.2 Fights are long grinds of small blows, or over before they start.** The fair fights' median is 8 rounds, the
banshees' 22. In the fight2x3 sheets a fist does 1 a blow for six rounds and the company falls (08-end: one banshee
"hurt", two "unhurt"). The other way, the gold-follower's "hard fight" was "over in two rounds, unhurt" (cold report,
P66–71). Outcomes split in two: 85 of 128 pairs are won or lost nine times in ten. Few fights sit in the middle,
where a choice would count.

**1.3 Hidden or unstable information.**
- *The order changes every round.* `Battle.round()` still rolls initiative each round (src/battle.ts:345–363). The
  initiative-once slice was held apart (combat-init-1129, OR-4291). In the field layout, which every sheet shows, the
  order is not drawn at all (`!asField && … order`, fight-stage.tsx). So the player cannot plan "kill banshee 2
  before it acts". That plan is what a turn-based fight is for.
- *Identical foes cannot be told apart.* The cards read "The banshee" three times, and the telling says "The banshee
  and the banshee fan out round Dunstan" (07-blow2). A foe gets a number only while a target is being aimed (the
  4 December ruling).
- *Odds show up only while aiming.* "Hits 3 in 5" appears on a card after Fist is pressed, never on the row. A foe's
  intent says the target and the act ("→ Dunstan · claws") but not how much it could hurt. "Could bring Dunstan
  down" is in the telling, away from the card.
- *The forecast disappears on a phone* (fight.css:22, `.standing { display: none }` under 600px). On a desk it is an
  italic line in the head.
- *The forecast contradicts the fight.* "Hard" was won unhurt in two rounds, and the 29 November table has hard
  fights won unhurt half the time. DangerSense plays 6 trials. The word it gives is honest about those trials but too
  coarse to plan by.

**1.4 The page's head is incoherent (OR-8024).** One flex row (fight.css:11) holds five unrelated things: the round
("ROUND ONE", a sword), the place, the company's numbers ("DUNSTAN 5/6", underlined because he is acting, which
reads as a link), the reckoning in italics, and "The fight so far". That last is a toggle that swaps the telling for
the whole log. It sits at the far right of the head, while the telling it governs sits at the far left under the foes
(01, 06, 07 at 1280). At 390 the head wraps to three lines and the toggle floats alone (06 at 390). The telling also
says "ROUND 1" while the head says "ROUND ONE".

**1.5 The page does not read as one picture.** At 1280 the left column holds the foes with the telling under them,
and the right column holds "NAIVARA'S TURN" over about 120 px of empty space, then the rows. Cause (the telling) and
answer (the rows) sit in opposite corners. The company appears only as names in the head, with no portraits or bars,
although "portraits are never dropped" (2 December). The rows are Fist / Flee / Abilities / Other / Let X fight this
turn: two of the four are folders, and none gives its stake ("Fist" with no odds or harm on it).

**1.6 No energy.** Nothing marks a beat. Every outcome is one more line of the same serif at the same size: a miss,
"Dunstan's armour is torn open" (noise the study had already filed, OR-3301), a fall. The owner, 7 December, asks
for energy (strings, bass) and for situations that unmistakably *happened* (a fire, a summons, the pack on one
person).

**1.7 Autoplay exists but cannot be seen.** "Let X fight this turn" plays one turn by the company's tactics.
"Press on to the end" plays on until `PressOn` halts it (one rule for every client), but it is offered only once a
fight is decided (`ChoiceList.decided`), and a foregone fight jumps to `FightStage.Told`. The machinery for option
(c) is built and honest. What is missing is *showing* the play, and offering it early enough to matter.

## 2. Options for the core loop

Every option keeps one projection. The engine holds the fight's state, its question and its rows, and adds a render
hint for pacing. Clients draw the hint and decide nothing.

### (a) JRPG-pure turns: everything shown

**What the player sees.** A fixed turn-order ribbon for the round, with the next actor lit. Every foe is told apart
(I, II, III, or a word: "the tall banshee") on its card, in the telling and in its intent. Each foe card states its
intent whole: "→ Dunstan · claws, 1–6 · could fell him". Each strike row gives its stake before it is pressed:
"Fist → banshee II · hits 3 in 5 · 1–3". The forecast sits at the head of the telling, at both sizes.

**What the player decides.** Whom to kill before it acts, and whom to shield. Whether to answer a windup (guard,
step back, strike first; the windup mechanism exists, `Fighter.windup`). Whether to spend now or hold. Four rows,
each with a visible stake.

**What the engine changes.**
- Initiative is rolled once per fight: re-land combat-init-1129 and re-pin its 24 seeded specs.
- `CombatScreen` gains `order` in the field layout.
- Each intent carries its damage range and a "could fell" flag, which `PressOn.worst` already computes.
- Each row carries odds and damage. `Choice.note` already carries the odds; lift them from the target step to the row.
- Told-apart names go everywhere (`CombatModel.told`), not only while aiming.
- Choices count only if fights sit in the middle: tune bands toward 30–70% win odds and 3–5 rounds, by the world
  gate's fairness, never by widening a band.

**Forecasts.** DangerSense stays the head of the telling. With the order fixed and the intents whole, the next round
is nearly deterministic except for the dice. That is the JRPG pleasure: a small puzzle each round.

**Costs and risks.** It is the cheapest option, and most of it is presentation over data the engine already has.
Initiative-once moves every seeded fight's dice (a known, scoped re-pin). It does not fix 1.1 on its own: if acts
stay "1 damage either way", a fully shown fight is a fully shown grind. It needs the choice slice too (the windup
answered, focus fire paying, flight honest), which direction-2026-11-29 §"Next slices" already names.

### (b) Action meters with in-battle AP

The owner's idea: everyone's meter counts down, AP builds up in battle, and spells need 2 AP for concentration.

**Recommendation within (b): a conditional turn-based timeline (FFX's CTB), not real-time ATB.** Real-time meters
would put a clock in the client, so the page would own pacing, against "the engine owns the question". It would also
break headless play and the Spectrum. A CTB timeline keeps the meter as a visible ribbon of the next 8–10 turns,
computed by the engine. Time stops on the player's turn. A heavy act pushes the actor further down the ribbon.

**An honest mapping onto SRD 5.1's round** (an action, a bonus action, movement, a reaction, in 6 seconds):
- A creature gains 2 AP when its turn comes up and can bank up to 4. Banking is the "built up in-battle AP".
- The Attack action costs 2 AP, Extra Attack included. A bonus-action ability (Second Wind, Cunning Action, an
  off-hand blow) costs 1. Dodge or Defend costs 1 and banks the rest as a reaction (a parry, an opportunity strike).
- A spell with a casting time of one action costs 2 AP, and concentrating to hold it costs 1 AP a turn. That is the
  owner's concentration point: the caster must choose between keeping the spell and doing more. A spell cast from
  4 AP banked is the big turn the meter builds toward.
- Speed (DEX, haste, slow) sets how often a creature's turn comes up on the ribbon, not how much it does.
- Mana and cooldowns (Orsino's `cost`, `cooldown`) stay as they are; AP is the per-turn tempo, mana the per-day
  budget.

**What the player sees.** The ribbon shows who acts in what order for the next few turns, and how a choice reorders
it ("Cleave: you act again after banshee III, not before"). Each row shows its AP price as pips. Each portrait shows
its bank.

**What the engine changes.** `Battle.round()` becomes a scheduler, and `Battle.actions` becomes AP. Every ability
gets an AP price, derived from its SRD casting time or action type. Tactics learns to bank. DangerSense's trials and
`PressOn` work unchanged, because they play whatever the battle plays.

**Costs and risks.** This is the largest change. It moves every seeded fight and every band's balance, and
DangerSense and the world gate must be re-read. It departs from SRD 5.1's simultaneous round, a direction-level call
under "SRD-accurate changes land". Its gain is real: tempo becomes a resource, so a thief and a monk get choices
(bank for a burst, spend for tempo). Those are exactly the callings 1.1 found choiceless.

**A cheap slice of (b) that fits (a):** spellcasting as a declared windup. The caster declares the spell on its turn
and it lands at the start of the caster's next turn, broken if the caster is hit hard before then. The mechanism
already exists for foes (`windup`, `Telegraph`). Foes would see and answer it as the player answers theirs. This is
"spells need concentration" without a new economy.

### (c) Autobattle: a Play button

**What the player sees.** A row is offered from round one in every fight not at the brink: "Play the fight", with
the company's tactics named under it ("Dunstan holds the front; Naivara strikes the weakest").

Pressed, the fight plays one beat at a time, each beat one exchange:
- the actor's card lifts;
- the line is told;
- the bar moves;
- a heavy blow or a fall gets its own beat, with a stab of sound.

A beat takes about 0.9 s, and 1.6 s for a heavy blow, a fall or a situation. Any key or tap stops play at the next
of the company's turns. The rows are then live again, with "Play on" first.

**What the player decides.** Mostly when to stop the play. That is an honest decision, if the play halts where
`PressOn` halts and the page has shown why: "Banshees II and III both mean to strike Dunstan; together they could
fell him." Before the fight the player also decides the company's *tactics*, which is where the owner's war machine
and the 7 December BUILD roles live. The tactics are a few rules per character: whom to strike, when to heal, what to
spend (FFXII's gambits). They are set at the yard or from the company page, and the fight reads them.

**What the engine changes.**
- `fight:through` becomes `fight:play`, offered always except at the brink and its own halts.
- The engine emits each exchange as its own frame, with a render hint `beat: { ms, kind: 'blow'|'heavy'|'fall'|'situation' }`.
- The client waits the hint's ms and sends `fight:beat`. It keeps no step machine: the hint is the engine's, and
  headless runners send it at once. The terminal prints the beats, and the Spectrum plays them with its bass.
- Tactics become data per character (`Tactics.choose` today is the hand's best, the same for all) and the war
  machine's sheet.

**Forecasts.** This is where (c) is strongest. DangerSense already plays the fight six times by the game's tactics.
With configured tactics, the forecast is a preview of the Play button: "Played your way: won 5 of 6; Dunstan falls in
2." Change the tactics and the forecast moves: the war machine made visible, a direct answer to the owner's
1 December note.

**Costs and risks.** It is moderate, with most of the parts built (`PressOn`, `fight:auto`, `fight:through`,
`FightStage.Told`). The risk is cheapening, as the owner said on 25 November. It is held off three ways:
- the brink is never played (death is a question, slice 2);
- `PressOn` halts before any killing blow is possible;
- the forecast says plainly what play would cost.

A fight that the Play button wins every time is a band to make harder, not a success. Beats also cost wall time:
measure seconds per fight.

### Combinations

(a) is the floor under both others: neither autobattle nor a timeline is legible unless order, intents and stakes
are shown. **(a) + (c)** is one design: everything shown, with a Play button that shows it beat by beat and hands
back at real decisions. Gambits make the war machine the player's toy. **(b)** is an independent bet on tempo. It
sits on top of (a), and (c) plays it unchanged.

## 3. The page

Principles: one head line; the telling's heading over the telling; cause beside answer (telling over the rows); the
company with faces; one fixed frame (PageFrame header / narrative / menu, nothing floating).

### 1280×800

```
⚔ Round two · The hall of the bones                                              [≡ GAME]
   Next: ▸Dunstan  banshee II  Naivara  banshee I  banshee III           ← order ribbon (engine's order)
┌ AGAINST YOU ─────────────────────────┐ ┌ THE FIGHT ───────────────── whole fight ▸ ┐
│ [plate] Banshee I    ▮▮▮▯  hurt       │ │ Naivara reckons them more than the company │ ← forecast, here, once
│          → Naivara · claws 1–6        │ │ ROUND 2                                     │
│ [plate] Banshee II   ▮▮▮▮  standing   │ │ Naivara's fist catches banshee I, for 1.   │
│          → Dunstan · claws 1–6 ‼      │ │ Banshee III's rapid strike misses Dunstan. │
│ [plate] Banshee III  ▮▮▮▮  standing   │ │ ‼ Banshees II and III close on Dunstan:    │ ← coming, with stake
│          → Dunstan · claws 1–6 ‼      │ │   together they could fell him.            │
├ THE COMPANY ─────────────────────────┤ ├ DUNSTAN'S TURN ─────────────────────────────┤
│ [face] Dunstan  5/6  ▮▮▮▮▯  ◀ acts    │ │ ▌Fist → banshee II · hits 3 in 5 · 1–3      │
│ [face] Naivara 10/10 ▮▮▮▮▮           │ │ ▌Guard Dunstan · halves II's blow           │
└──────────────────────────────────────┘ │ ▌Flee · 1 in 2                               │
                                         │ ▌Abilities ▸                                 │
                                         │  ▶ Play the fight · Dunstan holds, Naivara…  │
                                         └──────────────────────────────────────────────┘
```

### 390×844

```
⚔ Round two · The hall of the bones     [≡]
Next: ▸Dunstan · II · Naivara · I · III
Banshee I   ▮▮▮▯ → Naivara
Banshee II  ▮▮▮▮ → Dunstan ‼
Banshee III ▮▮▮▮ → Dunstan ‼
Dunstan 5/6 ▮▮▮▮▯ ◀   Naivara 10/10 ▮▮▮▮▮
── The fight ─────────── whole fight ▸
Naivara's fist catches banshee I, for 1.
‼ II and III close on Dunstan: could fell him.
── Dunstan's turn ──
▌Fist → banshee II · 3 in 5 · 1–3
▌Guard Dunstan · halves II's blow
▌Flee · 1 in 2
▌Abilities ▸
 ▶ Play the fight
```
At 390 the foes collapse to one line each (the plate kept as a small thumb). The telling shows its newest two lines
(`FightStage.Fresh`), and the whole log is one tap away under its own heading. The forecast is never hidden; it is
the telling's first line before round one.

"‼" stands for a quiet neutral mark (a weight, not a hue). The Atlas colours stay on the rows' left indicators
alone.

### What fixes OR-8024 now, whatever the larger design

Each fix is page-only or a small engine field. None of them waits on (a), (b) or (c).
1. **The head is one line: the round and the place.** It uses the engine's `head` title, with the telling's "Round
   2" made the same word form (both from `RoundsTold.head`).
2. **The company leaves the head** for a block of its own under the foes, with portraits and bars, the one acting
   marked by a side tick, not an underline.
3. **The reckoning leaves the head** to become the telling's first line. It is never hidden at 390 (delete
   fight.css:22's `display: none`).
4. **"The fight so far" moves to the telling's own heading**, as its right-hand control ("whole fight ▸" / "back to
   now"), so the toggle sits on what it toggles.
5. **The telling moves over the rows** in the menu column's top half at 1280. That removes the 120 px gap under
   "X's TURN", and cause and answer read top to bottom.
6. **The order ribbon is drawn in the field layout too** (remove the `!asField` guard). It is unstable until
   initiative-once lands, and it should say "this round" until then.

These six fixes go with a contact sheet at 1280 and 390 and the existing rows-never-overlap-cards guard.

## 4. Recommendation and the proving path

**Recommendation: (a) + (c), in that order, with the spell-windup slice of (b). Hold the full CTB/AP economy as a
branch experiment.** (a) is the floor and answers "JRPG purity". (c) is mostly built and answers "a play button"
and the war machine. The full AP economy is a direction-level departure from the SRD that should prove itself on the
yard before it moves a seeded world.

**Steps, each landing alone:**
1. **OR-8024's six fixes** (§3). Page only, plus `order` in the field layout. Contact sheets of fight1x1 and fight2x3.
2. **The truth pass, (a).**
   - Initiative once per fight (re-land combat-init-1129 with its re-pins).
   - Foes told apart everywhere.
   - Intents with harm ranges and a "could fell" flag.
   - Odds and harm on every strike row.
   - The windup answerable (Guard halves a declared blow, said on the row).
   - Prove it on a Kyr fragment: two identical foes, a fixed order, one windup.
3. **Play, (c).**
   - `fight:play` offered from round one.
   - Beats as engine frames with a `beat` hint.
   - Halts by `PressOn`, the halting reason shown as the beat that stops it.
   - Gambits as data, three per calling to begin with.
   - DangerSense reads the company's gambits.
4. **Spells as windups**, the cheap (b) slice, on one spell (Magic Missile or Sacred Flame) first.
5. **The CTB experiment** on a branch: the yard's ladder only, its measures against step 3's.

**Where it is proved.** The rehearsed fights of scripts/quality/fight-timings.ts: `duel` (a first-level warrior
against a rat) and `fight` (three third-level characters against three gnolls). The yard's ladder for a build up the
CR rungs. The hall of the bones' banshees (the fight2x3 sheets) as the page's case. `scripts/fight-study.ts` for the
choice measures.

**What to measure** (before and after each step):
| measure | now | aim |
|---|---|---|
| choice mattered: tactics beat the plain blow beyond the spread (fight-study) | 30 of 128 pairs | ≥ 60 |
| fights in the middle band (won 3–7 in 10) | 41 of 128 | ≥ 64 |
| rounds per fair fight, median | 8 | 3–5 |
| real decisions per fight: asks where the top two rows' simulated win odds differ by ≥ 10 points | unmeasured | ≥ 2 |
| presses and wall seconds per fight, by hand and by Play | unmeasured (8 presses, ossuary, by T) | Play: ≤ 2 presses, ≤ 20 s for a fair fight |
| a decision's cost with odds and harm on rows | quality's decision median, held | under 15 ms (row simulation, if any, off the frame: the `quick` path, OR-1351) |
| clarity, by a cold agent | none | each round the agent says who acts next, what each foe will do, and the likely outcome; scored against the engine. Aim ≥ 80% correct on next actor and intents |
| forecast honesty | "hard" won unhurt half the time | the word's band matches the played outcome ≥ 80% |

## 5. The owner's direction-level choices

1. **The pacing model.** Keep SRD 5.1's round with a fixed order (a), or move to a CTB timeline with banked AP (b),
   which departs from the SRD's round.
2. **Spells and concentration.** Should casting be a declared windup that lands next turn and can be broken (cheap,
   fits the SRD loosely), or cost 2 AP under (b)?
3. **Foe numbers.** Should foes' hit points be shown as numbers (JRPG purity), or kept as hurt in words and a bar of
   four bands (the 7 November ruling)? This design keeps words and bands and adds harm ranges to intents.
4. **Identical foes.** Should they always be told apart (I, II, III) on cards and in the telling? That overrides the
   4 December ruling that numbers them only while aiming.
5. **The reach of Play.** Offer it in every fight not at the brink, or only in slight fights (the 25 November
   ruling)? This design offers it always, held by `PressOn` and the brink.
6. **Tactics as the player's toy.** Should gambits per character, set at the yard and read by Play and the forecast,
   be how BUILD roles (7 December) enter combat?

## Decided (the lead as creative director, 8 December)

1. **Pacing:** SRD 5.1's round kept, initiative rolled once a fight and the order drawn (option (a), everything
   shown). The AP timeline is an experiment on the yard's ladder later, not the game.
2. **Spells:** a declared windup that lands next turn and can be broken.
3. **Foe numbers:** hurt in words and bands, as ruled on 7 November, with harm ranges on intents.
4. **Identical foes:** always told apart (I, II, III), on cards and in the telling: overrides the 4 December ruling,
   for the clarity the owner asked for.
5. **Play:** offered in every fight not at the brink, held by PressOn and the brink.
6. **Tactics:** gambits per character, set at the yard, read by Play and the forecast, are how build roles enter
   combat; after Play lands.

Order: the head (OR-8024, building); initiative once and the order drawn; foes numbered; Play from round one; the
windup; tactics. Each proved on fight-timings' cases and a cold round's reading of a fight.
