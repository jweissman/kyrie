# The encyclopedia as a design instrument: stray thoughts (the owner, 24 December)

Verbatim:

> Some stray thoughts about the encyclopedia (some of this may be more about data modeling too)
> - Classes need feats/xp details going up to lvl 20
> - Ancestries need more information. Maybe we should add a few more sections to each one. Also Xill should be an intelligent race (with extraplanar traits) but you can't set out as them atm
> - There are several pages that are largely empty that seem like opportunities for content (eg "entrance" pages like the bestiary)
> - I'm not sure the monster pages need to spell out the definitions of common spells; they can just cross-link. If there are truly unique abilities, fine -- spell them out. Otherwise just say their ability cast, how often they're able to cast the spell (at-will? once per long rest?) -- this should also free up space to discuss the creature, their habitat, behavior, society such as it etc.
> - Creatures have a "see also" section that lists their feats -- the section should just be called "Feats", not "See also" (but it can still have wiki links to the traits)
> - In general it does feel like creatures need more unique behavior/profile/abilities and just differentiation more broadly. Some of this will come with accurately implementing SRD but -- overall it would be nice to use the encyclopedia as a design instrument and hopefully these are some ideas that can help get us there

## Rows filed the same day

- OR-9720 (callings): a calling's page carries its progression to level 20, the experience and the feats or perks at each level, from the rules' own tables.
- OR-9721 (peoples): an ancestry's page grows sections (homeland, society, bearing, relations, names), read from the people's records.
- OR-9722 (peoples): the xill listed as an intelligent people with extraplanar traits, not only as a creature (reworded; see below).
- OR-9723 (the book): the entrance pages (the bestiary's and its kind) are near-empty: each gathers and invites.
- OR-9724 (creatures): a creature's common spells are cross-linked with how often it casts them (at will, a day, a rest), not defined on its page; only abilities truly its own are spelled out, and the room freed goes to habitat, behaviour and society.
- OR-9725 (creatures): the creature page's section listing its feats is headed "Feats", not "See also", its wikilinks kept.
- OR-9726 (creatures): creatures differ more: each kind's behaviour, profile and abilities made its own (with the SRD's accuracy), the encyclopedia read as the census of where they do not.

## The owner, later the same day: the xill, and darkness as fiction or simulation

Verbatim:

> I didn't mean you should be able to start as the Xill, just that they shouldn't be listed purely as monsters but as intelligent species. I think all starts are human atm. But that does raise a q: ie if you _did_ manage to pick a start with a perk that granted darkvision, how would the constrained "starting in the dark" oubliette flow actually work? Is the darkness fiction or sim? In general it would be nice to have an effort to move fiction into the sim, to make things inherently open to multiple solutions (eg "heat" could be from a torch, a spell, a potion, a device etc)

OR-9722 is reworded: the xill (and every intelligent kind filed only as a creature) listed among the peoples; no start as one.
Rows filed: OR-9740 (sight is not light), OR-9741 (fiction into the simulation: needs met by any means).

The lead's reading: the darkness is simulated. `benighted` (data/rules/core.kyr) holds where a company stands in an
unlit place with no capability of light, or in a lightless one; the oubliette's "you can see" is `not benighted(you)`,
and a light of any kind (a struck match, a spell, a lantern) lights the pit. A perk granting darkvision does not exist
yet: darkvision is only a spell's record, with no capability behind it. Were sight in the dark modelled as the light
capability, the oubliette would go wrong: Wenna answers a light ("Witchlight? Shade it.") and Morrow hears a light
down there, and a creature that sees in the dark sheds none. So sight and light must part before any darkvision.
