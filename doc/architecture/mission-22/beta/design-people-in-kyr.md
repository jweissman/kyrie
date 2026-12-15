# A people and a calling in Kyr (OR-8713)

The gap: a kind of person lives only in the catalog's JSON (data/catalog/ancestries.json, classes.json), read through
the installation (`Creatures.ancestry`, `Creatures.playable`, `Callings.of`). A campaign of its own cannot make a company of
its own people (the boundary's L1, test/small/boundary-leaks), Tethys cannot author its peoples, and gamma's ancestries
have no language.

## The surface: one Kyr declaration, the Perk's statements

A module declares a people as it declares a species (`Species hall_dog "the hall dog" like cave_hound.`): a head, then
a body of the statements a Mercy perk is written in (`Perk far_seeing "Far-seeing" … { Teach insight. Raise will saves
by 1. }`), each saying one thing a life of it is given:

```
People android "Android" playable from valley described "Made, not born." {
  Raise intelligence, constitution by 1. Lower charisma by 1.
  Grant humanoid, tough.
  Teach bite_and_blade.
  Take up commoner, warrior.
  Never necromancer.
}
```

- head: its id and name; `playable` (a life may be begun as one); `from` its homeland; `named as` its names' group
  (`hero`, unsaid); `described` its words.
- `Raise`/`Lower` a quality: its attributes. `Grant` the traits it is born with; `Teach` the techniques it is born
  knowing (a lizardfolk's Blade and bite); `Take up` the callings open to it; `Never` the ways shut to it.

It is World Kyr (Kyr.ohm), not Mercy, because a module writes it: Mercy's perks are the rules' file, read by the canon
once, and a module's own kinds are Kyr's (`Kind`, `Species`). The words are the perk's (Raise, Lower, Teach), so an
author learns one way of saying what a thing gives; the grammar rule is a people's own, since a perk's effects lower to
a trait and a people's to its record. One new concept, a people; no new verbs.

## What it lowers to: the catalog's own shape

The setting's vocabulary makes it (src/canon/local-catalog.ts, as `speciesKind` makes a species): an `Ancestry`, the
shape ancestries.json gives, each name it uses checked against the catalog (a trait, an ability, a calling, a quality, a
homeland), and `source: { kyr: true }`. Creation and the rules read it unchanged.

## How it joins its installation: the module's catalog, beside its species

Kyr's `KindsMade` gains a third family, `peoples`, beside `items` and `species`, and follows their path whole:
CatalogParser.declare → the vocabulary (`people`) → `module.catalog` → ModuleKinds.merge → the campaign's catalog
(CatalogContext, `ItemCatalog`). That catalog answers `ancestry(id)`: its own people, else the installation's. Its three
readers of a person's people, each already handed the campaign's catalog, ask it: the company's choices
(CompanyChoices.refused: a campaign of its own takes its own playable peoples), the making of a creature
(Content.created, Content.race) and its chassis (Creation.chassis). A people is campaign-scoped, as a species is: two
campaigns in one process each read their own; nothing is written into the process's installation.

The ~25 other readers of `Canon.ancestries` (a size, a hide, natural weapons, portraits, recruits) answer a people they
do not know as they answer a commoner of no people: medium, no hide, no natural weapons. Each joins when a world needs
it.

## A calling: the same form, a wider join

`Calling engineer "Engineer" like commoner { Raise intelligence by 1. Teach repair. }` lowers the same way, to a
`CharacterClass` made from the one it is `like` (a calling's record is wide: its hit die, arms, armour, slots; `like`
keeps the declaration short). Its join is wider: `Callings.of` is read at 43 sites in 20 files, most with no catalog in
hand (Spellcasting, Overlays, Advancement, TraitGrants). Two ways, the second preferred: thread the catalog to each; or
let a campaign's installation be the process's with its module's peoples and callings laid over (`Installed` already
scopes a campaign's operations to `campaign.installation`; an overlay made at assembly, keyed by the module's catalog so
the caches keyed by installation still hold). That overlay is the next slice; it would also retire the catalog route's
three readers above in favour of the ports.

## The catalog's own peoples in Kyr

The proof that the form is whole: the catalog's human written as a `People` lowers to ancestries.json's record (its
words and provenance aside, the encyclopedia's), and a life made of it is the life made of the JSON's, byte for byte.
Moving the catalog's peoples into Kyr files read by the canon (as perks.mercy is read by PerkForms) is then a data move,
the JSON keeping their prose until the encyclopedia reads it from Kyr too.
