# Identity: the callings' figures, Kyr's stab and the game's

**28 November, evening, the owner's direction, built by a builder for the lead.** Game stream. Rows OR-2250 to
OR-2255. What was asked, what was built, what each call traded, and the stab's frame timings, measured while it plays.

## The owner's words

> it would be nice the have little icons in the game for selecting the class? And the wizard I think (first cell) could
> be an icon for the studio at least, if not the game itself somehow (although I do like the sword-like character-glyph
> stack you've found for westernesse in the title, it is nice). Anyway I guess my vision would be -- the four characters
> in gray, selecting brings one forward. If they're too small for that, they could just be simple cards (no borders,
> just a subtitle with what they are). I like the idea of Kyr having it's own studio stab and then "Westernesse" having
> a tiny stab afterwards. If we need to do any two-phase commits to help load the world etc (we should really only show
> the studio stab if there's some useful precomputation we can do; if everything is already built we should just go --
> but I'm not sure, we don't want to mess up the animation with pre-work, and part of the point of the stabs is that
> they don't load the whole system. but maybe there's logic to it, ie "kyr studios" -> kyr console lights up, does
> basic startup (existing big atlas indicator icon, maybe restyled a bit or intensified); then the wizard from these
> icons (`assets/classes.png`, again the wizard tis first) in prismatic colors and "Westernesse" below it, plain white.
> Just some ideas!

And after:

> It may be that they're so small they're _only_ suitable to tiny icons. But I figured it could fit our goal of
> simplifying things, ie just figure out four classes for now, not seven

## The sheet

`assets/classes.png` is 64×256: four 64-pixel cells, white figures on black, one above another. Read by looking at it
four times enlarged, from the top: the **mage** (a tall pointed hood and a staff held up at the left), the **thief**
(hooded and crouched, a short blade low at the left), the **warrior** (kneeling, a sword raised high at the left) and the
**monk** (hooded, kneeling, a fist raised). The lead's reading holds; the monk's pose reads as kneeling with a fist up
rather than seated. It is checked in byte for byte, and the page reads a copy of the same bytes at
`web/reader/paintings/figures/callings.png` (the worktrees and every CI job but one have no `assets/`); an images-lane
spec holds the two equal. `data/origins/making.json`'s `figures` names the cells.

## What was built

**Four callings everywhere (OR-2250).** Every drawn country now offers a new life the warrior, the mage, the thief and
the monk; the reference country still offers only a human with no perk, and other countries their peoples and perks
whole. An elf, who is no monk, is offered three; a dwarf, who of the four may only be a warrior, is asked no calling (a
step with one card is not shown). The cleric, the bard and the ranger stay in the catalog for the world's people and
its foes. *The specs that make lives of the other callings:* those that build their own setting through `CreationFlow`
(creation-flow, creation-entries, creation-ways, first-spells-chosen, creation-names) name no offers, which is the wide
setting, so they are kept as they were and keep proving the cleric's prayers and the bard's trade; the two that went
through a drawn country moved: creation-conformance makes an elf mage where it made a dwarf cleric (the conformance
of the terminal and the page is what it proves, and an elf mage asks a way and first spells, as the cleric did), and
creation-four shows the terminal's "more" on the five peoples, the callings now four. Parties given whole (the tests'
own companies, `kyrieMono.begin`, the terminal's `--as`) never pass through creation and are untouched.

**The calling step by its figures (OR-2251).** The engine says each calling's figure (`Figure`: a sheet, a cell, how
many cells) and asks the step as `figures` where every calling offered has one; the page draws what it is told: four
borderless cards, two to a line, each its figure 24 px beside its name in the label's capitals. Grey; white where the
hand or the keys are on it, or it is taken. Pressed, it is read (its entry beside the question, or under the cards on a
phone, with the row that takes it); held, it is taken, the hold's line filling under the name. No enlarged figure:
the figures are small, and the owner's second thought keeps them tiny.

**Kyr's studio stab (OR-2252).** KYR STUDIOS, beneath the Atlas's heroic indicator rising from its foot, the five tones
flowing through it, sparks struck from its tip; and at its tip Kyr's console, the Atlas's diamond, its four facets lit
one after another in gold, red, green and blue (from 650 ms, a tenth of a second apart) and its neutral light coming
up about it. Intensified: the console's light, and a brighter glow about the upright.

**The two-phase rule.** The stab is played only while the engine is starting with the page (`OpeningPages.stabbed`):
then it has its whole start behind the stab, and the stab, drawn by the page itself before its script, loads none of
it. Come back to the title with the engine running, everything is built, and the title is simply there. Once a
session (a reload brings the title up without it), unless the address asks (`?ident`); never to one who asks for less
motion, nor to automation unasked. The page's first few words of script are that very function, written in from its
source by the site build, not a copy of it. And they begin the engine's worker there, at the first paint, beneath the
stab: it had been begun only once the page's own script was read, 0.6 to 1.0 s in (`EngineClient` takes the worker up;
from a file, where a worker may not be begun, nothing is, as before). Measured, the start behind the stab is long: the
country a new game begins in is drawn ahead and its start made ready 10 to 15 s after the first paint, on this machine,
so the stab always has work beneath it at a page load.

**Never janked by the pre-work.** The page's script is read beneath the stab in one long task (0.3 s with it cached,
0.7 s cold). The old stab moved its colours by a background's position and set its name by letter-spacing, padding
and a blur: the page's own thread, held by that task. Every part now moves by opacity and transform alone (the flow is a
strip three times the upright's height carried up through it; the name comes up without its letter-spacing and blur),
which the compositor plays without the page's thread. A pin holds every animation of the stab to those two properties.

**The game's stab (OR-2253).** At 1.9 s the studio's mark goes out; at 2.15 s the mage's figure comes up, 64 px high,
in the Atlas's five tones (a gradient through the figure's mask), and WESTERNESSE under it in white; held, and all of
it out to black at 3.9 s. The title keeps its sword-like glyph stack.

## Frame timings

Measured in headless Chromium on the lead's machine (WSL), the built site served over HTTP at 1280×800, `?ident`,
three runs each, a fresh browser profile (cold: no parsed texts kept, nothing cached) and the same profile reloaded
(warm). The page's thread by `requestAnimationFrame` and long tasks; the compositor's by the trace's DrawFrame events
over the stab's four seconds. Before: main at 0604ae81b; after: this branch. The script that measured is the builder's
own (not checked in); its numbers:

| | before, cold | after, cold | before, warm | after, warm |
|---|---|---|---|---|
| properties the stab animates | opacity, transform, background-position, padding, letter-spacing, filter | opacity, transform | the same | opacity, transform |
| the page's script read beneath it (one long task) | 0.62–0.72 s, from 0.2 s | 0.63–0.74 s, from 0.2 s | 0.32–0.42 s | 0.38–0.40 s |
| compositor frames drawn in the stab's 4 s | 161–168 | 217–218 | 171–174 | 220–221 |
| compositor frame gap, median / p95 | 16.7 / 17.3–18.2 ms | 16.7 / 17.5–18.7 ms | 16.7 / 17.1–20.5 ms | 16.7 / 17.3–19.0 ms |
| compositor gaps over 50 ms | 2–5, worst about 1 s | 2: about 0.1 s just after the first frame, and 0.3 s at 3.05 s | 1–2, worst about 1 s | the same two |
| the page's script read (from navigation) | 0.88–1.03 s | 1.05–1.16 s | 0.61–0.75 s | 0.67–0.79 s |
| the engine idle, the country drawn ahead | 14.4–14.7 s | 13.7–14.1 s | 10.8–13.0 s | 9.4–12.0 s |

The two gaps the compositor leaves after are not frames missed: at 3.05 s nothing moves (the game's stab whole and
held, before it goes to black), and a compositor draws nothing where nothing has changed; the first is the mark's own
first paint. The stab's moving parts are drawn at 16.7 ms throughout, the page's script running beneath them.

At a quarter of the speed (Chromium's CPU throttle ×4, two runs each), the script's long task grows to 2.5–2.7 s before
and 3.0–3.2 s after (the worker, begun at the first paint, now reads the engine beside it), and the compositor still
draws 210–218 frames in the four seconds after (167–179 before), its p95 17–19 ms (26–29 before). Begun at the first
paint, the engine is idle sooner warm (11.5–12.2 s after, 12.9–13.4 before) but later cold (16.8–18.2 s after,
15.9–16.6 before): on a slow processor the worker's reading of 20 MB contends with the page's own. OR-2255 owes the
measure on a real slow device and on Pages; the worker may yet be begun a little later there.

## Calls made, each a trade-off

- **The studio's name is KYR STUDIOS** (the owner's words), where it had been SEVENTH STAR; the others stay askable
  (`?studio=seventh-star`, `freehaven`, `seven-lamps`). The title's emblem, the upright and its star, is unchanged.
- **The stab is a second longer** (3.9 s against 2.8 s): two marks cannot share 2.8 s and each be read. Skip and Escape
  still end it at once, and it is played once a session. OR-1270 (the stab ending when the game is ready rather than by
  a clock) stays open: the owner's "we don't want to mess up the animation with pre-work" keeps it on its clock.
- **The console's facets are timed, not lit by the start-up's stages.** Lit by them, a start slower than the stab would
  show the console half lit, and the stab would be tied to work it must not wait on. Kept as a direction, OR-2254.
- **The worker is begun at the first paint,** so the engine's 20 MB come in beside the page's 5 MB from the first
  frame. On a slow connection the title might come later for it; not measured on a throttled network or on Pages
  (OR-2255).
- **Figures are SVG masks, not a stylesheet's mask.** A stylesheet's mask image is fetched as a cross-origin image, and
  a page opened from a file (the specs', a site saved to disk) is refused it: the figure was gone. An SVG `<mask>` over
  an `<image>` draws from a file and from Pages alike, in any ink (grey, white, the prism).
- **Only the card the hand or the keys are on is white.** The calling chosen before, come back to, is lit as the page
  comes back to it, and goes grey when another is considered: two white cards would say two things are chosen.
- **Two to a line,** at a desk and on a phone: four in a row would crowd the names in the menu column's width.

## Folded in after: the owner's evening play (OR-2225's creation side, OR-2227, OR-2228, OR-2256)

> Step 7 is still the forbidden one ("what did you do") that at this point I think we have to say _must_ be answered
> diegetically or not at all. We need to start condensing detail and thinking about conservation/compactifying where
> we can. This is maybe just the most obvious one.

> Annoyingly it's weirdly inconsistent with the other pages about whether it needs short or long press. We shouldn't
> vary it up within a segment, although we should use character creation flow as a way to _document_ all the
> different ways we ask you to commit (ie short press/single tap, long press, 'ultralong' press

> There should be one final celebratory 'ultralong' press for 3-5 seconds or so to finalize our character.

> Long-presses, if accepted, need to shift the row visibly into a 'committed' state … it's jarring to see the UI
> apparently "lose" the progress you've made holding the thing.

> The final page for selecting your character (title is just their name, only action is "set out") -- we use/abuse
> the menu action items to tell the current state of the character, rather than displaying the information as an
> instrument on the left. They should only even show real actions. We should in accordance with previous design
> feedback probably show a rail of stages/phases for complex actions like character creation (and maybe combat
> targeting). I get that the menu items are _links_ to the previous phases but phases need to be distinct from actions
> you're taking within those phases (menu items). I'm actually okay with them potentially if they were worded more
> nicely but currently they feel like a backwards form ("[value] [key]" for each one). But again ideally they go away;
> if the decision is set out or change something, let those be the two actions

**Built.** No drawn country asks what the life did before, nor its trade (making.json's `unasked`); a life is given its
calling's own trade, as setting out at once had given it. The steps are taken in order of their weight
(`Presses.weight`): how one presents, the one step a press takes, first ("Press one to choose it."); then every step a
hold takes, the first of them saying so; the first spells' row that learns them and the name are held now too (a spell
itself is still taken or let go at a press: choosing among many is not committing). Setting out is the long one,
`Presses.made`, 4 s: its fill crosses the row over the whole hold, and held to its end the row stays full and taken, a
light crosses it once, the name over the page comes forward and the rest goes quiet, and 0.9 s later the life sets out.
A hold taken anywhere in creation now keeps its fill whole and its row taken until the page moves on, or three seconds
pass with nothing come of it (`HeldPress` kept). A census pin holds the making's weights to never going back to a
lighter one, in the reference country, in any other drawn country and in a setting that narrows nothing, for each of
the four callings.

The last page's menu holds two acts: Set out (the long hold) and Change something, which asks which step to change,
each by its name with what it is now beside it, or to keep it as it is. The life made is a card beside the name, the
engine's portrait: the calling with its figure, the stars, the life before where one was drawn, what it carries. Every
step's page carries the making's stages as a rail over the question, where "Step n of m" had stood: a short mark for
each, lit where done, ivory where it stands, faint ahead, a done one a press back to it (and on from there, not
straight back to setting out). The stages are the engine's (`Stages`), written so that a fight's targeting can say its
own; nothing of that is built.

**Calls.** `unasked` is a setting's, as the four callings are, so the specs of a wide setting still ask the life
before. The terminal and cold play's page runner take setting out by a press and a second press (the armed fallback a
hold always has); the specs' driver holds a control as long as its own `--hold` says. OR-2225's menu-wide commit and
the engine's refusal of a repeat are another builder's; OR-2227 and OR-2228 are rows on the lead's branch, met here.

## What could not be checked here

- The stab on a real phone or iPad, and on Pages; and a hand's feel of the cards' hold on a touch screen (the specs
  drive the hold by the keys).
- The browser specs of the opening and of creation (opening-browser, studio-mark-browser, studio-first-frame-browser,
  composed-creation-browser, naming-browser): CI's nightly lane, not this machine's.
- The world gate and the slow suite after four callings everywhere: CI's whole lane.
