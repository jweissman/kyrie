# The sword opens the arenas, and the map asks the world what is on its shelves (the owner, 31 December, evening)

> Okay, I still think we could spike out the _territory_ within the app -- ie go ahead and add a sword icon, and just make it an arena selector/inspector for now. It's a good opportunity to think about the map as an instrument anyway (ie something where you can hover/outline most objects and rooms and see a card with details) -- it's sort of interesting, for 'meaningless' items that cartographer generates (ie a bookshelf) there's an opportunity to pass _back_ to Deem/world assembler and _ask_ for the generation of a collection of books or items to fill the container, ie cartography could enrich the world back in different ways, or at the very least ask the world side to provide details/history for incidental items it creates (and then the world engine can choose whether or not to integrate those items in any deeper way). In any case maybe just worth considering how all this slots together

A little later:

> I think it's especially important to be able to _zoom in_ and out of the map smoothly so maybe worth going ahead and working that out here too! Even if we're not ready for mage we could put a commoner in there for now with no actions and just start figuring out motion/interaction design

Looking at the great hall with its outlines:

> Can you make the hall even more grand, maybe have three of the current main square side by side, with a huge tree in the center one with really intricate branching (maybe the top/leaves go partially transparent when you're beneath them?)

Walking about the hall:

> Maybe we could make the passage connect to other wings of the castle? Slowly start opening it up?

Having walked about it for a while:

> The left-right movement anim seems 2x as fast as it should be; the others look more or less okay but the human figure could be refined a bit (it would be interesting to explore variations in clothing, letting them breathe slightly, articulating the rigging a _bit_ more precisely etc). We don't need to show the huge `Hall of the last king` bottom-left detail all the time; although taht is a good space to maybe put info about the character, although we can keep it simple for now. It might be fun to put some _very simple_ npcs around and test basic integration with a simple Kyrie interaction but -- we can just play with the sandbox for awhile too

And then:

> Even if we don't integrate with real Kyrie scenes _immediately_ it seems like the survival/cartographer engine might have enough context on its own to handle `e` to interact (or just show flavor text/description of an item if no interaction -- but eg pressing `e` at the passage item should transport you to where the passage goes, but so should just walking over it) and pressing ` ` to deal damage. Incidentally that would be the reason to highlight mundane objects -- to show their hp and make them part of some crazy ragdoll physics magic-orb bullet hell

Of the figure's run, twice mended, and of what comes next:

> Left/right is marginally better maybe but it still looks a little strange; maybe he's too pitched forward (or not enough, it's kind of hard to tell what's off really here). But it's probably fine for now. Maybe we could go ahead and get interact/strike functions going and put some little rats in there with him; or else make a dungeon he can descend into etc

## The lead's reading

Ruled on in DR-686. The rows, in the order they are worked: OR-14119 (the sword and the arenas), OR-14140 (each thing drawn has a
name and an outline), OR-14141 (what a shelf holds is asked of the world).
The hall and its tree are the next arena of OR-14116.
The wings are OR-14143, one at a time, the library first.
The figure and the people are OR-14144; using, striking and what flies are OR-14145.
The rats are OR-14145's, and the dungeon is OR-14147.
