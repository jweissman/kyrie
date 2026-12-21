# Worked example: the fading folk hero, in the dialect, on belief.kyr

*10 December 2026, the lead, in the foreground. The corpus thread's reference conversion (doc/architecture/mission-22/beta/sprint-2026-12-10.md (archived: docs-archive-2026-12-28) row 2g,
OR-8097, OR-8157, OR-8158, OR-8164): an existing encounter rewritten as its author should write it, on the shared
concepts, every gap met written down. The source is data/generation/town/uneasy.kyrt, "the fading folk hero" (the
owner's 6 December encounter 2), held by test/features/pleasure/fog-in-the-first-town.pin.*

## What it is today

Garrick Thorne killed the Blackwater wolf twenty years ago; the children play at being him. His sword hand shakes now.
Seen, he owns it and pays the company to clear the wolves come back to the old woods, so that he can bring their pelts
home as his. Four endings: the secret kept (12 coin), the truth told to the children, Garrick counselled to tell it
himself, or the kill staged for the children to find (15 coin).

**In Kyr:** six private relations (`th_pact`, `th_kept`, `th_told`, `th_owned`, `th_staged`, `th_heard`), three facts
used as knowledge flags (`th_legend`, `th_shakes`, `th_wolves_known`), and four ending acts each guarded by
`not th_kept and not th_told and not th_owned and not th_staged`. Every one of the six relations is a private name for
one shared idea: **a claim the town holds, which the company knows to be false, and who comes to believe what.**

**Found while reading:** the "own it" ending requires a mystic in the company (`hasCalling(mystic, calling_mystic)`).
Since the monk and the mystic became one calling (9 December), a reference life cannot meet it: dead content (gap 1).

## The same story on belief.kyr

belief.kyr already holds: `believes(group, claim)` with a `conviction`, `refutes(fact, claim)`, `doubts`, testimony
passed between people who are together (`heardOf`, `passesTo`, overhearing), and arguing that sways or is scorned.

- The legend is a **claim**: *Garrick Thorne kills wolves.* The town and the children `believe` it (conviction 2).
- Garrick's shaking hand is a **fact that refutes it**: `refutes(garrick_shakes, garrick_kills_wolves)`.
- The pact is Garrick's **standing commitment** (the post-beta direction) given to the company: bring him the pelts;
  until then, a debt of 12 he owes (OR-8159's payment).
- The four endings are what becomes of the claim:
  - **kept:** the claim stands, and is renewed by new evidence (the pelts on his door); the company holds a secret;
  - **told:** the company testifies to the children, the refuting fact is heard, conviction falls, they let it go;
  - **owned:** Garrick testifies himself, the same fall, but the children's respect for him is the reason (reasoned);
  - **staged:** forged evidence (a token: OR-8161) raises conviction; the claim is believed harder, falsely.
- Wat's greetings and the town's lines read the claim's state, not four private flags.

## The script

```
---
id: fading-hero
title: The fading folk hero
cast:
  GARRICK: Garrick Thorne, a grey, broad old man with a famous sword he no longer draws (in the taproom)
    a human; he; proud, peaceable
  WAT: Wat, a boy of eight with a stick for a sword (on the green)
    a human; he; jovial
  WOLVES: the wolves of the hollow, lean and grey, down off the hill for the sheep (in the hollow)
    two wolves of the first level; territorial; worth 60 experience
places: the hollow, a dip of bracken under a rock off the edge of the old woods, hidden until the wolves are known
claims:
  the legend: Garrick Thorne kills wolves. Held by the children and the town, firmly.
facts:
  his hand shakes: Garrick Thorne's sword hand shakes; he cannot fight. It refutes the legend.
---

## Glossary
the children believe the legend: the children hold the legend firmly
the legend is shaken: the children doubt the legend
Garrick has struck a bargain: Garrick owes you twelve coin for the pelts
the wolves are dead: the wolves are beaten

---

SCENE THE GREEN when it is day
*Children in the lane fight with sticks. One is the wolf; the rest are all Garrick Thorne.* (you hear the legend)
WAT [when the children believe the legend]. Stand back, wolf! I'm Garrick Thorne, and I've killed a hundred of you!
WAT [when the legend is shaken]. Then he's only a grandad.

* Tell the children the truth about the wolves [when Garrick has struck a bargain and the wolves are dead]
    [cost: the children's hero, and Garrick's twelve coin]
    *Wat's stick drops.*
    WAT. It wasn't Garrick?
    (you tell the children that his hand shakes) -> back

---

SCENE THE TAPROOM
GARRICK. Garrick Thorne, bane of the Blackwater wolf! Sit. Never mind the shaking.

* Ask Garrick about the Blackwater wolf [when you have heard the legend; once]
    GARRICK. Twenty winters ago, on the Blackwater ice! It came for the miller's girl, and I put my spear down its throat.
* Watch Garrick's sword hand [when you have heard the legend and you do not know his hand shakes; insight against fair]
    success: *The hand on the cup shakes, and the one on the hilt worse. He sees you see it.* (you learn his hand shakes)
    failure: *An old man with a cup and a famous sword. He looks well enough.*
* Ask Garrick about his hand [when you know his hand shakes; once]
    GARRICK (low). Wolves, in a hollow past the edge of the woods. Kill them for me, and let me carry the pelts home.
      Twelve coin, and not a word to the children.
    (Garrick owes you twelve coin for the pelts) (the wolves are known)
* Give Garrick the pelts, and keep his secret [when Garrick has struck a bargain and the wolves are dead]
    GARRICK (counting under the table). Twelve, as I swore. Not a word, ever.
    *He goes out with the pelts over his shoulder, to cheering.*
    (Garrick pays what he owes) (the pelts on his door are evidence of the legend)
* Ask Garrick to tell the children himself [when Garrick has struck a bargain and the wolves are dead; persuasion against fair]
    success: GARRICK. Curse you, but so be it. Children! My sword-arm shakes, and I'll not lie to you.
      (Garrick tells the children that his hand shakes)
    failure: GARRICK. Not yet. Not today.
* Stage Garrick over the dead wolves for the children to find [when Garrick has struck a bargain and the wolves are dead;
    deception against fair; 2 hours]
    success: *'Help! In the hollow!' you shout, and the children come running.*
      GARRICK (over the wolves, his bloody sword high). Back, children!
      (the staged kill is evidence of the legend) (Garrick pays fifteen coin)
    failure: WAT (too soon). Who's that with him?
      GARRICK. Home, all of you.
```

The four "not kept and not told and not owned and not staged" guards are gone: once the bargain is settled (paid,
refuted, owned) its own state closes the endings, read through the glossary. Six private relations become one claim,
one refuting fact, one debt and the evidence each ending writes.

## What each new form lowers to

| Script | Lowers to (shared) |
|---|---|
| `claims: the legend: … Held by the children and the town, firmly.` | a `claim` entity; `Initially believes(children, legend)` with `conviction 2` (belief.kyr) |
| `facts: his hand shakes: … It refutes the legend.` | a fact entity and `refutes(shakes, legend)` |
| `(you hear the legend)` | `heardOf(party, legend)`, testimony (OR-8158) |
| `(you tell the children that his hand shakes)` | `heardOf(children, shakes)`; belief.kyr's laws lower conviction where a refuting fact is heard |
| `(Garrick owes you twelve coin for the pelts)` / `(Garrick pays what he owes)` | the shared debt family (OR-8159): `owes(garrick, party, 12)`, paid on its settling act |
| `(… is evidence of the legend)` | a token carrying the claim (OR-8161), raising conviction where seen |

## Gaps the exercise met (each a row to file or a slice to take)

1. **Dead content from the calling merge:** endings that require a calling the reference country no longer offers (the
   mystic). A census of `hasCalling(…, calling_x)` guards against the offered callings; here, "own it" opens to
   anyone's persuasion.
2. **`claims:` and `facts:` in the front matter** don't exist yet. They are the dialect's door to belief.kyr, and the
   largest missing form for the corpus thread.
3. **Testimony as an act phrase** ("you tell X that P"): the dialect's facts-only acts can't say "heard by". It needs a
   scene.mercy phrase over `heardOf` and `passesTo`.
4. **belief.kyr has no law where hearing a refuting fact lowers conviction.** It has arguing (swayedBy) and reasons
   (reasoned), but no "a refutation heard from someone believed" rule. This is the one new shared law the story needs,
   and every testimony adventure would use it.
5. **Evidence raising conviction** (the pelts, the staged kill): no law yet, and the token concept (OR-8161) is
   unbuilt.
6. **Debt as a shared family** (OR-8159): "owes … for the pelts" and "pays what he owes" need it; today it is a private
   pact flag plus an `Increase quantity` in each ending.
7. **"The children" as a group that believes:** belief.kyr's `believes(group, claim)` takes a group; the green's
   children are people, not a group, today. Either a group of them, or "the town" as an institution that holds a claim.

## The order this suggests for the corpus thread

1. belief.kyr's missing laws first (gaps 4 and 5), as shared rules with fragment specs.
2. The dialect's `claims:` and `facts:` and the testimony phrase (gaps 2 and 3).
3. Then this encounter rewritten for real, its pin unchanged in what it proves (the secret kept pays and shows on the
   green), its six private relations deleted, and its four endings each reached by a fragment spec.
4. Then the next testimony adventures, by the census's count of private `heard…`/`told…` relations.
