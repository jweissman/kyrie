# The emblem language (the owner, 29 November)

The owner drew nine emblem sheets for the encyclopedia and asked that they show up more generally. They are checked
in at `assets/emblems/` (2 December, byte for byte). Each sheet is 1254×1254, a 3×3 grid read in reading order.

## The owner's words

> "I added some more emblems for the encyclopedia (though it would be nice if they could show up more generally) —
> items i, which has major categories the wonders could be organized around (shield, mail, cloak, wand, jewel, amulet,
> mask, diadem, crown) and items ii (belt, ring, mantle, bracers, gloves, boots, helm, necklace, charm) which extends
> it; weapons (sword, staff, axe, bow, trident, flail, mace, hammer, katana); mundane (jar, talons, focus-stone, censer,
> book, scroll, shirt, shoes, overcoat); wonders (bone armor, dark crystal, oil lamp, dragon-helm, black armor, light
> crystal (ward-stone), wizarding ring, jeweled torc, inner-light crystal (way-stone)) — more like item illustrations,
> should be on a unique item per world. It would be nice if there were multiple legendary items for each category
> here (and all used their emblems); but at least there should be one thing for each. Except for the wonders ofc
> since those are intentionally singular"

> "Added another set of mundane things to emblems. The idea here is manifold, hopefully. Add them as category
> headers/markers to encyclopedia. Use them as a more general pattern and category language to simplify interfaces.
> General rules I think would be as follows: Emblems should always represent a category of object. They are close to
> monochrome and can be added to text whenever that category itself is explicitly mentioned. Classes, monster and item
> types, even overall elements of the ontology (Plane, Animal) have emblems and can be referred to by emblem when that
> would simplify, ie to have a short title line "[animal-emblem] Dragon". They can be used in body text because they
> should already be similar to existing encyclopedia parchment color"

## The sheets, in reading order

| Sheet | The nine |
|---|---|
| items i.png | shield, mail, cloak, wand, jewel, amulet, mask, diadem, crown |
| items ii.png | belt, ring, mantle, bracers, gloves, boots, helm, necklace, charm |
| weapons.png | sword, staff, axe, bow, trident, flail, mace, hammer, katana |
| mundane.png | jar, talons, focus-stone, censer, book, scroll, shirt, shoes, overcoat |
| mundane-ii.png | fish, key, bread, coin purse, book (open), candle, mortar and pestle, ale tankard, basket of apples |
| wonders.png | bone armour, dark crystal, oil lamp, dragon-helm, black armour, light crystal (ward-stone), wizarding ring, jeweled torc, inner-light crystal (way-stone) |
| classes.png, monsters.png, ontology.png | the callings, the monster orders, the ontology's top level (Plane, Wonder, God, Magic, Perk, Calling, Life, Animal, Plant) |

Some of mundane-ii answer the five resources (the purse for gold; the fish and bread for meat) and the town's services
(the ale for the inn, the mortar for the herb-wife). Map them where they fit.

## The rules

1. **An emblem always stands for a category, never one thing.** The categories are the ontology's top level, the
   callings, the monster orders, and the item, weapon and mundane kinds. A unique thing (a wonder of wonders.png) has an
   illustration, cut as a plate for its entry, not an emblem.
2. **Near-monochrome ink:** the encyclopedia's parchment ink on paper, or its inverse on the dark. It sits in body text
   without a hue and is never an Atlas colour (the colour grammar). It is a mark, not a control.
3. **Inline wherever its category is explicitly named:** a heading, a title line, body text, a row's label, an entry's
   kind line. It may stand for the category's word where that simplifies: "[animal] Dragon" for "Animal: Dragon".
4. **One registry:** each category's id maps to its emblem, and the engine names a thing's category. Each client draws
   it: mono and the encyclopedia as inline ink at text size, the Spectrum in its own cell glyphs, the typewriter client
   as a word, never an image. Today's line glyphs (data/paintings/emblems.json) are the same registry; where both
   exist, the owner's drawing wins wherever there is room for it.
5. **The encyclopedia first:** the emblems are its category headers and markers, on every section and entry, with the
   groups' emblems on its contents and the entry page's cards. Then the pack, a store's wares and a thing's own page.
   Then everywhere else a category is named.
6. **Legendary items, several per category, at least one each** (the 18 item kinds, the 9 weapons, the mundane kinds
   where a legend fits), each with its category's emblem: catalog entries with their own powers, met in play by a proof
   slice, never placed by hand (rolled on Deem's treasure tables, rare, deep or by story).
7. **The nine wonders are singular:** one per world, placed by the world's generation keyed by stable identity, its
   history told, its illustration its plate; a world never holds two alike.

The rows: OR-7170 to OR-7175 in doc/features/II-world/lore.feature.
