# The callings' emblems are cut in the wrong order: the owner, 9 December (morning)

**The owner, 9 December (morning)**, verbatim:

````text
So -- just for clarity. You may have mislabelled the `assets/emblems/classes.png` -- they follow the same same as the normal class portraits for ancestries. So fighter, mage, priest, thief, bard, ranger, mystic, commoner, aristocrat. You've given the mystic the commoner's emblem, and the priest the mystic's somehow
````

**The owner, a moment later**, verbatim:

````text
Oh, I see -- the mystic actually isn't in our class list! I guess thinking the monk/mystic should maybe just be the same class. Unarmed fighter, with psychic augmentation eventually as a possible feat track
````

**Decided (the lead as creative director, 9 December):** the monk and the mystic are one calling: the monk, by its SRD
rules (unarmed, a quick step), drawn by the sheet's seventh emblem (the beads and lotus), which the owner reads as the
mystic's. The mind's arts become a feat track the monk may take later (a wanted scenario), not a calling. The reference
country's creation offers five callings: warrior, mage, thief, monk, ranger. The mystic's rules stay installable for
other countries; nothing of it is deleted until the feat track takes them up.

**Filed (the lead, 9 December):** data/origins/making.json's `emblems.cells` read the sheet's eighth cell (the pack,
staff and lantern: the commoner's) as the mystic's. The sheet's order is the class portraits': warrior, mage, cleric;
thief, bard, ranger; mystic (the monk), commoner, aristocrat. The cells are corrected and cut again, held by a spec that
names each cell (glint-1214).
