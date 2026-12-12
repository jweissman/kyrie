# The owner, 15 December, afternoon: Tethys unplayable, one company core for both worlds, the rail's grammar

Verbatim ("Just some things to think about, nothing urgent I think"):

> Tethys is effectively unplayable. Absolutely unclear how you can find a laser gun and a cave with monsters or enemy
> fortress; much less actually get a ship and start taking jobs, gathering crew and so on

> For what it's worth the core of Westernesse (safe-house with retinue; regiments of allies/entourage; close
> lieutenants/party members as 'staff' or officers) should actually play more or less the same. You should start with
> the basic ingredients you need to start a free company and a safe-house which you can grow into a barracks, a church,
> a grand estate etc. If you're an aristocrat you start _with_ an estate and a ton of resources; there should be a
> similar standing ladder for Tethys (drone, leave-behinder [exile from old earth], machine-minder [lowest order of
> nobility in the Imperium], first-mate [close to captaincy of an official fleet vessel], planetary governor [close to
> actual emperor/line of succession] -- again _this_ side should also play like Westernesse too (succession crisis for
> an overextended empire, a dark enemy rising etc). In any case Tethys is barely a functioning environment -- I was
> getting caught in circles, travelling between two places forever, not at all clear how to break out, earn
> resources, take jobs, explore, much less fly around the galaxy in the high mathematical age

> We really need to show what the lens is you're hovering over. There's a new one that's just the emblem for "magic"
> but it seems to be the "yourself" lens which -- I _guess_ makes sense (I'm playing a mage) but it would make much
> more sense for that to simply be a "magic" lens, to show your spellcasting everything; maybe it also ranks purple
> higher and could even explicitly simulate outcomes for all your spells/possible targets if you cast them in the
> current content to rank them. But in any case we should at least display what they _are_ in textual form. I always
> thought that was a good place for a tiny informational message (ie at rail line but to the left, we could try center
> or left-aligned text, although for lens labels it probably should just be attached to the rail itself on the right).
> Additionally the "back" button looks a bit strange; we shouldn't have _actions_ like that on the rail I think, but in
> particular it's absolutely _not_ a lens and doesn't belong to the right half of the rail. (Left-hand side of the
> rail -- lenses, always, which only ever filter actions and do not change world state -- the only way to change
> world state should be through menu action items; right rail -- diamond for hiding lenses, which again are the whole
> the left rail half; possibly a yourself link, map/compass/nav helper for your current scale. But ideally, in act I,
> until lvl 4-5, we can omit the rail entirely)

Rows: OR-8620 (Tethys circles between two places with no way out, defect), OR-8621 (Tethys plays as Westernesse does:
its own standing ladder, a ship, jobs, crew, the galaxy, an empire's succession and a dark enemy), OR-8622 (one company
core in both worlds: a free company and a safe-house from the start, grown into barracks, church or estate; an
aristocrat starts with an estate), OR-8623 (a lens says its name in words, by the rail), OR-8624 (Back is an act on the
rail's right half, where only the diamond, yourself and the map belong, defect), OR-8625 (a caster's lens is Magic:
every spell, ranked, its outcomes simulated), OR-8626 (no rail in act I, to level 4 or 5).

## Later: the menu's four, a specification, every lens out

> Buying comes logically before selling. But we may just want to split buy from sell entirely. Not everyone should
> buy everything. But look I'm still seeing routine violations of 'no more than four menu action items' -- it would be
> nice to make sure we're ratcheting that down on a typical long walk. Some are 'phantom' items that may not be
> formally menu action items ("More...", "Back...") and so may be quasiclever ways builders have tried to work around
> having the various constraints resolved; there may be genuine architectural puzzles or contradictions following from
> our rulings so perhaps those thought through more carefully -- it might be time for a simple specification for menu
> action items (this would be something like a crowning achievement of m22 if we can nail it down!). Basically --
> there should always be a 'back' capability if it exists, but it should just be the fourth menu item (unless you're
> using a lens, in which case it likely falls off due to not being weighted highly in that perspective). In any case
> we should do a lens audit -- is there a lens for people? Let's make sure we show all the possible lenses to start now
> and don't gate them, and go ahead and have the diamond out and ready. We can re-evaluate bringing them out later in
> the game but we need them in there for testing I think and they are pretty important to how we conceptualize this.
> Except they do make the screen almost intolerably busy so -- we should be thoughtful, hide them when we can, try to
> show just a mostly-transparent diamond that unfolds into the whole Rail when needed etc

Rows: OR-8627 (a specification of menu action items, and a ratchet on a long walk counting every row drawn past four,
phantom rows such as More… and Back… among them), OR-8628 (buying before selling, and buy and sell apart: not every
trader buys everything), OR-8629 (a lens audit: every lens there is shown from the start, ungated, a people lens among
them; the diamond out and mostly transparent, unfolding into the whole rail when wanted). OR-8629 holds OR-8626 back:
the rail is out from the start, folded to its diamond, for now.

## Later: the coins, and the gold disrupted

> Coin collecting is still several actions and brings you to forbidden 'non-resting scene page' to focus on the object
> (fine to focus on the object; it's good that the engine can do that but -- in this case picking up coins should be a
> single fast action with no focus needed; and in general focus shouldn't be a separate kind of path in the engine).
> But more worrying the Gold path was disrupted and led to a wandering kind of feeling, maybe you can help diagnose
> from crystal ball --

(The crystal ball: commit 96d2844c, seed talirawe, Ralf a human mage, a wanderer; at the adit under the fallen stones,
day 1, 9:13 p.m., turn 117; the last acts going in and out of the adit and up and down to the stones, with focus pages
between; the slowest act an attack on the oubliette's rats, 5,546 ms, 5,423 of it the engine.)

Found, headless on the same seed and life (scripts/gold-continuity, then a trace): the gold leads to Arannis's house,
the talk of the old woods, the fallen stones and down the stair, and there the company holds no aim at all: nothing is
gold at the deep's mouth. The stair is dark, and the four promoted rows go to lighting (a candle, the Light spell) and
the companion's talk; the way into the old workings falls below the four, beside six rows of spells to prepare.

Rows: OR-8630 (the gold ends at the deep's mouth: no aim leads on into the first dungeon), OR-8631 (scattered coins
gathered in one act at the room, no look or focus first), OR-8632 (a focus is no separate kind of path in the engine).
The darkness taking the four and the six spell rows are OR-8627's.

## Later: stray thoughts

> Just some stray thoughts -- please keep minding the fort and doing what you're doing to try to fix defects!
> - Maybe you should be able to review a replica of what your character sheet would be as your 'set off' instrument
> - For fights/combat we could organize menus hierarchically ("Magic > Abjuration > ...") so that it's not just huge
>   list; but maybe the principle applies more generally
> - It does strike me the whole engine is a big tree and you're just sitting on a decision-node somewhere. I do think
>   there's embarassing things we're doing perf-wise and that in general for smooth experimentation we need an action
>   in this system to take microsecs

Rows: OR-8633 (creation's setting out shows the character sheet as it will be, its instrument), OR-8634 (menus as a
tree: a fight's Magic › Abjuration › …, and the principle wherever a list would be long; menu-items.md's rules 8 and
9), OR-8635 (an act in microseconds: the engine as a tree of decisions, each step cheap, for smooth experiment).
