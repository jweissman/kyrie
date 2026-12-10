# The owner, 13 December (afternoon): 1920x1440 sheets, the nightly badge, the language track's end, an external design review, and the journey's timing

Verbatim:

> A few thoughts
> - Can we add 1920x1440 to the contact sheets nightly job, at least for key pages?
> - The badge for nightly status seems to have fallen off the readme somehow, could we replace that?
> - It would be nice to really this architecture/language track to the ground. Have we finished uplifting to script
>   language? Have we removed all generated Kyr from the runtime?
>
> Grain of salt since external review but here are some design thoughts --

The external review, as the owner passed it on (its own words, a reviewer's, read with a grain of salt):

> Overall, the aesthetic is highly cohesive. You have captured a very specific, brooding, and atmospheric tone.
> However, as you move from static mockups to a playable game, you will need to address issues of **visual hierarchy,
> contrast, and interactive affordances** (making it obvious what can be clicked).
>
> ### Main Menus & System
> - 01 title / 25 title-kept / 26 new-game-kept: the UI elements (like "Continue," "Options," "Load") are floating in a
>   vast void. The contrast is very low. Make the primary action slightly larger or use a brighter accent color. The
>   input fields for text in 02 begin are almost invisible against the black; use a slightly lighter grey background
>   for the input box.
> - 03 options / 24 paused: the sliders in 03 options are tiny and hard to grab. In 24 paused, the menu items are
>   stacked with very little padding. Increase the track/thumb size; add vertical spacing and a clear hover/selected
>   state.
>
> ### Character Creation (05 through 18)
> - 05 first / 06 you / 07 yourpage / 08 you-paged: the progress dots are a great touch. The text boxes at the bottom
>   of 07 and 08 are massive, yet the text within them is tiny and top-aligned. Center the text vertically or reduce the
>   height of the box; increase the font size.
> - 09 sign / 10 sign-read: the empty box needs a stronger affordance (a subtle dashed border or faint instructional
>   text).
> - 11 standing / 12 calling: the icons on 12 calling feel a bit floaty. Consider putting each icon inside a defined
>   card so the clickable area is clearly defined.
> - 13 specialty / 14 learn / 15 perk: these lists are very dense. The contrast between the dark grey text and the
>   black background is too low. Lighten the secondary text; add line-height; bold the names.
> - 16 card: the card is just a large empty rectangle with brackets. Add a placeholder texture, a watermark, or a
>   decorative border.
> - 18 ready: the "Begin the story" button blends entirely into the background. It needs to be highly prominent.
>
> ### Narrative, Exploration & Dialogue
> - 19 opening / 27 opening: the text box feels like a standard web modal layered on top. The "Begin" button is pushed
>   to the far right, and the "Back" button is on the left. Add a subtle gradient fade; group the navigation buttons.
> - 22 story / 23 notes: the scrollbar on the right side of 22 story is incredibly thin. Widen it. In 23 notes, the
>   header needs a larger font size or different color.
> - 28 talk / 29 talk:reply: the dialogue choices at the bottom of 29 look like plain body text. Give them a distinct
>   visual container and a hover state.
> - 33 / 34 / 35 talk portraits: the portraits cut off very abruptly at the bottom, and look like highly detailed,
>   realistic digital paintings, which slightly clashes with the minimalist, typographic UI. Add a gradient fade
>   (mask) at the bottom; consider a filter (posterize or canvas texture).
>
> ### Encyclopedia & Handbooks
> - 04 / 39 / 40: the grid layout in 04 is excellent. In 39 and 40 the text is centered. Left-align all body text.
> - 41 / 42 / 43 handbooks: the light parchment mode is a brilliant immersive touch. Full justification creates
>   "rivers"; switch to flush left. The page numbers and navigation arrows at the bottom are too small.
>
> ### Combat & Dice Rolls
> - 36 fight / 37 fight-end / 45 fight: the combat UI is tucked entirely into a tiny box in the bottom right corner.
>   Scale it up; the enemy health bars and action icons need to be much larger and more central. The text in 45 fight
>   is tiny.
> - 44 roll / 46 turn: the modifiers ("Banes +1, Boons +2") are hard to parse quickly. Use color coding: Banes a stark
>   red and Boons a vibrant green. In 46 turn, the action text is lost in the vast black space; bring the action
>   buttons closer to the center or make them larger.
>
> ### Final Technical Takeaway
> Your typography choices (serif for lore, sans-serif for UI) are excellent. The main thing holding this design back is
> **contrast**. Dark grey text on a black background looks very moody in a mockup, but on a bright monitor or a Steam
> Deck screen, it will be unreadable. Bump up the brightness of your secondary text.

> Here's some guidance on the journey timing metrics --
>
> I think we need to distinguish player-facing latency from the computational economy of the underlying simulation.
>
> I agree that a journey leg taking 17 ms rather than 5 ms is unlikely to be particularly perceptible to the player.
> However, player perception is not the primary motivation behind my interest in this target.
>
> Eventually, I want substantial numbers of autonomous adventuring parties, institutions, strategic adversaries and
> armies pursuing independent undertakings across a planetary world. I also want to be able to evaluate alternative
> strategies through fast speculative execution.
>
> We cannot necessarily afford to spend tens of milliseconds moving a single piece in that context. Even 5 ms may be
> substantially too expensive for the underlying operation.
>
> My intuition is that, against a warm world, most of the elementary transactions associated with journeying should be
> executable on a microsecond scale. Evaluation should be as pure and local as practical, with a relatively
> inexpensive authoritative commit.
>
> I would therefore like to understand exactly what OR-8432 measures before deciding whether to rebase it.
>
> Please distinguish:
>
> - The underlying movement calculation and state transaction.
> - The evaluation of applicable rules.
> - Journey scheduling and interruption detection.
> - Advancement of other world processes.
> - Derived reads, projection and player-facing consequences.
>
> Can we benchmark the underlying movement transaction independently of the complete journey leg? Can we advance an
> autonomous party without exercising the player-facing interaction machinery?
>
> I am also interested in whether the cost of movement scales with the size of the world, and whether we can cheaply
> advance large numbers of independent journey commitments without repeatedly running unrelated world machinery.
>
> Perhaps the existing benchmark is measuring a perfectly legitimate composite operation, in which case it may be
> reasonable to revise its target. But if so, I would like separate benchmarks for elementary transactions, headless
> execution, world advancement and player-facing turns.
>
> The longer-term ambition is not merely to achieve imperceptible interaction latency. It is to establish a runtime
> capable of substantial historical simulation and speculative execution.
>
> You need not embark immediately on a deep journey redesign. Continue with the more productive existing work, but
> please preserve this distinction in our performance planning and establish measurements that allow us to reason about
> the architectural problem.
>
> I would rather retire or redefine a misleading metric than lower our underlying computational ambitions to
> accommodate the present implementation.

## Rows

- OR-8441 (P2, requirement): the contact sheets at 1920x1440 in the nightly, for the key pages.
- OR-8442 (P2, defect): the README's nightly status badge restored.
- OR-8443 (P1, requirement): the journey's cost measured apart (OR-8432 reframed): elementary movement transaction,
  rule evaluation, scheduling and interruption, other world processes, derived reads and player-facing consequences;
  a headless autonomous party advanced without the interaction machinery; scaling with the world's size; many
  journey commitments advanced at once.
- OR-8444 (P1, requirement): the external review's contrast note checked on the contact sheets: secondary text
  brightened where it falls under AA, held by the contrast ratchet.
- OR-8445 (P2, requirement): the external review's affordance notes, each read against the current pages and the
  standing rulings, the ones that hold built, the ones the rulings refuse answered with why (see the triage below).

## Triage of the external review (the lead, 13 December)

The review read an older set of sheets (parchment handbooks, a sliders page, a fight in a corner box), and some of its
fixes run against standing rulings. Read against the rulings:

- **Refused by ruling:** words in a hue (Banes red, Boons green: "words never in a hue", colour belongs to indicators,
  AGENTS.md); a bright filled call to action ("No lights behind the title or creation"; the title has no hero
  wordmark); parchment praised (Westernesse is dark glass throughout since 6 December); a box around each calling's
  icon (nothing drawn as a row outside the four, OR-8367).
- **Already done since those sheets:** handbooks and encyclopedia off parchment; the fight's field layout (OR-8024,
  OR-8306) fills its frame; dialogue rows are the one row grammar with a hover; creation's notes made brief (OR-8371).
- **Worth taking (OR-8444, OR-8445):** secondary text contrast measured on today's sheets at 1920 as well; centered
  body text anywhere left-aligned; justified text flush left; the portrait's bottom edge faded into its ground; the
  name field's affordance in creation; the story page's scroll thumb.
