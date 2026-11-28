# The compact start as situations, and the way to the dungeon (28 November 2026)

The owner's intervention-matrix commission (OR-2105, doc/design/direction-2026-11-28-intervention-matrix.md) began
here. At midday the lead changed its priority. The owner had played again and still could not find the dungeon ("I
still feel like I'm wandering and can't find a dungeon", the third time that day). The first dungeon must be
unmistakable from the first town, and that outranks the study. This document keeps what the study found as far as it
serves that aim. The study itself stays open (OR-2105).

The reference game is s0: Oakhythe (the first town), the old woods above it, and the barrow under the fallen stones.
Everything was played headlessly on the page's own host (EngineHost): a rolled life, and lives begun by each origin
creation offers.

## 1. The way to the dungeon, by gold alone

**The walk.** A life is begun as the page begins one, by the origin chosen. It is then played by the gold alone
(test/support/gold-follower.ts):
- the one row of the question drawn in the aim's gold, at the place or in a talk (inside a thing's opener drawn gold,
  its gold row);
- where nothing is gold, the aim to take up, the player's own choice (nothing is followed for the player: the owner,
  12 November);
- in a talk with nothing gold, leaving it.

No row is chosen for its words. Acts are counted from the first frame to the stair under the fallen stones.

**Before** (39f9ab9f3, batch5-1128): no life reaches the stair by its gold, except the dead man's map.

| origin | s0 | s4 | s7 | where the gold stopped |
|---|---|---|---|---|
| the brothers' errand | never | never | never | at the shrine, after the letter: the errand's next part was not followed on, and once taken up again no way out was gold ("nothing here bears on your aim now") |
| the debt | never | never | never | at the store, the aim sending the company to the woodwright's house, known by name and not by its door |
| come over the hills | never | never | never | at the woodwright's, led round: his question (what brings the company up to the woods) answered by nothing gold, and the talk's gold on a question he would not take until answered |
| a dead man's map | 6 | 6 | 6 | (reaches it) |
| a lost sister | never | never | never | on the road in, the aim taken up and nothing gold |

**After** (this branch): every life reaches the stair.

| origin | s0 | s4 | s7 |
|---|---|---|---|
| the brothers' errand | 9 | 9 | 9 |
| the debt | 11 | 11 | 11 |
| come over the hills | 8 | 8 | 8 |
| a dead man's map | 6 | 6 | 6 |
| a lost sister | 6 | 6 | 6 |

**The brothers' errand, after**, on s0:

```
1. the shrine of Lugh: The brothers want the old writing          (the aim taken up)
2. the shrine of Lugh: Talk to Samwise
3. the shrine of Lugh (talk): Give the brothers' letter
4. the shrine of Lugh (talk): Take your leave
5. the shrine of Lugh: To the landing at Oakhythe                  (was: nothing gold)
6. the landing at Oakhythe: Into the old woods above Oakhythe
7. the edge of the old woods: To the old ride
8. the old ride: To the fallen stones under the beeches            (was: round by the burners' clearing)
9. the fallen stones under the beeches: Down to the stair under the fallen stones
```

**What was mended**, each at its own level:
- **The errand's thread (Undertakings.after).** Giving the letter ended the first part of the errand. Its next part
  arose together with the woods' own aim to go down, and with two aims arisen nothing was carried on. The company's
  own errand of the same story is now carried on alone.
- **The way the stones are told by (woods.kyrt).** The stones' fact led the way by the old ride and the slope, but not
  by the field path up from the town's heart. The shrine-keeper draws that path ("the field path up from Oakhythe, then
  the old ride") and the woodwright says it ("Go up by the field path"). Without it, nothing known led out of the
  shrine or off the road in. It is now part of the told way.
- **The house the debt sends the company to (ReferenceOrigins.debt).** A life of the town now knows the woodwright's
  house and its door, as the wanderer's life already did.
- **An answer is the step (Affordances.opened).** While someone waits on an answer to what they asked, only an answer
  that moves the aim on is its step in their talk.
- **Up the slope, not round (AimContinuity.astray, AimLeading.ahead).** A way gilded by the glance's own reading that
  is not the first leg of the way the company knows gives way to that leg. In the woods a place the aim names, not yet
  been to and with a known way on to it, is led toward, never the woods' unseen rooms.

**Held by:**
- the pin World › Gold to the deep (test/features/world/gold-to-the-deep.pin.test.ts, s0, about 35 s);
- test/atlas-epistemology, the census's walk: from the aim followed, every step at a place has a gold row, in strict
  grounds (OR-2036).

**What stays (OR-2131).** Every count above includes one press of the aim to take up. A player who never presses it
sees no gold at all: the first frame draws "The brothers want the old writing" as a plain row. This is the owner's
ruling of 12 November, and probably the rest of the wandering. Lifting it is the owner's call (OR-2131).

## 2. The three situations, in brief

Interventions are marked on the matrix as mode × promise, for example Social × Blue.

### Oakhythe, the first town

- **Participants:**
  - Samwise, the priestess at the shrine, who knows what is under the stones and will not tell just anyone;
  - Finnan, the woodwright, who buys what the woods give and asks every stranger what brings them;
  - Levan at the store;
  - Thea, a paid-off soldier at Finnan's;
  - the wagoner on the road in.
- **Material circumstances.** The quay, the meal carts, a store of everything a delver needs. The woods' herbs fetch a
  price.
- **Motives.** Finnan wants to know who goes into his woods. Samwise guards a secret. Thea wants work.
- **Evidence and grounds:**
  - the woods seen from the landing;
  - the brothers' letter;
  - Finnan's three answers, one of them a lie with a check.
- **Without the player.** Nothing develops. The town is thin by design, and the debt's market day is its only clock.
- **Interventions:**
  - the woodwright's lesson for coin (Economic × Blue);
  - the lie to Finnan (Social × Blue);
  - Samwise's riddle of the stones (Intellectual × Blue);
  - hiring Thea (Social × Gold);
  - selling woundwort (Economic × Green).
- **Persistent consequences.** What the company knows, and who comes with it.
- **Missing.** The first frame's gold: OR-2131.

### The old woods

- **Participants:** the old boar, a young boar after it, the burners (gone), and Finnan's dead father, whose lamp is in
  the hut.
- **Material circumstances:** woundwort on the ride, the burners' lamp, the stones, the humming door-stone.
- **Evidence:**
  - tracks found by woodcraft, or shown by the rain;
  - the mark on the stone found by lore, or by listening to the humming stone;
  - Finnan's story of the burners, once he trusts the company.
- **Without the player.** The woundwort grows back, the young boar takes the wallow, and a windfall oak brings up a
  bronze ring after the company has been below.
- **Interventions:**
  - the boar fought (Physical × Red);
  - woundwort gathered and sold (Physical × Green, then Economic × Green);
  - the stone listened to (Physical × Violet);
  - the mark read (Intellectual × Blue).
- **Persistent consequences.** The boar's absence, the hut opened, the shrine-keeper's answer.
- **Already the richest of the three.** Nothing here needed mending for the way down but the path (section 1).

### The barrow under the stones, its secure entry and first level

- **Participants:**
  - Lambert on the ledge, come down after a brother;
  - the robbers' captain, alone in a side recess, territorial, who will parley;
  - the dead of the mound;
  - beetles at the back-stone;
  - newcomers (a pack of gnolls first, monsters in Beta) who move into a room the company has cleared, at the dawn
    after it leaves the level.
- **Material circumstances:**
  - an earlier party's cache under a slab;
  - the makers' marks at the door;
  - a rune in the passage;
  - a light-box over the door, with a tripwire on the crawl to it;
  - the portal stone on its counterweight.
- **Evidence:**
  - the marks, read by one who knows the old letters;
  - the thread of daylight in the passage, searched for its source;
  - the notebooks of a party that went before ("he is not asleep").
- **Without the player.** Newcomers settle and fight unwarned, and the captain, lied to, sees through it after a night.
- **Interventions:**
  - the rune broken by its words (Magical × Red), prodded with a pole or risked (Physical × Red);
  - the captain talked round (Social × Red), warned off (Social × Red), deceived (Social × Blue) or fought
    (Physical × Red);
  - the light-box found by inference (Intellectual × Blue);
  - the cache searched for (Physical × Green).
- **Persistent consequences.** The captain's quitting, newcomers in rooms emptied, and the known way through a level.
- **Missing opportunities, misleading promises, and what Kyr cannot express:**
  - Lambert's promise "If we find him, we bring him up" is kept by nothing below (OR-2132).
  - "The robbers' camp" holds the dead of the mound (OR-2133).
  - The shrine's rope, given with the way, is read by nothing (OR-2135).
  - A template beside the deep place can be neither chosen by its purpose nor name its rooms (OR-2134).

## 3. The improvement drafted, not landed

The study's one improved adventure was to be Lambert's brother. He lies in the barrow's light-box with a broken leg,
where a rung gave way under him, and has three dawns to live. There are three ways to him on the same world state:
- **Carried up the rungs** (Physical × Gold, a feat; easier with a second pair of hands). Lambert then comes down with
  the company for nothing.
- **His leg bound where he lies**, with woundwort or the woodwright's herbs, or by a mender's hands (Economic or
  Physical × Green). He climbs out himself and goes on with the company, and Lambert goes home alone.
- **Lambert told where he lies and given the shrine's rope** (Social × Gold). Lambert fetches him, the rope is left
  hanging down the rungs, and the brother gives the company the amber he brought up.

Left there, he dies, and what is found in the light-box is told to Lambert. Each outcome is read later at the
woodwright's house.

It was written in below.kyrt. It needed a value from TS (OR-2134), and the priority change stopped it before its pin
and its walk. It is kept below, as the patch against 52a745bfc, with OR-2132 for the next slot. OR-2105 stays open until it lands.

<details><summary>The drafted patch (below.kyrt and RegionUndertown.below), unverified</summary>

```diff
diff --git a/data/generation/town/below.kyrt b/data/generation/town/below.kyrt
index 44f4dbe51..b1759fc78 100644
--- a/data/generation/town/below.kyrt
+++ b/data/generation/town/below.kyrt
@@ -4,8 +4,9 @@
 // party left on the ledge for its next time down (a light and food, found by searching), and someone who came down
 // and will not go on alone, to be taken on for a fee (the owner, 24 November, OR-311: "ideally a companion at the
 // dungeon, and searchable gear near the secure entry"). {w} is the stair's id; {site} the deep site's name; {name} the
-// one who waits there, {he}, {his}, {him}; {calling} their class; {fee} their hire. Change what is said or left here;
-// nothing in the engine needs to change.
+// one who waits there, {he}, {his}, {him}; {calling} their class; {fee} their hire. Under the reference town's woods,
+// where the deep place is the barrow, {brother} is the mourner's brother, {t} the town and {home} the house the two go
+// home to (the woods' dealer's). Change what is said or left here; nothing in the engine needs to change.
 --- left
   // An earlier party's cache on the ledge, under a slab: a lantern with oil in it, food, a rope.
   Discovery {w}_ledge_cache "Under a loose slab at the back of the ledge, an earlier party's cache." {
@@ -26,7 +27,7 @@
     Says "'I got this far alone,' says {name}. 'Not further. Take me down with you: {fee} coin.'".
     On discuss { Assert willing({w}_waiting, actor). }
   }
---- waiting mourner 1
+--- waiting mourner 1 unless brother
   // One who came down after someone who went below and did not come up.
   Person {w}_waiting "{name}" at {w} { Role "come down after a brother who went below". Ancestry {folk}. Calling {calling}. Peaceable. Pronouns {he}. }
   Initially Set hire({w}_waiting) to {fee}.
@@ -34,3 +35,101 @@
     Says "'My brother went down at the turn of the year,' says {name}. 'I have sat on this ledge three nights. I will come for {fee} coin. If we find him, we bring him up.'".
     On discuss { Assert willing({w}_waiting, actor). }
   }
+--- waiting brother 1 if brother
+  // One who came down after a brother who went below, where the deep place is the barrow under the reference town's
+  // woods (the intervention-matrix study, OR-2105: "If we find him, we bring him up" had been a promise nothing below
+  // could keep). The brother went in four days ago by the rungs over the barrow's door, which come down into its
+  // light-box; a rung gave way under him, and he lies there with a broken leg for three dawns more. Three ways to him
+  // on the same ground, each read later. Carried up the rungs (a feat, easier with a second pair of hands), he goes
+  // home, and the one on the ledge will come down with the company for nothing. His leg bound where he lies (herbs,
+  // or a mender's hands), he climbs out himself and goes on with the company, and the one on the ledge goes home
+  // alone. Or the one on the ledge, told where he lies and given the company's rope, fetches him; the rope is left
+  // hanging down the rungs, and the brother gives the company what he brought up. Left there, he dies.
+  Person {w}_waiting "{name}" at {w} { Role "come down after a brother who went below". Ancestry {folk}. Calling {calling}. Peaceable. Pronouns {he}. }
+  Initially Set hire({w}_waiting) to {fee}.
+  Person {w}_brother "{brother}" at {w}_barrow_vent {
+    Role "{name}'s brother, come down after the old amber". Ancestry {folk}. Calling {calling}. Peaceable. Pronouns he.
+    State lame "{brother} lies on his back under the rungs, one leg bent wrong under a blanket. His face is grey.".
+    State hurt "{brother} keeps his weight off the bound leg, but he can stand.".
+  }
+  Initially Assert hobbled({w}_brother).
+  Initially Set hire({w}_brother) to 0.
+  Measure {w}_dawns(place). Initially Set {w}_dawns({w}) to 3.
+  Relation {w}_found(group). Relation {w}_strained(group). Relation {w}_reunited(). Relation {w}_sent().
+  Relation {w}_carried(). Relation {w}_bound(). Relation {w}_lost(). Relation {w}_mourned(). Relation {w}_home().
+  Query {w}_pair(a: group) means memberOf(?m, a) and memberOf(?n, a) and distinct(?m, ?n) and awake(?m) and awake(?n).
+  Entity {w}_where: fact "{name}'s brother {brother} went into {site} four days ago by a way over its door, where the daylight gets in.".
+  Topic {w}_waiting_ask with {w}_waiting "Ask {name} whether {he} would come down with you" when not {w}_reunited() and not {w}_lost() and not {w}_sent() once {
+    Says "'My brother {brother} went down four days ago, after the old amber,' says {name}. 'He said there was a way in over the door, where the daylight gets in. I have looked for it, and I can't find it in the dark. I have sat on this ledge three nights. I will come for {fee} coin. If we find him, we bring him up.'".
+    On discuss { Assert willing({w}_waiting, actor). Assert knows(actor, {w}_where). }
+  }
+  // Heard from the ledge by a keen ear while he still calls: the way he went is looked for, and found.
+  Observe {w}_calls at {w} as sign noticed by perception when hobbled({w}_brother) and at({w}_brother, {w}_barrow_vent) and not {w}_found(party) "From high over the door, very faint, a man's voice is calling a name. It is not yours. Looking up for it, you see iron rungs going up the rock into a slot of stones." teaches {w}_barrow_vent_found.
+  Rule {w}_met heard at {w}_barrow_vent when at(party, {w}_barrow_vent) and at({w}_brother, {w}_barrow_vent) and hobbled({w}_brother) and not {w}_found(party) says "A man lies under the rungs at the back of the light-box, a blanket over him and a dead lamp by his hand. He turns his head to your light. 'Is {name} with you? {name} will be on the ledge. I heard the voice three nights.'" { Assert {w}_found(party). }
+  Topic {w}_what with {w}_brother "Ask {brother} what happened" when {w}_found(actor) and hobbled({w}_brother) once {
+    Says "'I came in by the rungs over the door,' says {brother}. 'The fourth came out of the stone in my hand, and the leg went under me when I landed.' He looks up the shaft. 'Four mornings now the light has come down that shaft. I have counted them.'".
+  }
+  Action {w}_carry(actor: group, site: place) "Carry {brother} up the rungs between you" {
+    Requires able(actor) and at(actor, site) and at({w}_brother, site) and hobbled({w}_brother) and {w}_pair(actor).
+    Time 3.
+    On success { Retract at({w}_brother, site). Assert at({w}_brother, {w}). Assert at(actor, {w}). Assert {w}_carried(). }
+    Result "One of you goes up first and takes him under the arms. The other comes behind and takes his weight rung by rung. He says nothing until the top, and then he is lying on the ledge, and laughing.".
+  }
+  Action {w}_carry_alone(actor: group, site: place) "Carry {brother} up the rungs on your back" {
+    Requires able(actor) and at(actor, site) and at({w}_brother, site) and hobbled({w}_brother) and not {w}_pair(actor) and not {w}_strained(actor).
+    Time 3.
+    Resolve check(actor, brawn, dc_hard).
+    On success { Retract at({w}_brother, site). Assert at({w}_brother, {w}). Assert at(actor, {w}). Assert {w}_carried(). }
+    On failure { Assert {w}_strained(actor). }
+    Result "You get him onto your back, his arms round your neck, and climb. It takes a long time. At the top you put him down on the ledge, and lie down beside him.".
+    Otherwise "Three rungs up your arms begin to shake. 'Down,' says {brother}. 'Put me down.' You get him back to the floor of the light-box. Not alone, then.".
+  }
+  // Bound, he walks: with herbs packed under a splint (woundwort from the old ride, or the healing herbs the woods'
+  // dealer sells), or by a mender's hands, with nothing spent.
+  Action {w}_bind(actor: group, site: place) "Splint {brother}'s leg, and bind herbs into it" {
+    Requires able(actor) and at(actor, site) and at({w}_brother, site) and hobbled({w}_brother) and holding(actor, herbs).
+    Time 2.
+    On success { Spend herbs from actor. Retract hobbled({w}_brother). Assert state({w}_brother, hurt). Assert {w}_bound(). Assert willing({w}_brother, actor). }
+    Result "You splint the leg between two boards from his pack and pack the herbs round it under the binding. {brother} goes white, and then he stands. 'I came down for the old amber,' he says. 'I'm not going up with nothing. Let me come on with you.'".
+  }
+  Action {w}_set(actor: group, site: place) "Set {brother}'s broken leg" {
+    Requires able(actor) and at(actor, site) and at({w}_brother, site) and hobbled({w}_brother) and capable(actor, mending).
+    Time 2.
+    On success { Retract hobbled({w}_brother). Assert state({w}_brother, hurt). Assert {w}_bound(). Assert willing({w}_brother, actor). }
+    Result "The leg is pulled straight and splinted between two boards from his pack. {brother} goes white, and then he stands. 'I came down for the old amber,' he says. 'I'm not going up with nothing. Let me come on with you.'".
+  }
+  // Told where he lies, the one on the ledge goes up the rungs with the company's rope, and gets him home while the
+  // company is elsewhere.
+  Action {w}_send(actor: group, site: place) "Tell {name} where {his} brother lies, and give {him} your rope" {
+    Speaker {w}_waiting.
+    Requires able(actor) and at(actor, site) and at({w}_waiting, site) and hobbled({w}_brother) and at({w}_brother, {w}_barrow_vent) and ({w}_found(actor) or knows(actor, {w}_barrow_vent_found)) and holding(actor, rope) and not {w}_sent().
+    Time 1 minute.
+    On success { Spend rope from actor. Assert {w}_sent(). Retract willing({w}_waiting, actor). Retract at({w}_waiting, site). Assert at({w}_waiting, {w}_barrow_vent). }
+    Result "'Over the door,' says {name}, and looks up for the first time in three nights. {name} takes the rope and goes up the rungs without another word.".
+  }
+  Observe {w}_rope at {w} when {w}_sent() "Your rope hangs down the rungs over the door, tied off where {name} left it." teaches {w}_barrow_vent_found.
+  Rule {w}_reunion heard at {w} when at({w}_brother, {w}) and at({w}_waiting, {w}) and not {w}_reunited() says "{name} is on {his} knees beside {his} brother before you are off the rungs. For a while nobody says anything sensible. 'You brought him up,' {name} says at last. 'I'll get him home. After that, I'll come down with you for nothing, whenever you want me.'" { Assert {w}_reunited(). Set hire({w}_waiting) to 0. Assert willing({w}_waiting, party). }
+  Rule {w}_beside heard at {w}_barrow_vent when travelsWith({w}_waiting, party) and at(party, {w}_barrow_vent) and at({w}_brother, {w}_barrow_vent) and not {w}_reunited() says "{name} is on {his} knees beside {his} brother before you are down the last rungs. For a while nobody says anything sensible." { Assert {w}_reunited(). }
+  Rule {w}_walked_out heard at {w} when travelsWith({w}_brother, party) and at(party, {w}) and at({w}_waiting, {w}) and not {w}_reunited() says "{name} sees who is with you, and is on {his} feet. The two of them hold each other a long time. 'Go on with them, then,' {name} says at last. 'Bring him back whole. I'll be in {town}.'" { Assert {w}_reunited(). Retract willing({w}_waiting, party). }
+  // Gone home while the company is elsewhere: up the stair and back to the town, the brother on his brother's arm.
+  Rule {w}_homeward when at({w}_brother, {w}) and not at(party, {w}) and not {w}_home() { Retract at({w}_brother, {w}). Assert at({w}_brother, {home}). Assert {w}_home(). }
+  Rule {w}_fetched when {w}_sent() and at({w}_waiting, {w}_barrow_vent) and not at(party, {w}_barrow_vent) and not at(party, {w}) { Retract at({w}_waiting, {w}_barrow_vent). Retract at({w}_brother, {w}_barrow_vent). Assert at({w}_waiting, {home}). Assert at({w}_brother, {home}). Assert {w}_home(). }
+  Rule {w}_alone_home when {w}_reunited() and at({w}_waiting, {w}) and not at(party, {w}) and not travelsWith({w}_brother, party) and not at({w}_brother, {w}) { Retract at({w}_waiting, {w}). Assert at({w}_waiting, {home}). }
+  Rule {w}_parted_home when {w}_reunited() and travelsWith({w}_brother, party) and at({w}_waiting, {w}) and not at(party, {w}) { Retract at({w}_waiting, {w}). Assert at({w}_waiting, {home}). }
+  Observe {w}_mending at {home} when {w}_home() and at({w}_brother, {home}) "{brother} sits by the fire with his leg up on a stool, splinted between two boards. {name} sits beside him and talks for both of them.".
+  Topic {w}_thanks with {w}_brother "Speak with {brother}" when {w}_sent() and at({w}_brother, {home}) once {
+    Says "'{name} says you found me,' says {brother}, 'and sent {him} up with your rope.' He opens his hand. In it is a string of amber beads on a new cord. 'The only thing I brought up. It's yours.'".
+    On discuss { Give amber_beads to actor. }
+  }
+  // Left, he dies on the third dawn: what is found then, and told.
+  Rule {w}_dawn when hobbled({w}_brother) and at({w}_brother, {w}_barrow_vent) and not {w}_sent() and untilLight(clock) == 1 and {w}_dawns({w}) > 0 { Decrease {w}_dawns({w}) by 1. }
+  Rule {w}_dies when hobbled({w}_brother) and at({w}_brother, {w}_barrow_vent) and not {w}_sent() and {w}_dawns({w}) == 0 and not at(party, {w}_barrow_vent) { Retract at({w}_brother, {w}_barrow_vent). Assert at({w}_brother, elsewhere). Assert {w}_lost(). }
+  Observe {w}_dead at {w}_barrow_vent when {w}_lost() "Under the rungs at the back of the light-box a man lies on his back with a blanket over him, one leg bent wrong. He has been dead a day or more. Beside his hand four scratches are cut in the stone, and the start of a fifth." teaches {w}_seen_dead.
+  Entity {w}_seen_dead: fact "{name}'s brother {brother} died in the light-box over the barrow's door, where he fell.".
+  Topic {w}_told with {w}_waiting "Tell {name} what you found in the light-box" when knows(actor, {w}_seen_dead) and not {w}_mourned() once {
+    Says "{name} hears you out without a word, and then sits down on the ledge again. 'Four days,' {name} says. 'I sat here four days, and he was over the door.' After a while {name} gets up and goes up the stair, and does not look back.".
+    On discuss { Assert {w}_mourned(). Retract willing({w}_waiting, actor). Retract at({w}_waiting, {w}). Assert at({w}_waiting, {home}). }
+  }
+  Objective {w}_find when knows(party, {w}_where) and not knows(party, {w}_barrow_vent_found) and not {w}_found(party) and not {w}_lost() and not {w}_sent() toward {w}_barrow_passage "{brother} went into {site} four days ago by a way over its door, where the daylight gets in. He has not come up.".
+  Objective {w}_light when knows(party, {w}_where) and knows(party, {w}_barrow_vent_found) and not {w}_found(party) and not {w}_lost() and not {w}_sent() toward {w}_barrow_vent "The light-box over the door is where the daylight gets in. {brother} went in that way.".
+  Objective {w}_bring when {w}_found(party) and hobbled({w}_brother) and at({w}_brother, {w}_barrow_vent) and not {w}_sent() and not {w}_lost() toward {w}_brother "{brother} lies in the light-box with a broken leg. {name} is waiting on the ledge.".
diff --git a/src/world/region-undertown.ts b/src/world/region-undertown.ts
index 10269aa93..6326a4e1d 100644
--- a/src/world/region-undertown.ts
+++ b/src/world/region-undertown.ts
@@ -232,14 +232,29 @@ export class RegionUndertown {
   private static below(region: Region, s: Settlement, at: { w: string; site: string }): string[] {
     const key = `${RegionKey.of(region)}:${s.id}:below`, draw = new Draw(key), ancestry = s.folk ?? region.ancestry;
     const pronoun = draw.pick(['she', 'he']), given = folk.given as unknown as Record<string, Record<string, string[]>>;
+    // Apart from every name the country's people have, its stories' and the hand on the green's too (as OR-304's
+    // captive is): the one on the ledge had drawn a name a story's person or another of the town already had.
+    const taken = new Set([...Communities.everyone(region), ...StoryPeople.country(region),
+      ...Object.values(this.hand(region, s.id))]);
     const name = Communities.distinct((given[ancestry] ?? given.human!)[pronoun] ?? given.human!.she!, ancestry,
-      // Apart from every name the country's people have, its stories' and the hand on the green's too (as OR-304's
-      // captive is): the one on the ledge had drawn a name a story's person or another of the town already had.
-      { draw, taken: new Set([...Communities.everyone(region), ...StoryPeople.country(region),
-        ...Object.values(this.hand(region, s.id))]), reserved: region.reserved });
+      { draw, taken, reserved: region.reserved });
     const calling = RegionRecruits.fighting(ancestry);
     const values = { w: at.w, site: at.site, name, he: pronoun, his: pronoun === 'she' ? 'her' : 'his',
-      him: pronoun === 'she' ? 'her' : 'him', calling, fee: '6', town: s.name, folk: ancestry };
-    return KyrTemplates.choose(this.ledge, key).flatMap(x => KyrTemplates.declared(x.lines, values, 'undertown below'));
+      him: pronoun === 'she' ? 'her' : 'him', calling, fee: '6', town: s.name, folk: ancestry,
+      ...this.brother(region, s, { key, ancestry, taken: new Set([...taken, name]) }) };
+    return KyrTemplates.choose(this.ledge, key, values)
+      .flatMap(x => KyrTemplates.declared(x.lines, values, 'undertown below'));
+  }
+  // Under the reference town's woods, where the deep place is the barrow, the one on the ledge came down after a
+  // brother who lies hurt in its light-box (the intervention-matrix study, OR-2105): his name, drawn by a key of its
+  // own so that nothing else on the ledge is drawn again, and the house the two go home to (the woods' dealer's).
+  // Elsewhere none: the section of the ledge written for him is not written (below.kyrt, "if brother").
+  private static brother(region: Region, s: Settlement, at: { key: string; ancestry: string; taken: Set<string> })
+    : Record<string, string> {
+    if (!ReferenceSettlement.is(region, s) || this.art(region) !== 'bone') { return {}; }
+    const given = folk.given as unknown as Record<string, Record<string, string[]>>;
+    const brother = Communities.distinct((given[at.ancestry] ?? given.human!).he ?? given.human!.he!, at.ancestry,
+      { draw: new Draw(`${at.key}:brother`), taken: at.taken, reserved: region.reserved });
+    return { brother, t: s.id, home: SettlementWriter.standing(region, s, 'innkeeper') };
   }
 }
```

</details>
