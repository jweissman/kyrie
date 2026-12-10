# The owner, 13 December (night): coins, rest, combat, the sheet's quasi-rows, the Options page

Verbatim:

> - Tiny branch from SRD -- some minor fixes for spell durations: codex/2026-12-10-srd-spell-duration
>
> > Scattered coins: why is collecting them not a single action? Why do you go to this item focus page that should be
> > forbidden since it's not the resting scene?
> > Healing: it is impossible to find a bed or a place to rest, much less a way to setup a safehouse
> > Combat: still on the very of incomprehensibly boring and terminally dull. I think we may have to railroad the
> > character to lvl 3 or so very quickly so we can crank the challenge without completely crushing magic users. But
> > maybe better to be slow and lethal to maintain broader OSR posture (dangerous but understandable/work-around-able
> > conflicts)
> > Character sheet: seeing lots of sneaky uses of quasi-menu action items but -- again it's forbidden. Menu action
> > items are on every page, embedded by the page template frame; there are no other interactive items, they are never
> > hidden by a page fold/scroll (as a component I mean; individual items may in some rare cases be scrolled, ie if
> > there are a ridiculous number of options)
> > Options page: it's miserable on mono (but worse in spectrum); this page needs a complete rethink. I'm not even sure
> > why it's so miserable but it does not work and is deeply unpleasant. In mono: we should not mix icons into the
> > label of a menu action item which should be forbidden by our design system (and ideally an error in some preprod
> > build so at least one quick browser walk can encounter it and fail). In spec we definitely need to just see all
> > options at once. And in general we don't need to say "Westernesse" everywhere and on every page. (Spec also doesn't
> > need two rows at the top for a header; just one is fine -- and ideally we'd elide it entirely; and it seems like it
> > would work much better if the bottom menu wasn't _quite_ so firmly fixed to the bottom -- maybe floating just a bit.
> > But I'm also seeing _way_ more than four menu options in Spec in particular which again really violates a basic
> > principle)

## Rows

- OR-8542 (P1, defect): scattered coins are not gathered in one act; their taking opens the item focus page, which is
  forbidden outside the resting scene (with OR-8133).
- OR-8543 (P1, defect): no bed or place to rest can be found, and no way to set up a safehouse.
- OR-8544 (P1, direction): combat is still dull. The lead's call is below.
- OR-8545 (P0, defect): the character sheet draws quasi-menu rows of its own. Menu rows are the frame's alone, on
  every page, never under a fold.
- OR-8546 (P1, defect): the Options page is miserable on mono and worse on the Spectrum; it is rethought whole.
- OR-8547 (P1, defect): an icon mixed into a menu row's label. Forbidden by the design system, and an error in a
  pre-production build that a quick browser walk meets and fails on.
- OR-8548 (P1, defect): the Spectrum's Options shows more than four rows and pages them; all its options are seen at
  once, as one list, its header one line or none, the menu floating a little above the bottom.
- OR-8549 (P2, defect): "Westernesse" said on every page; the product's identity small and once (the title's rule).

## The lead's calls

- **Combat (OR-8544): slow and lethal, the OSR posture**, not a rush to level 3. Danger that is understandable and
  can be worked around: fights the player can read before they join (the forecast), choose against (parley, flight,
  a bout), and win by a plan (the knots of the oubliette), not by grinding.
  - Dullness is fixed in the fight's grammar and its stakes, not its numbers: OR-8489 (the active fight on a clock,
    the hero in hand, automations) is the change, after the fast combat simulation (OR-8477).
  - Magic users are kept alive by their companions and by choosing their fights, not by levels.
- **Menu rows (OR-8545, OR-8547):** a design-system check in the page, with a pre-production error mode the browser
  walk turns on. A row drawn outside the frame's menu, or a label holding a glyph, fails the walk.
