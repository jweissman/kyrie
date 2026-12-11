# The owner, 14 December (late morning): the lookbook as minimal working examples

Verbatim:

> Not something to interrupt your flow over but -- it would be nice to think about the lookbook, since it's probably
> the closest we'll come to MWEs for anything; and it would be nice to have MWEs to remember each mission by, ie maybe
> this mission adds MWE component specs for overall page template with menu action items -- ideally 'working' and able
> to move between several pages -- as well as the character page but perhaps with a special focus on the inventory
> system, which it would be nice to be able to test extensively in isolation as well. Over time we should also build up
> a whole design system with foundations and atoms and so on all the way to whole pay layouts but we can start
> top-down with a few seeds (global page template and inventory components). Again the idea is -- these should feel
> like game MWEs less than a lookbook for a webapp, and we shouldn't indulge in components for their own sake (we
> should in any case have a very small number of them) but it would be interesting to be able to make certain
> interaction-design tests very cheap (I really would like us to nail the inventory!) --More generally it does seem
> like it helps us gain leverage, encourages a clear vocabulary to refer to things etc

## What became of it

- **The page, working (OR-8571):** the lookbook already plays one fixed Kyr fragment through the engine's own host to
  make its rows (OR-543, `bin/kyrie lookbook`). The MWE plays such a fragment live: the one page frame and its menu,
  in the browser, moving between the place, a second place, a talk and the character page. This mission's MWE is kept
  under its name, and each mission after keeps its own.
- **The inventory, alone (OR-8572):** the character page's inventory on a fixture company, the place where the body
  plan (OR-8541) is designed and proven, with interaction specs cheap enough to run on every push.
- **The design system (a note on OR-543):** grown top-down from these two seeds, foundations to whole pages, with as
  few components as the game needs and the vocabulary they give us.
