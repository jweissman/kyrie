# The owner's ask: the tarot cards' treatment, and the character page (10 December, night)

Verbatim:

> Maybe a fun thing for a background agent to do would be setting up a 'card treatment' pipeline for the tarot cards
> (currently we don't even bring over the image at all, which would be fine as as a start; but it would be nice to at
> least have a black-bordered rounded edge kind of treatment, or slight 3-d motion design etc). Also the character sheet
> redesign really needs to happen soon, and the encyclopedia too. But the character page is galling and I sort of
> suspect one of the central problems with the app, since anything meaningful in the system about your character should
> show up here and almost nothing there is helpful. There's no body plan for inventory management, stats are completely
> hidden or abstracted; it's not a build plan, you don't get a sense for how this character fits into a world. We need
> more specific starting gear; scribes need quills for instance. We need a much clearer idea of 'sections' that maybe
> more advanced characters have more slots in; and maybe they're configurable (so you can put a spellbook there and have
> it's spells available to you; you can have your class-totem there and mark it as 'abilities' and have your
> specials/at-wills and any class feature things there; you can add a tarot card and have a certain set of
> spells/abilities -- you can also _put_ the tarot card _into_ an existing slot and have it become an ability or spell
> etc; other groups here are perks/feats; "legends" or super-perks related to achievements; distinctions maybe as faction
> or relation paragon status; diplomacy in its aspect of faction sense in general could go here too)

## The call (lead)

- The card treatment goes to a background builder now (OR-8188): the card's image brought to the page, a black border
  and rounded corners, a slight motion on tilt or hover that never moves a row or words (the no-flash and still-diamond
  rulings hold), a contact sheet at 1280 and 390.
- The character page is the character's home (OR-8189), designed before it is built: a design document first, with the
  engine's sheet as its one source (OR-6304) and the census of what the rules make that the sheet hides (OR-6300) as its
  floor. Its sections: the body (what is worn and carried, where, by a body plan), the qualities and what they make (the
  numbers shown, not abstracted), the build (level, path, what each next level could give), slots that hold things and
  make them do (a spellbook's spells, a calling's totem's abilities, a tarot card's gifts, or a card set into a slot to
  become an ability or a spell), perks and feats, legends, distinctions (standing with factions and people), and where
  the character stands in the world. More slots as the character grows. OR-1977 ("the character page needs to be made
  again") folds into it. It meets the casters' spellbook (OR-8181) in its spellbook slot.
- Specific starting gear by calling and profession (OR-8178): a scribe's quills and ink, each read by something.
- The encyclopedia's redesign stays with its rows (OR-8149, OR-8152).

## The owner's follow-up (verbatim)

> We should use the old masters paintings for the tarot cards; many are aligned with arcana or function well as cards

The call: a card's face is its old master's painting (data/arcana/faces.json already pairs the twenty-two major arcana
with paintings of the corpus), cropped to the card inside the treatment; the five black cards keep the owner's pixel
art. Passed to the card builder (cards-1219).

## The owner's second follow-up (verbatim)

> Maybe go a little deeper and do another scan of the old masters paintings. Some are beautiful and would be nice. It
> would be neat to have a special interaction you can do to 'zoom' into a tarot card and get a full-screen version of
> the painting. But in any case eg `autumn` should be tarot card here. They should give you permanent bonuses just for
> carrying them

The scan (lead, 11 December): of the corpus's 1,322 portraits nearly all are already some calling's or person's
likeness, so a card reuses a painting under a new role, as the major arcana do. By their names and then by eye, the
allegories that read at once as cards: **Spring** (the procession on the stair), **Summer** (the harvest goddess
with the lion and the sickle), **Autumn** (the ravine in gold, a figure carried off through it), with Winter already
the owner's black card, the four seasons; **Faith** (watering the lilies), **Hope** (at the sea wall); **Time** (the
half-skeleton vanitas). Held for a second set, with gifts other than a quality: Dawn, the Dream, the Siren, the Muse.
Not cards: Prudence (a king's portrait), the Sibyl (a lady's).

The call: the seven as lesser arcana (OR-8179): carried, a quality +1, worn in the charm slot +2, as every card is
(Spring charisma, Summer strength, Autumn dexterity, Faith wisdom, Hope constitution, Time intelligence); found, never
bought, rolled on the reference dungeon's and the woods' treasure tables; their faces cropped from their paintings as
faces.json's are. The zoom to the whole painting goes to the card builder (OR-8188).

## The owner's third and fourth follow-ups (verbatim, 11 December)

> I'm not sure you should find that many cards in the world. I feel like they should be pretty rare, and linked to
> quest progress, although perhaps not always.

> Maybe if you collect 11 cards with different names, a mage can craft a deck of multiplicity from them. It would be
> neat to have a cartomancer perk that starts with one; that's kind of my vision of the perks, ie fast-tracks to
> different build starts that can help test different things. To some extent that's the idea with aristocrat (ie have
> enough money to test buying anything)

The calls (lead):
- Rare: the lesser arcana are not rolled, save Autumn alone in the grand tier; Hope is given by Lambert's brother
  brought up from the deep, Time by Garrick Thorne owning the truth; Spring, Summer and Faith are not dealt until a
  quest gives each (OR-8179 stays open until they are).
- The deck of multiplicity (OR-8194): a mage holding eleven cards of different names may make the deck from them (the
  cards spent). The item exists already as Orsino's (item:deck_of_multiplicity), represented and not executable: its
  use is to be made playable as one proof slice.
- The cartomancer perk (OR-8195): a build start that begins with the deck, as the aristocrat begins with the coin to
  buy anything. The background exists (background:cartomancer, the PHB's backgrounds of learning).
- Perks as fast-tracks to build starts, each one a way to test a part of the game from the start: a standing direction
  for the perk map (OR-8195 its first case).
