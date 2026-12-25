# The encyclopedia as a design exercise, and the content pipeline (the owner, 17 December, evening)

The owner: "You may want to restart/recheck things; it seems pretty quiet. But I thought it could be good to continue
using the encyclopedia as a design exercise. Just a few random thoughts:" Verbatim:

> Why not a modal hover on wikilinks within the encyclopedia? (This is after all an interaction design element we want in the main app flow)
> PHB "Lives and Skills": profession names are not aligned with glyphs (and professions need a lot more specialization/differentiation); something busted about text beneath "SKILLS" header, it describes a specific rule relating to Mathematics perk but this should be the global skill table?
> Almost anything that _can_ be a wikilink should be. "Quenya" reference under Elves? Link to Tongues page for Quenya.
> The two-column layout I think is close to "correct" but it has some drawbacks. To keep things together we run two-column in little "cells" but sometimes that leads to huge gaping white space
> Overall it feels like content push is desperately needed but also _cleanup and organization_; things feel very chaotic to me and some of this might be alleviated by housecleaning and `data` folder reorg, and other authorability changes -- maybe ultimately the encyclopedia itself can take you to the line it's referencing so you can edit it and hot-reload (we need to think of ways to shorten the inner-loop here if we can and give me a rope-works so that I can help you help me!)

> Other thoughts on encyclopedia overall:
> - I keep having this thought: the parchment should itself become a theme for the Kyr player; there's some fourth experience we should imagine for it (Westernesse, Mono; Tethys, Spec; Cosmoplite, "untheme"; [something], Parchment) and the encyclopedia should be projected from the data in the present sim; so Tethys should have an encyclopedia of its own, and present it using its own components
> - If we need to find more outlets for paintings, it would be nice to use them in the encyclopedia if we don't have any role in the game itself for them (transformed to the monochrome palette or however we do image treatment for the library)
> - The Tarot cards should be listed in the DMG; we should build out the cartomancer and connect it with the Tarot and the Deck of Multiplicity, and show how the deck can be built once you have 12 cards
> - In general it would be great to have more content describing what a given section describes or includes
> - At least some small % of our exit gate criteria should be "completeness": complete use of paintings, backgrounds; but this is more an overall content pipeline question. We really should find some way to visualize and understand what our bottlenecks are inloading content. Perhaps we've structurally or procedurally blocked ourselves from content, which may be right (to basically hold on new content or features except as dictated by fixing defects and improving architecture for the moment, since the changes needed become easier if the platform is more mature, which hopefully brings the gates closer etc)
> - More of an open question it would be good to discuss: what do you make of our cold play scores, and how can we improve them?

## Rows filed the same day

- OR-9990 (the book, requirement, P2): a wikilink hovered (or held, by touch) shows its entry in a small modal, the same
  interaction the play's own words will use.
- OR-9991 (buglist, P2): the PHB's Lives and Skills: professions misaligned with their glyphs; the text under SKILLS is
  one perk's rule (Mathematics), not the skills' table.
- OR-9992 (the book, requirement, P2): everything that can be a wikilink is one, found by a census (a tongue named under
  a people, Quenya, links to Tongues).
- OR-9993 (the book, requirement, P2): the two-column cells leave gaping white space; a layout that keeps things
  together without the gaps.
- OR-9994 (author feedback, direction, P1): from an entry to the line it is read from, edited and reloaded at once: the
  owner's rope-works for the inner loop of authoring.
- OR-9995 (the book, direction, P2): the parchment a fourth theme of the player, a fourth experience; each world's
  encyclopedia projected from its own simulation and drawn by its own client (Tethys's own).
- OR-9996 (the book, requirement, P2): paintings the game gives no role shown in the encyclopedia, treated as the
  library's plates are.
- OR-9997 (the book, requirement, P2): the tarot listed in the DMG; the cartomancer built out and joined to the tarot
  and the Deck of Multiplicity, and how a deck is made once twelve cards are held.
- OR-9998 (the book, requirement, P2): every section says what it holds and what it is for.
- OR-9999 (testing, direction, P1): completeness in the exit (paintings, backgrounds used) and the content pipeline's
  bottlenecks seen: where content waits, read from the pipelines (item-pipeline's stages and their kin).
