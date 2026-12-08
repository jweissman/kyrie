# Openings caused, and several of them (OR-8022, OR-8023)

A design helper's document, 8 December, for the lead to file. No product code, spec or register was changed.

The owner's ask, in short: the oubliette's plot is unclear ("we're in a dungeon, but we can walk out?"); a dangerous
situation needs one or more reasons the world keeps; a reason for coming may be rolled, but it has to exist; and one
start played twice is already dull, so several starts are wanted, each a different puzzle on the same beats (light,
companions, a puzzle, a fight, the release).

**Overlap with open rows.** OR-8023 is the general case of OR-7913 (a second constrained opening drawn beside the
oubliette); file 7913 as its duplicate or its first step. OR-8022 takes in OR-7772 (the ford road open while Morrow
holds the yard), the toll-silver half of OR-7759 and the second ways of OR-7916. Neither row is in
doc/features/IV-experience/openings.feature on origin/main yet.

**Evidence note.** Tonight's two cold rounds (/var/tmp/kyrie-cold/2026-12-07-*) both played **the adit**, not the
oubliette. World iscoed is an atlas world, and its country fixes the adit (data/imbar/atlas.json:12, read first by
StockOpenings.chosen, src/world/stock-openings.ts:57-60). The oubliette is drawn only for fresh reference seeds
(`drawable = ['oubliette']`, :65). The evidence on the oubliette is therefore the owner's play and the kept teleplays
(doc/design/teleplays/radio/oubliette-*). The cold rounds do teach a contrast: both players praised the adit's start
("in the middle of things", "every press moved something"), and the adit says why you are there in its first line
(data/openings/adit/opening.kyr:30: "you heard a boy calling from the old adit … You went in after the sound").

---

## 1. Diagnosis: the oubliette as built

All lines are data/openings/oubliette/opening.kyr unless named.

### The premise the player meets

What the play says, in order:

1. Dark, three matches, a draught (:30).
2. Morrow through the grate: "Noon, and your father dances from his own wheel. Unless the toll-silver turns up" (:82).
3. A woman with a nail who takes you for a spy (:101).

What it never says in play:

- **Why you are here.** The module's Description (:2) says "Morrow's riders took the mill last night and threw you
  down there". The Description is metadata. In play, the one hint is a swear's result line: "You show her the bruise.
  'Riders at the ford.'" (:132), and only a life that swears and succeeds reads it.
- **Who Morrow is, and why he wants the silver.** A captain with riders. Whose riders, from where, with what claim:
  none of it is said or held.
- **Why a mill has an oubliette.** An oubliette belongs to a castle. Nothing says why a pit with a grate lies under a
  mill. The straw rope's "the last prisoner made it" (:91) implies a gaol with a history the world does not have.

### Where cause is missing or contradicted

| Claim | Where | What the world holds |
|---|---|---|
| A prison | the pit, :93 | Real: a sheer pit, a way up only with the rope or Wenna. Past the pit, nothing holds the company. |
| Held in the mill | the cellar | Nothing. The stair to the yard is unconditional (:182). The gear lies unguarded beside the prisoner's exit (:165). |
| Morrow holds the yard | :184 | Morrow stands there, but the ford road out of the yard is written as a plain road (StockOpenings.lines, src/world/stock-openings.ts:151; manifest `exit`). It is offered while he holds the yard (OR-7772). **This is "we can walk out".** |
| The noon deadline | :77, :82, :198, :199, :233, :244 | No clock is read. "It's past noon, Morrow" (:199) is said at whatever hour the company arrives. Noon never comes, and nothing happens if it does. |
| Six riders asleep in the barn | :114, :175 | One rider (:191, Numbers 1). Why riders sleep at mid-morning is not said. |
| The toll-silver | :81, :108 | Never found and never used (OR-7759). It appears only in the reward (:214), from "under the wheel-house floor", after the fight. |
| Aled bound | :160 (cellar, roped to the wheel-shaft) | The teleplay has him in the granary (doc/design/teleplays/oubliette.md:34). The kept transcript has "Up to the mill granary" and "the grain-post". The script and the module disagree. |
| You were taken | — | Your gear is in a heap. Nothing says what you did, why Morrow bothered with you, or what he means to do with you. |
| Who you are | — | The opening has no `after` template (data/openings/oubliette/opening.json), and the life's origin is never read. A courier, a drover's hand and a herb-carrier all wake in the same pit for no reason of their own. |

### What it amounts to

The pit is a puzzle. The mill around it is scenery: no guard, no lock, no clock. After the climb, the player is told
they are in danger and then left free to walk off. So the plot reads as a list of chores (the rope, the rats, the
bell, the captain), not as a predicament. The owner's "what even is the plot here?" is accurate: the world holds
the pit's physics. It does not hold the reasons.

---

## 2. A causal premise for the oubliette (OR-8022)

### The premise, as facts

Five facts. Each is written to the world, and each is read by later play.

1. **The ford toll.** The mill at the ford has kept the ford toll by an old charter. A penny a beast, a penny a
   cart. Aled Hale has not paid the lord's share in forty years, since the old lord died without an heir. The silver
   is under the wheel-pit floor. *Fact `charter`*, told by Wenna or Aled.
2. **The toll-pit.** Under the mill is the toll-pit, where the ford-keepers put toll-dodgers in the old lord's day.
   It explains the pit, the grate and the straw rope ("a toll-dodger from last Michaelmas plaited it"). *Fact told,
   with the pit's existing physics.*
3. **Morrow and why he came.** Morrow is a sell-sword captain. His band rode all night from the upper ford on a
   rumour of forty years' silver. That is why five of six riders sleep in the barn at mid-morning. He took the mill
   at midnight and will not search a mill for a hoard he can be given. So he hangs the miller at noon, unless the
   daughter talks. *Facts: `holds(captain, mill)`, the band of six in the barn (Numbers 6 asleep, so the prose count
   is the world's count), `hangsAt(miller)` = noon.*
4. **Why you are in the pit.** Drawn from your origin (below). In every case you crossed Morrow last night, and he
   threw you down with the girl because you saw his face and he has not decided what you are worth. *Fact: the
   reason, `cameFor(party, <reason>)`, with its own consequences.*
5. **Noon is real.** The world's clock decides (`hour(clock)`, which Kyr already reads in nearly 3,000 places). The
   life begins at the third hour before noon. The gold path costs under an hour, so noon never bites a life that
   follows the drama. It bites a life that rests, wanders or leaves:
   - At noon, Morrow has Aled taken to the wheel. The yard's culmination changes: Aled on the rope, a hostage counted
     in rounds (a knot that is a clock, not a death off-stage).
   - If the company is gone from the mill at noon, Aled hangs. `dead(miller)` is written to the world. The mill
     stays Morrow's: a hold above the first town, a red place to come back to. Wenna, if she came out with you,
     leaves you over it (`grudge(wenna, party)`), and her greeting in town reads it.

### Why it is dangerous, as kept reasons

- Morrow is a second-level warrior with a band of six. The danger is a count the forecast reads (OR-7763 already
  does this).
- The bell wakes the barn. Its rope runs to the cellar because the bell was the ford-keeper's, rung when a
  toll-dodger ran. *A cause for the bell-rope, which today has none.*
- The race rats are there because a mill's grain feeds them. The vermin family follows the place's cause, not a
  fixed list.
- The deadline above.

### Why a way out exists, and its cost

There are three ways out, and each writes its consequence:

| Way | Requires | Cost, kept by the world |
|---|---|---|
| **Through Morrow** (the drama) | the yard won | none: the mill freed, the chest shared, the ford road open |
| **The silver** (a negotiation, the toll-silver used: OR-7759) | Wenna's or Aled's word on where it lies (`charter` known), the wheel-pit floor dug in the cellar | Morrow takes the silver and rides. Aled lives, poor. No fight with the captain; Kell, the rider whose nose you broke, may still want his. The chest reward is gone. |
| **Slip over the ford** (the walk-out the owner found) | out of the pit, gear taken back, a stealth check past the gate while the band sleeps; the ford road gated `opening when not holds(captain, mill) or slipped(party)` | Aled hangs at noon, the mill stays Morrow's, and Wenna's grudge if she was won. The world keeps all three. |

The owner's question becomes the answer: yes, you can walk out of the mill. It is a prison only for those who care
what happens at noon, and the world says what your leaving cost.

### The reason for coming: a table, then facts

An origin section in a new `why.kyrt`, mirroring the adit's `after.kyrt` (data/openings/adit/after.kyrt, one section
per origin, filled by StockOpenings.after). Each section writes:

- one fact;
- one or two lines spoken in the dark that carry it;
- what the gear heap holds;
- a third way to win Wenna.

Origins without a section take the default.

| Origin | Why you were at the ford | Fact | What later play reads |
|---|---|---|---|
| default, wanderer, drove | You paid your penny at dusk and slept in the mill loft. At midnight you broke Kell's nose when the riders came in. | `struck(party, kell)`, a toll-token in your boot | Wenna: "Kell's nose? That was you?" Showing the token wins her (a deed). Kell names you in the yard and fights you first. |
| kin | Aled is your mother's brother. You came home last night, the first time in three years. | `kin(miller, party)` | Wenna was twelve when you left and does not know you in the dark. A question only family could answer wins her (insight). Aled calls you by name through the floor. |
| courier | You crossed at dusk with a sealed letter. Morrow took it with your coin. | the letter in Morrow's coat, not in the heap | Winning the yard, or a thief's pick of his coat, gives it back. Slip away without it and the origin's errand begins with the letter lost. |
| herbs | You carried feverwort through the ford. Wenna's small brother is the sick child. | `feverwort` in the heap, `sick(brother)` | Giving the feverwort to the boy (in the house off the yard) wins Wenna for good, and the origin's errand is met here. |
| pans | You came up for the fuel boat's news. The boatman drinks at the mill. | `heard(party, boat_late)` | Aled, freed, tells where the fuel boat lies (the thread the gold-follower found missing). |

The point of the table is that the reason a life came is not flavour. It changes:

- one way of winning the companion;
- one line in the yard;
- what the release leads to next.

### The first lines, rewritten (start at a 7, plot in speech, in medias res)

The threat moves into the dark, before the first match, as voices through the grate, so that the premise comes
before any press. The first match is still the first act (OR-7911 keeps its order). Default origin:

> *Dark. Water under boards. Boots overhead.*
> MORROW. Forty years of ford-pennies, Hale! Forty years you kept them from the lord, and now you'll keep them from me?
> ALED (far off, hoarse). There's no lord, and there's no silver. Hang me and dig.
> MORROW. Oh, I'll hang you. Noon, miller, from your own wheel. Unless your girl remembers where you hid it.
> KELL. And the one from the loft? He broke my nose, Captain.
> MORROW. Let him rot down there with her. I'll want him at noon too.
> *The boots go. Close by in the black, breathing. Three dry matches in your boot.*

After the light:

> WENNA (a rusty nail at your eye). They put a spy down here to listen for where it's hid. One word about my father
> and this goes in.
> PROTAGONIST. Ask Kell who broke his nose.
> WENNA. ...That was you? *(she lowers the nail an inch)* Then you're a fool, not a spy. The bar at the top is
> rotten. Get me up there.

Kin variant, the second line of the dark:

> ALED. Leave the lad out of it, Morrow! He's my sister's boy, three years gone and home one night!

In the yard, read from the facts:

> MORROW (the noose in his hand, at the wheel). The pit-rats! Out of my hole, and an hour before noon. Kell, your
> nose is here.
> WENNA (bell cut). Shout for your six, Morrow. They're asleep, and the bell's on the cellar floor.

### What Kyr needs

Most of it exists:

- relations and facts;
- `hour(clock)`;
- `Passage … opening when`;
- arrivals gated by states (ArrivingBeside);
- `said by` (OR-7920).

New or changed:

1. **A `why` template on an opening manifest,** by origin, filled into the module like `{held}` (StockOpenings.write,
   src/world/stock-openings.ts:102-104), with a default section. A small build mirroring `after`.
2. **An exit with a condition:** manifest `exit.when`, or the module declares its own way out (the manifest already
   allows no `exit`: "none where the module makes its own ways out", :26). Content only, if the module declares it.
3. **A start hour for the opening** (the clock set at three hours before noon), so that `hangsAt` is honest. The
   manifest can name the hour, or the module can `Initially` set it. Check what a new life's clock starts at.
4. **A band asleep:** six in the barn who do not fight until woken. The bell wakes all, so the forecast reads the
   whole band (ArrivingBeside counts them). If "asleep" is not modelled, keep Numbers honest with the prose instead
   ("Kell and two more").
5. Nothing in the language for "cause" as such. A cause is the fact that a later condition reads. The lint can check
   that each `Entity …: fact` an opening teaches is read by at least one condition (a told fact no act reads is the
   signature of prose standing in for the world).

---

## 3. Several openings on the same beats (OR-8023)

### The shared beats, and the shared kits

Every opening plays these five beats:

1. **Light**, contested.
2. **A companion**, contested.
3. **A puzzle**, its own kind.
4. **A fight**, vermin and then the adversary or the place.
5. **The release**, onto the first town or the big dungeon.

They differ in the puzzle and in the cause. They are built from situations with roles (the pattern of
data/situations/hole and caught-below: a situation.kyr bound by `Stage … of … at …`, Deem tables for names by
terrain), not copied modules. The kits that repeat:

| Kit | Obligation it carries | Parameters (Deem tables) |
|---|---|---|
| **The dark** | light as a contested press; a fallback voice if every try fails | the source (matches, a lamp and oil, a wet flint, lightning); the adversity (draught, water, wind) |
| **The wary one** | a companion who resists, for a reason the world holds; a deed and a word to win them, and a third from the reason for coming | the resistance (suspicion, a vow, a duty, grief) |
| **Driven vermin** | vermin present for a cause; a family by terrain and by cause (OR on Summon Vermin) | grain → rats; flood → rats and eels; bones → beetles; cargo → ship rats |
| **The hold** | an adversary holding a place, arrivals gated by knot states, a deadline, a costly slip-away | the adversary, the hostage, the hour |
| **Why you came** | the origin's section: a fact, its lines, its item | by origin |
| **The release** | the way out opens only on resolution; the after-template per origin | the road and where it leads |

Rule (AGENTS: extract repeated obligations, not repeated shapes): build the second opening in its own module, then
extract a kit only where it repeats an obligation of the first.

### The openings

**A. The mill at the ford** (the oubliette, made caused as in §2).
- **Puzzle:** knots against a deadline. A hostage, an alarm, a hoard.
- **Light:** three matches against the draught.
- **Companion:** Wenna, who suspects a spy.
- **Fight:** race rats, then Morrow.
- **Release:** the ford road down into the first town.
- **Reference game:** the mill stands above the first town. A walk-out leaves Morrow's hold there as a red place.

**B. Under the shrine** (the undercroft, stub in data/openings/undercroft; situation data/situations/undercroft).
- **Cause:** last night's storm brought the shrine's roof down across the undercroft's trapdoor. The storm is a
  weather fact the world keeps, and it is still raining. You were below because the priest sent you and the novice
  for lamp-oil (default), or by your origin:
  - order: you brought the brothers' letter and were shown the old writing below;
  - herbs: the feverwort is stored in the cold of the undercroft.
- **Danger, with reasons:**
  - the roof is still settling, a hazard on each act in the near half;
  - storm-water is running into the bone-runs and has driven up what lives there;
  - the barrow's air comes through the far wall where the water has opened it.
- **Light:** the lamp's wick is wet. The oil jar is found by smell in the dark. The novice's whisper is the fallback.
- **Companion:** Brother {handhe}. His vow forbids opening the way of the dead. You win him by a word (persuasion) or
  by a deed: reading the rubric cut over the bier-door, which allows it "in fire or flood".
- **Puzzle: a mechanism.** The bier-door of the dead is a stone door on a counterweight. Its three pins hang in three
  niches, labelled by the order the dead were carried. Lore, the novice's knowledge or trial and error sets them; a
  wrong order drops grit and spends roof time.
- **Fight:** bone-beetles out of the flooded runs.
- **Release:** two ways out.
  - Dig up to the shrine. The priest digs from above too, so it is slow but always open; waiting is the safe way out.
  - Through the bier-door into the barrow's long passage. That is the big dungeon's first level, found from the
    first act and unmistakable from the town (the owner's ruling of 27 November).
- **Reference game:** the best fit. It uses the first town's shrine and opens the big dungeon. The violet thing (the
  shrine's broken orrery, its gear in the barrow) gives the first expedition its reason.

**C. The fuel boat** (new). The pans origin's late boat, and the thread the gold-follower could not find.
- **Cause:** the fuel boat from {fuelvillage} struck the bar in fog two nights ago. It struck because the wreckers on
  the strand showed a false light: a fact found on the strand, the lantern on a pole. You were aboard as a hand or a
  passenger (pans: sent to hurry it).
- **Danger:**
  - the hold is filling at each tide;
  - the wreckers claim the cargo by wreck-right and will not have witnesses.
- **Light:** the boat's lantern is doused. Dry tinder is in the charcoal sacks, the cargo itself.
- **Companion:** the boatman's mate. She will not leave the boatman, who is pinned under shifted cordwood (the
  caught-below kit: a pinned guest, a pry bar, a closing way).
- **Puzzle: a negotiation.** The wreckers want the cargo; the salt-pans need it. The ways:
  - give them half;
  - name the false light to their headman, a crime the reeve hangs for;
  - fight their dogs.
- **Fight:** ship rats in the hold, there because of the cargo; then the wreckers' dogs if the talk fails.
- **Release:** the strand, and the charcoal to the salt-house. The origin's errand is met at the start, and the false
  light is a hook into the town.
- **Reference game:** fits a coastal first town (Iscoed's salt-house). Elsewhere, not drawn.

**D. The sea-gate** (the flood, from the 28 November candidates). The weir origin's failing gate.
- **Cause:** the sea-gate above the hamlet has not shut since the new moon. At the spring tide it gave in the night.
  The gate's chain was cut, not worn: a fact found at the gate, the culprit a hook into the town.
- **Danger:** the water rises by a measure each act. It is a clock the page can show plainly. There is cold, and
  there is no food in the loft.
- **Light:** lightning shows the room in flashes (partial light), until a lamp is kept dry on the beam.
- **Companion:** Nest, who will not leave her house or her eel-traps. You win her by a word or by saving the traps.
- **Puzzle: the environment.** What floats, which roof to reach next, the child next door to haul across.
- **Fight:** rats driven up into the loft by the water.
- **Release:**
  - a door taken off its hinges as a raft to the sea-bank;
  - or the roof until the tide turns, six hours, costing health and hunger.
  The hamlet stays wet, and the gate stays broken until it is mended. Both are world facts.
- **Reference game:** fits a coastal hamlet near the first town. Its cost is a world change the weir origin goes on
  to read.

**E. The morning of the army** (the hole; stub data/openings/hole, situation data/situations/hole, the most built).
- **Puzzle:** pursuit and hiding.
  - the dog that would bark;
  - stragglers searching the orchard;
  - the horse dead across the hurdle.
- **Cause:** the army is a fact (the situation's tables already draw it by terrain).
- **Reference game:** poor. An army in the first country makes the start loud where the first town is meant to be
  thin and mundane (composition by contrast). Hold it for a second country, or for a life begun elsewhere.

(The adit stays as built, Iscoed's opening. It is caused already. Its puzzle, a pinned way, is the thinnest of these.)

### Five puzzles, one per opening

| Opening | Puzzle kind | Clock | Contested companion's resistance |
|---|---|---|---|
| The mill | knots under a deadline | noon | suspicion |
| The shrine | a mechanism | the settling roof | a vow |
| The fuel boat | a negotiation | the tide in the hold | a duty (the pinned boatman) |
| The sea-gate | the environment | the rising water | grief for a house |
| The army | hiding and pursuit | the search | fear |

### How one is drawn per life

- **The pool:** the openings that fit the country (coast for the boat and the sea-gate) and the origin.
- **The weighting:** an origin with an affine opening weights it three to one (weir → sea-gate, pans → boat, order and
  herbs → shrine, kin and courier → mill). The reason for coming then often is the opening, which is the strongest
  cause a start can have.
- **The key:** `opening:${seed}` as today (StockOpenings.drawn, keyed by the seed alone).
- **A second life:** the draw excludes the opening the last life began in. That needs a record of the last life's
  opening that creation can read. Check whether one exists; if not, it is a small engine record, not browser storage.
- **Atlas countries:** Iscoed's fixed adit (data/imbar/atlas.json:12) becomes one opening of the country's pool, not
  a lock. Otherwise cold play on iscoed never meets another start.

---

## 4. Recommendation and order

### Order

1. **The mill caused (OR-8022), first.** It is the drawn opening, and the owner's complaint is about it. Mostly
   authoring in opening.kyr:
   - the five facts;
   - the dark's voices;
   - the silver way and the slip-away with their costs;
   - the band counted honestly;
   - Aled's place agreed with the teleplay.

   Two small builds: the `why` template by origin, and the gated exit (or the module's own way out). Rewrite the
   teleplay first (backwards from the teleplay), then the module, then re-record the radio.
2. **The shrine (B), second.** Its pieces exist (the shrine, the priest, the novice, the barrow's binding, the
   orrery). It opens the big dungeon, and its puzzle is the furthest from the mill's.
3. **The draw:** `drawable = ['oubliette', 'undercroft']`, the exclusion of the last life's opening, and the atlas
   country's opening made a pool member.
4. **The fuel boat, then the sea-gate.** Each closes an origin thread (pans, weir).
5. **Kits:** extract the dark and the wary one when the shrine repeats them; extract the rest as each repeats.

### Build vs author

| Build (engine, small) | Author (content) |
|---|---|
| `why` template by origin (mirror of `after`) | the facts, voices and knots of each opening |
| exit gated by a condition | teleplays first, then the modules |
| opening start hour | the origin sections (default plus four for the mill) |
| draw with origin weighting and last-life exclusion | the vermin families by cause |
| lint: a taught fact that no condition reads is reported | the Deem tables (Morrow's band, the wreckers, the storm) |

### Proof

**Specs** (cheapest rung first, a Kyr fragment where it proves it):
- The mill:
  - leaving by the ford before Morrow is beaten writes Aled hanged at noon and the mill held;
  - at noon with the company in the mill, Aled is at the wheel in the yard;
  - each origin's fact is read later (kin: Aled's line by name; courier: the letter returned only from Morrow);
  - the band's Numbers match every count the prose says.
  These extend test/features/world/the-contested-opening.pin.test.ts. Each new spec lands with its kept time
  (test/timings.json).
- **A second life meets another start:** over N fresh reference seeds, two lives begun in a row never draw the same
  opening; across 100 seeds each drawable opening is drawn at least 15% of the time. A headless draw, milliseconds,
  for test/small.
- **The lint:** every `fact` an opening teaches is read by at least one condition (a ratchet that only falls).

**Cold rounds:**
- Two lives in one round, on a fresh reference seed, not iscoed. The report names two different openings.
- Delayed recall ("what would you tell a friend?"): the answer includes why you were in the pit and who put you
  there.
- The rubric's beginning and continuation, read per opening and kind (the factorial of direction-2026-11-28-openings.md).

### The owner's choices (direction-level)

1. **The walk-out.** May the company leave the mill before Morrow falls, at the cost of Aled's life and the mill held?
   Or is the mill sealed until the yard is won? *Recommended: leaving allowed, at its cost.*
2. **A hostage's death in the fiction.** "Fiction rarely kills" was said of the company. Is an ally hanged at noon
   (written to the world) within it, or should noon only move Aled to the wheel and never hang him?
3. **The origin and the opening.** Does the reason for coming weight the draw (weir → flood, pans → boat), or are
   openings drawn apart from the origin?
4. **Morrow.** A plain sell-sword after a hoard (recommended for pulp), or the lord's new toll-farmer with a legal
   claim to forty years' arrears (a grey adversary, a talk with more in it)?
5. **The army opening** in the reference country, or held for a second country?
6. **Expansive starts** (the villa, the glade) in the reference pool, given that the first town is thin and the
   starting world almost nothing but a dungeon and a few traders? Or kept for later countries?

## Decided (the lead as creative director, 8 December)

1. **The walk-out:** allowed, at its cost (Aled hangs at noon, the mill stays Morrow's, Wenna holds it against you),
   written to the world. *Amended 9 December, after the owner's play (OR-8092):* leaving is earned, never a sure act.
   The pit's grate is forced (a Strength check, or a tool found or given) or opened by someone; the ford road past the
   band takes a stealth check whose failure is met. The cost above still follows a successful walk-out.
2. **A hostage's death:** within the fiction: Aled can hang at noon on the world's clock. "Fiction rarely kills" is the
   company's; an ally's death as the price of the company's own choice is the stakes the opening needs. Told, not
   dwelt on.
3. **The origin and the opening:** the reason for coming weights the draw three to one, and the last life's opening is
   never drawn again at once. Built with OR-8023, which waits on OR-8022.
4. **Morrow:** a sell-sword after the toll-silver, his band asleep because he rode all night for it.
5. **The army opening:** held for a later country.
6. **Expansive starts:** held for later countries; the first town stays thin.

Order: OR-8022 (the mill caused) first; the other openings only once a cold round reads it as coherent.
