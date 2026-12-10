# The owner, 13 December (night): the rail, the lenses and the compass; the character sheet; four questions

Verbatim:

> More playtesting thoughts --
> > What if the diamond being open/closed changes whether you even see the atlas indicators in the UI, so you could
> > ignore gold for a moment if you want (which can be hard otherwise and may be part of wandering feeling)? By
> > extension, maybe the non-lens tools like the compass can highlight routes in dim gray if they're selected. Ideally
> > you should be able to set a POI for your compass to lead you to, but by default I was thinking it's just pointing
> > 'out of the current structure' although we don't want to trivialize mazes either). I'm also not sure what the 'key'
> > lens is supposed to indicate; I feel like we should at least display what sort of thing you're hovering over
> > ("places", "people"). But in general the rail needs to be less obtrusive, though we need to make sure things are
> > still easily clickable. However we could hide it until the user presses something that isn't a menu item. Lens
> > selections should persist across screens and actions; they are part of the HUD, not the particular scene.
> > The character page is such a mess still, once the encyclopedia work is at least meaningfully iterated on we should
> > try to gather some of the character sheet pages and start a slice there. The inventory in particular could use some
> > serious work. It's still not really a body plan. Also just to combat the profusion of boxes not everyone starts with
> > every slot -- maybe only nobles get cloak and charm; and trade their tool slot for the second ring slot? Only
> > literate characters need book; only mystic characters get books; only divine casters (for the most part) get focus
> > object. But I'd add more inventory boxes overall -- the psion will need an 'orbit' for buff stones that slowly orbit
> > their heads at a fixed distance. The interface needs to be drag and drop. The structure of the sheet more broadly
> > needs to reflect a series of columns that develop different aspects of the character: one is inventory; maybe one
> > is literally just stats, ie the srd six and then the supporting ones, and agree hp/ac/xp and saves fit here; then
> > skills; then abilities/spells; then feats/perks/flaws/etc; then legends/myths; then distinctions (achievements,
> > faction status etc). Some characters may only get some of these -- commoners only get inventory, stats, skills and
> > abilities. Anyway it would be good to review historical asks and items in the register around the character sheet
> > and try to perform a surgical strike and upgrade it significantly
>
> Other thoughts:
> - How are we doing with respect to the sprint tasks?
> - Have we made serious progress on performance yet?
> - Have we unblocked or at least derisked aspects of language evolution?
> - Are we close to platform/product separation? Are we at least not generating so much literal Kyr in the runtime
>   anymore?

## Rows

- OR-8535 (P2, direction): the diamond, closed, hides the Atlas indicators; wandering without gold is a choice.
- OR-8536 (P2, direction): the compass draws routes in dim grey when selected; a point of interest can be set; by
  default it points out of the current structure, never solving a maze.
- OR-8537 (P1, defect): the key lens says nothing of what it marks; a hover names the kind of thing ("places",
  "people").
- OR-8538 (P2, requirement): the rail unobtrusive: hidden until a press that is not a menu row, still easily pressed.
- OR-8539 (P1, defect): lens selections are lost between screens and acts; they are the HUD's, not the scene's.
- OR-8540 (P1, direction): the character sheet's surgical strike, after the encyclopedia's first iterations: columns
  that each develop an aspect (inventory; stats with HP, AC, XP and saves; skills; abilities and spells; feats, perks
  and flaws; legends and myths; distinctions), each standing given its own (a commoner: inventory, stats, skills and
  abilities), the register's sheet rows reviewed and gathered into it.
- OR-8541 (P1, requirement): the inventory a body plan, drag and drop; slots by standing and calling (nobles a cloak
  and a charm, and a second ring for the tool; a book for the literate, books for mystics; a focus for divine casters;
  the psion's orbit of stones), more slots overall.
