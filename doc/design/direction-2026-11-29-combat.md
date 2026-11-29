# Combat: what makes it chaotic, and what a good fight is here (a study, 29 November)

The owner, 29 November, late morning: "Let's think carefully about combat — just adding images is not really going to
fix it, it feels very chaotic on zx right now and maybe in the main engine. It's one of the central pleasures so we do
need to make sure it's in good shape … It would be good to make sure we're adding significant challenges along with
variation." Earlier: "OSR-hard combat"; "combat needs a deeper shift"; "unwarned fights rarely lethal, environment
forebodes".

This note is the study the combat stream builds from: the fights played in all three clients, what makes them
chaotic named exactly, the fights measured, and what a good fight is in this game's terms. Its slices, and what each
moved, are at its end.

## 1. How it was studied

- **The painted page (mono)**: the hall of the bones' three swift banshees and the undercroft's old buck rat, on
  s0's reference dungeon, at 1280×800 and 390×844 (`bun scripts/contact-sheets.ts --walks turn,undercroft --sizes
  1280x800,390x844`).
- **The Spectrum (spec)**: the barrow stair's first fight (the restless dead, two spirits) as `test/support/zx-hour`
  walks it, two frames a second, at both sizes (`bun scripts/spectrum-sheets.ts --fight`): 72 frames at 1280, 68 at
  390.
- **The terminal**: the same band fought by the terminal's own code, turn by turn (`bun scripts/fight-terminal.ts
  --band restless`).
- **Measured headless** (`bun scripts/fight-study.ts --trials 12`): every band in s0's dungeon under the old woods
  (region__s1_ud: 32 bands, from the forecourt's dead to the wyrm), fought by each of the reference game's core
  callings alone at the first level (warrior, thief, mage, monk), twelve seeded trials, each by three ways of fighting:
  the game's tactics (the hand's best), the plain blow (the weapon at the first foe, every turn) and a careful novice's
  (NoviceFights' careful: runs when hurt below half or warned). 1,536 fights a way.

## 2. What makes it chaotic

Each named with where it was seen; those mended by this study's slices are marked.

1. **The foes' onslaught told twice** (OR-2965). "The swift banshees come at you without a sound." and under it
   "Ulf lights a candle. The swift banshees come at you without a sound." on the painted page's first round; the
   Spectrum's log holds both lines for the whole fight. *Mended (slice 1).*
2. **The order of turns changed every round.** Initiative was rolled again each round, so the order the page lists
   ("Who acts, in turn") was a different one every round, and a foe last in one round and first in the next struck
   twice before the player could answer: on the Spectrum at 390, round 5's log reads "The first spirit's claws miss
   Mildred. … The first spirit's claws miss Mildred." one under the other. In the study a foe acted twice between two
   of the company's turns at **1,219 of 6,027** asks (20%). Neither SRD 3.5 nor 5.1 does this (both roll once, and
   everyone acts in the same order each round); nor does the OSR's side initiative. *Mended on combat-init-1129
   (rolled once), held apart: it moves every seeded fight's dice, and 24 seeded specs of the whole lane with them.*
3. **The rounds run together.** The Spectrum's log and the terminal tell the exchanges one after another with no
   round between them; the terminal said "Turn 5: Wenna" (the fight's count of turns, read as a round), and its blows
   since the last ask spanned two rounds unmarked. The page's "The fight so far" groups by round, its beat does not.
   *Mended (slice 1): one grammar, RoundsTold, each round said where it begins and what came since the company last
   acted told as new, in the Spectrum's log and the terminal; the terminal says "Wenna's turn".*
4. **What just happened is not in view on a phone.** At 390 the painted page's fight shows the company, one foe of
   three and the rows; the opening, the reckoning and the round's blows are below them, out of the first screen
   (02-turn-fight, 03-turn-turn at 390). On the Spectrum at 390 the log's top line is a sentence's tail ("miss
   Mildred."). *Filed (OR-3300), the look's to mend.*
5. **The foe's intent is cut off or stale.** The painted page's foe cards at 1280 clip below the name: the intent line
   ("→ Ulf · claws") and the defences are under the fold of the card. On the Spectrum the intent ("The first spirit
   and the second spirit fan out round Mildred, claws out.") stands unchanged from round 1 to round 5, the first spirit
   at 1 of 14. *Filed (OR-3301).*
6. **Two readings that contradict.** Round 3 of the banshees: the head says "You should beat them, though not
   unhurt." while the turn says "Your blows barely bite them, and they keep most of their strength: you could fall
   back." *Filed (OR-3302).*
7. **Noise that changes nothing.** "The first spirit's armour is whole again." and "Its armour is torn open." every
   round (Armor Shred laid and lapsing); "to no harm" blows. *Filed with OR-3301's remainder of what is said.*
8. **Three hands.** The painted page offers Attack, Flee, Abilities, Other; the Spectrum Strike with the battleaxe…,
   Abilities…, Defend, wait or withdraw…; the terminal "1. Melee Attack — choose target", "2. Cleave", with a table of
   hit points and mana every turn. The same fight's choices are named three ways (the terminal's from the catalog, not
   the engine's menu). *Filed (OR-3303: the terminal's fight from the engine's menu).*
9. **Rows that change under the hand.** Flee comes up beside the blow at the fight's turn (OR-1971, deliberate) and
   goes again; "More… (1 of 2)" appears; a lone foe's target folds into "Strike with the battleaxe → the second
   spirit". Each is the engine saying something, but none says why it moved. Kept; noted.

## 3. What was measured (before)

Every band of the reference dungeon, a lone first-level character of each core calling, twelve trials, the game's
tactics (`scripts/fight-study.ts`), read by what the company's reckoning said of the band before it:

| reckoned | bands × callings | won | rounds (median) | company hit points lost (median, p75) | unhurt |
|---|---|---|---|---|---|
| slight | 2 | 24 of 24 | 2 | 0, 0 | all |
| fair | 9 | 104 of 108 | 8 | 21%, 43% | 34 of 108 |
| hard | 7 | 72 of 84 | 3 | 0%, 67% | 43 of 84 |
| grave | 26 | 152 of 312 | 4 | 100%, 100% | 62 of 312 |
| deadly | 84 | 52 of 1,008 | 2 | 100%, 100% | 11 |

- **Bimodal** (OR-1391): of the 128 bands × callings, 85 are won nine times in ten or lost nine in ten; 41 lie
  between, nearly all of them grave. Hard fights are won unhurt half the time.
- **Choices offered and taken**: the hand holds 8 kinds of act a turn (median; 9 for the warrior); a fight takes 1
  (median; the warrior 3). The warrior's fights are 5 rounds (median), the fair ones 8, the banshees' 22 and the
  restless dead's 15: long fights of small blows.
- **Did a choice matter?** On the same seed, the plain blow's fight ended otherwise than the tactics' (won or not,
  or a fifth of the company's strength apart) in 15% of fights; the tactics' own fight on the next seed did in 24%:
  **no more than the dice.** Band by band, the tactics beat the plain blow beyond the spread of its own trials in 30
  of 128 (the warrior in 15 of 32: the swift banshees 10 of 12 against 6 of 12; the xill 7 against 2), the others in
  few. The thief, mage and monk alone have nearly no choice that moves a fight.
- **Running is a trap.** The careful novice, running at half strength or when warned, won less than the one who
  stood in most bands (the drinker: 0 of 12 against 11 of 12; the alpha render 0 against 7): flight is an even chance
  at first, and a turn spent on a failed flight is a free round for the foe.
- **Read before the next ask**: at 81% of asks, what came since the last was three exchanges or fewer and fifty words
  or fewer (median 2 exchanges, 23 words; p90 50 words).
- **The foe's intent readable before it strikes**: 89% of the foes' acts were declared before the company's turn,
  and 91% of those were what came. Said in words before 77% of the company's turns. Windups exist and are told
  (Telegraph); this is the engine's strength.

## 4. What a good fight is here

In this game's terms, against the classics it leans on:

- **A few clear choices a round, each with a legible stake.** The SRD's action economy (5.1: an action, a bonus
  action, movement, a reaction; 3.5: a standard and a move action, a full-round action) makes a turn a small set of
  real trade-offs. Ours is one act a turn; the hand should lead with at most four, each saying what it risks and what
  it buys (the odds are said: "Hits 1 in 2"; the stake mostly is not).
- **The foe's intent readable before it strikes.** We have it (declared intents, windups, Telegraph); it must stay
  in view and be answerable: a windup answered (stepping back, a guard, striking first) is the clearest choice a
  round can offer.
- **Positions and terrain that matter**: the high ground landed (OR-2630); the front screening the rear waits on
  sizes (OR-2623). Abstract, never a grid.
- **Morale and flight**, as the OSR has them: a band breaks at its first fall or at half (Morale), and fleeing is a
  real option for both sides. Ours breaks bands; our own flight is a trap (above).
- **A cost carried after**: hit points that do not come back between fights below, spells spent, a torch burned
  down. The expeditions (QuantityExpeditions) carry it.
- **OSR's lethality, with fair warning**: the reckoning before the fight, the place's own signs (forebode), and
  unwarned fights rarely lethal. 84 of 128 band × calling pairs are deadly for a lone novice in this dungeon: that is
  the dungeon's depth doing its job only if each is warned and avoidable (fair = 100%, held by the world gate).
- **Settled at a reader's pace**: one round said once, in order, whose turn, what happened, what is threatened next.

## 5. Slices

### Slice 1: clarity (combat-1129)

- **The onslaught told once** (OR-2965): FightBegun drops a line said within another (test/small/fight-onslaught-once).
- **Initiative rolled once a fight** (SRD 3.5 and 5.1), each creature as it first stands in a round
  (Fighting.initiative; test/small/fight-initiative-once): the order is the same every round; no foe acts twice
  between the company's turns unless it is hasted. Held apart on combat-init-1129 with what the dice move: the
  reckoning played on near its line (DangerSense), Fights that cost read over thirty trials and the walk's fight
  over twenty, the drinker and the conger made what their places say they are (OR-3307), and the 24 seeded specs of
  the whole lane it flips, each to be re-pinned with its reason before it lands.
- **One telling of the rounds** (RoundsTold): each round said where it begins, what came since the company last acted
  told as new; the Spectrum's log and the terminal from it, the terminal saying whose turn as the others do
  (test/small/fight-rounds-told, test/features/interface/spectrum-fight.pin).
- **The instruments**: `scripts/fight-study.ts` (the measures above) and `scripts/fight-terminal.ts` (a fight as the
  terminal tells it).

- **A fight that is over stays over** (the owner's play on the Spectrum, 29 November: it "looped back into a fight
  that was over"): the engine kept the frame that ended the fight as the last told and told it again, ended fight and
  all, for a command of the focus (turning to someone, going on at the place). The cause was the engine's
  (EngineAside.again), not the Spectrum's flow; the ended fight is held on the frame that ended it alone
  (test/small/fight-over-stays-over).

Measures with initiative rolled once (combat-init-1129; the same study, the same seeds; initiative changes the dice, so
outcomes move by luck as well as by rule):

| measure | before | after |
|---|---|---|
| a foe acting twice between two of the company's turns | 1,219 of 6,027 asks (20%) | 180 of 6,212 (3%: the hasted and the newly come) |
| asks read before the next (≤ 3 exchanges, ≤ 50 words) | 81% | 83% |
| foes' acts declared before the company's turn, and kept | 89%, 91% | 89%, 93% |
| fights won (all bands × callings) | 404 of 1,536 | 424 of 1,536 |
| choice differed beyond luck (plain against tactics, against seed-to-seed) | 15% against 24% | 16% against 24% |

The onslaught: told twice on every page of a drawn-out fight before, once after (the fragment holds it). The
Spectrum's log and the terminal now say "Round N" where each round begins; the terminal says "Wenna's turn".

What initiative's dice moved: two first-hour pins that had passed by their trials' luck (Conflict › Fights that cost):
the golden walk's conger, one walk, now misses the warrior; and the iscoed drinker, a vampire of level 3 with 17 hit
points and Constitution 6, falls in the first round 23 times in 60 both before and after the change (a floor of seven
in ten read from ten trials: 7 before, 6 after). Filed as OR-3307.

### Slice 2: death is real, and the player meets it (the owner, 29 November, afternoon)

> "I do feel you should be able to roll the save vs system shock 'yourself' to some extent (or at least choose how it
> goes down, especially if you have action points leftover — you should be able to do heroic sacrifice, or blind
> attack, or dramatic fall etc) but more generally this is exactly where realism lives: this is plain in the early
> manuals, 'don't fudge system shock' because if death isn't real, nothing else is."

How it stands: one of the company brought to 0 hit points saves against death at once (Effects: DC 25, the game's
own roll, inside the blow that felled them), stays at 1 if it holds, and is dead if not. The player never sees the
moment as theirs: the fall is a line among the round's.

The design:
- **Never fudged.** The save is the rules' (its DC, the character's own bonus, no hidden mercy, no reroll), its die
  shown with its numbers, kept in the record as it fell. A seeded life dies the same death on replay.
- **The brink is a question, the engine's.** When one of the company falls to 0 and the save is due, the fight stops
  on a page of its own in every client: who fell, by whose blow, and what it is now (the save's odds said, "Ulf must
  roll 25 or more: 1 in 10"). Its rows:
  - *Roll against death*: the player's own roll; the die falls as the rules say.
  - Where the fallen still has an act this round (their turn not yet taken, or an action left: the action points the
    owner names), one last act before the roll, each with a real consequence written to the world, and each the
    roll's own, not a way round it:
    - *A last blow*: a blind attack at the one who felled them, at disadvantage, its harm whole;
    - *A heroic sacrifice*: the fallen spends what is left on another of the company (steps across them, takes the
      next blow meant for them, or presses a draught on them), and the roll is made at a cost (no save: the death
      chosen); the one saved owes them, a bond the company keeps (written as a fact, read by talk and the ending);
    - *A dramatic fall*: they drag the foe down with them (prone, its next turn lost) or bring down what stands over
      them (a torch to the oil, the ledge), the place changed for good where the place allows.
  - Alone and with no act left, the roll is the only row: death is not a menu.
- **Clear in every client.** The page draws the moment from the engine's question, the Spectrum and the terminal the
  same rows; whoever dies is said dead in one sentence, then the fight goes on or ends.
- **What follows carries it.** The end of a life (OR-2416: the ending as an engine page, EngineEnding) opens on how
  they went: the last act chosen, the roll and its numbers, who they saved, what they brought down; the memorial
  (Memorial) and the obituary keep the same words; a companion who saw it remembers it.
- **Proved by**: a fragment where a warrior falls with their turn still to come and is offered the three acts and the
  roll, each act's consequence a fact of the world; the same seed and the same choice dying the same death; the six
  first hours and the reference loop green.

### Next slices

- **Choice**: the windup answered (a guard or a step back halves or spoils a wound-up blow, said on the row as its
  stake); the hand's four led by the acts whose outcome differs; flight made an honest option (sure in the moment,
  as now; afterwards a disengage that costs the turn but not a free blow).
- **Challenge**: tune by the world gate's fairness and density (never a band widened); foes' tactics: focus on the
  weak, flight when broken, calling for help.
