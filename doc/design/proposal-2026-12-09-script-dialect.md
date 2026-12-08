# The script dialect, written for its author: a target, and the way there

*9 December 2026. The owner, after reading the raised scenes: "The uplifted scenes feel like a mess to me -- they
don't read like scripts, there's all this literal Kyr and other weird things; it doesn't feel obvious how to build a
complex chain of scenes that flow into one another. I'm kind of disappointed and it doesn't feel like we've spent much
attention on the UX of the script dialect" (asks/2026-12-09-script-dialect.md). This page answers that. It is the lead's
design as creative director; the raise of the corpus waits on it.*

## What went wrong

The raise (OR-7825) was judged by equivalence: the same declarations, the same reach, the same specs. Nothing measured
whether the result reads as a script. Three things followed.

- **The script is a veneer.** The oubliette, the reference opening, is 18 lines of `opening.scene` beside 365 lines of
  `opening.kyr`. Every act, check, line of dialogue and timing stays in Kyr. Across the corpus the raise moved prose
  and pages and left the play in Kyr.
- **What did move reads as rules.** `[when holds(captain, yard) and not noosed(miller) and not dead(miller)]`,
  `(Retract at(party, yard).)`, `EVENT released when (beaten(party) or paid(party) or slipped(party) or thrown(party))
  and contested(?p)`, and a lowering artifact, `(party to to)`. An author has to know the relational kernel to read a
  page.
- **Nothing flows.** On 3 December the owner asked where a scene goes when it is done
  (direction-2026-12-03-scene-flow.md). It was held for the language slot and never built. Today no page in the corpus
  uses a link: every transition is a world-state guard, invisible on the page.

## Principles

1. **A script reads aloud.** Headings, prose, speech, choices and where they lead. Someone who has never seen Kyr can
   read a page and say what happens.
2. **Flow is written, state is kept.** A page says where it goes (`-> the-cellar`, `-> next`, `-> back`). The world
   still holds every fact; a link lowers to an ordinary guarded transition (no second runtime, as 3 December's design
   says).
3. **Conditions are words.** A page says `when the pit is dark`. The words are defined once, in the script's own
   glossary, and the glossary is the only place a predicate is written. The kernel's names (`holds`, `travelsWith`,
   `?p`) never appear in a page.
4. **A choice is written where it is offered.** Its label, its check, what success and failure say and do, and its
   cost, under the scene that offers it.
5. **No Kyr in a script.** A ```` ```kyr ```` fence is a lint error (the owner, 9 December: "forbid Kyr fences unless
   they're absolutely required"). The only exception is an allowlist entry naming the file, its lines and the dialect gap
   it stands in for; the allowlist's count is a ratchet that only falls. A builder who meets a gap stops and grows the
   dialect rather than fencing.
6. **The script is the source.** What the author writes is what is kept. No `.kyr` beside it holds the play.

## The target: the oubliette, as its author should write it

```
---
id: oubliette
title: The mill at the ford
cast:
  MORROW: Captain Morrow, a sell-sword (in the yard)
  WENNA: Wenna Hale, the miller's daughter (in the pit, with a rusty nail)
  ALED: Aled Hale, the miller (roped to the wheel-shaft, in the cellar)
  KELL: one of Morrow's riders, a broken nose
  RIDERS: Morrow's six riders (asleep in the barn)
places: the pit, the cellar, the yard
the company carries: 3 matches
clock: noon is when Morrow hangs Aled
---

## Glossary
the pit is dark:          the pit is unlit
Wenna is with you:        Wenna travels with the company
Morrow holds the mill:    Morrow holds the yard
Aled is free:             the company freed Aled
the bell can ring:        the bell-rope is not cut

---

SCENE THE PIT, DARK
*Pitch dark. Boots on the boards overhead.*
MORROW (through the grate). Forty years of ford-pennies, Hale! You hid them from the lord, and now you hide them from me?
ALED (far off, hoarse). There's no lord, and there's no silver. Hang me and dig.
MORROW. Oh, I'll hang you. Noon, miller, from your own wheel.
{reason}

* Strike a match [woodcraft against 25; 1 minute; a match spent either way]
    success: *The straw takes. Across the fire, a young woman holds a rusty nail at your eye.* -> the pit, lit
    failure: *The match flares blue, and the draught snuffs it.* -> again
* Turn your back to the draught [once; the strike against 16 after]
    *You crouch with your back to the grate and your coat held open.*
* when no matches are left:
    WENNA. Stop. You'll wake the whole barn.
    *Steel rings on flint.* -> the pit, lit

---

SCENE THE PIT, LIT
*A bottle-shaped pit of wet stone and old straw. The grate is shut far above.*
MORROW (above). Light down there? Good! Tell your new friend where it's hid, and your father lives past noon.

* Feel through the straw [once]
    *A coil of rope, plaited from straw and rag.* You find the straw rope.
* Show Wenna the knuckles you broke Kell's nose with [when your reason is the loft]
    WENNA. Kell's nose? That was you? Then you're a fool, not a spy. Get me up there.
    Wenna joins you.
* Throw the straw rope at Wenna's feet [when you have the straw rope]
    WENNA. A spy would have climbed. Wenna joins you.
* Wrench out the rusted bar of the grate [brawn against 15, or 10 when Wenna is with you; 10 minutes]
    [cost: a pull that fails rings over the yard, and the time runs on toward noon]
    success: *The bar comes away in your hands.* -> the cellar
    failure: *The bar groans and holds. Overhead, boots stop.* -> again

---

SCENE THE CELLAR
*Black water runs under the floor. Grey daylight falls through the wheel-slot. A bell-rope runs up through the vault.*
FIGHT the race rats [until they are beaten or fled]
WENNA [when Wenna is with you]. Good. Now that bell-rope, before one of them up there leans on it.

* Cut the bell-rope [once] -> the bell cannot ring
* Cut Aled Hale loose from the wheel-shaft [when the company has room]
    ALED. Six riders asleep in my barn, and Morrow alone in the yard. Then I'll stand with you. Aled joins you.
* Lift the wheel-pit flags and dig [when you know where the silver is] -> you carry the toll-silver
* Slip out through the wheel-slot to the ford [stealth against 13]
    [cost: seen, his band wakes; gone, you leave Aled to hang at noon]
    success: *The ford takes you to the road below the mill.* -> AFTER, SLIPPED
    failure: *A shout from the bank.* -> THE YARD, SEEN
* Up the steps -> the yard

---

SCENE THE YARD
MORROW [when Morrow holds the mill]. The pit-rats! Out of my hole, and before noon.
FIGHT Morrow [the riders come too, when the bell can ring]
    won: -> AFTER, WON
* Give Morrow the toll-silver [when you carry it]
    [cost: given to the man who would hang Aled for them]
    *Morrow weighs the sack and laughs.* -> AFTER, PAID
* Yield -> AFTER, THROWN OUT

---

AT NOON [when Morrow holds the mill and Aled is not free]
*'Noon!' Boots on the cellar steps.* Aled is hanged. -> back

---

ENDING AFTER, WON
MORROW. Ride! Ride, curse you!
ALED [when Aled is free]. Forty years of tolls. Half is yours.
-> the ford road
```

Read next to the Kyr it replaces, the differences are the point:

| Today | The target |
|---|---|
| `Action strike_light(actor: group) "Strike a match" { Requires able(actor) and at(actor, pit) and unlit(pit) and matches(actor) == 3. … }`, three times (one per match) | One choice: `* Strike a match [woodcraft against 25; a match spent either way]`, `failure: -> again`, the count kept by `the company carries: 3 matches` |
| `Event morrow_above at pit when unlit(pit) and matches(party) == 2 "…" said by captain teaches threat.` | `MORROW (above). …` under the scene where it is heard |
| `Rule noon_wheel when noon() and holds(captain, yard) and inMill(party) and not freed(party) and not noosed(miller)` | `AT NOON [when Morrow holds the mill and Aled is not free]` |
| `Incident wenna_will … resolved when travelsWith(wenna, party) or willing(wenna, party).` | `Wenna joins you.` in the choice that does it |
| No link anywhere; the cellar is reached because `pit_up` is enabled by a forced grate | `success: … -> the cellar` |

## What each line lowers to (no second runtime)

- `SCENE THE PIT, DARK` is a Situation page at its place, with a state of its own (`the pit, dark`). A link `-> X`
  asserts the next page's state and moves the company to its place when the page names one. `-> again` re-offers the
  choice. `-> back` returns to the place's own offers. `-> next` is the following page.
- A choice is an `Action` with `Requires` built from its page's state and its `[when …]` words, `Time`, a `Resolve` from
  its bracket (`woodcraft against 25` → `check(actor, woodcraft, dc)`), and `On success`/`On failure` from its branches.
  `[once]` is a receipt (`done(action)`, OR-7634's), never a hand latch.
- Speech is an `Event … said by` on the page's state; a parenthetical is its manner (`as sound` for "through the grate").
- `X joins you` is the company's own act (recruit, held by OR-8095's limit); `you find the straw rope` asserts a fact the
  glossary or the page names.
- `FIGHT the race rats [until …]` is the engagement the world already runs, with `won:`/`lost:`/`fled:` links.
- `AT NOON` is a timed rule on the world's clock, its condition from the glossary.
- A counter in the front matter (`3 matches`) is a measure; `a match spent` decreases it.
- The glossary lowers each phrase to a query (`Query pitDark() means unlit(pit)`), bound like any name (OR-7968), so a
  misspelt phrase is an error at its line.

## The way there, in slices (each proved on the oubliette before the corpus)

1. **Flow** (3 December's design): `-> page`, `-> next`, `-> back`, `-> again`; the lint names a page that leads
   nowhere. Proof: the oubliette's three pages flow pit → cellar → yard by links, play-identical by its pin.
2. **Choices under scenes**: label, `[check; time; once; cost]`, `success:`/`failure:` branches, lowered to Action. Proof:
   the oubliette's acts move from `.kyr` into the script; the pin and the first-hour pins stay green.
3. **The glossary**: conditions in words, defined once; raw predicates in a page become a lint error. Proof: no
   predicate outside the glossary in the oubliette.
4. **Cast, places, counters and the clock in the front matter**, and `AT <time>` pages.
5. **Speech as lines**: dialogue under its scene replaces `Event … said by`; `(through the grate)` as manner.
6. **The measure**: Kyr lines inside script folders (fenced or in a `.kyr` beside a script) counted per adventure, a
   ratchet that only falls. The oubliette reaches zero first.
7. **Then the corpus**, by the reference experience's order, a few adventures at a time, each read aloud before it lands
   (its builder quotes a page of it in the report).

The 55 adventures already raised stay as they are until slice 7 reaches them: their Kyr is unchanged in meaning, and
rewriting them twice would waste the work.

## Decided (the lead as creative director, 9 December)

- The raise of the corpus stops now. The three adventures still held wait for this dialect.
- The oubliette is the reference: every slice is proved on it, read aloud, before it touches another script.
- Screenplay conventions are kept where they help (headings, speaker names in capitals, parentheticals) and dropped
  where they are noise (`(CONT'D)`, `---` between every page is kept only between scenes).
- The front matter is YAML-like, as today. The glossary is a section of the script, not a separate file, so an author
  reads one file.
- A choice's check is written in the bracket in words (`woodcraft against 25`), never as `check(actor, …)`.
