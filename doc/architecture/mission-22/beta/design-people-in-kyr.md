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

```
Calling engineer "Engineer" like commoner playable described "Keeps the station's machines alive." {
  Raise intelligence by 1.
  Teach take_high_ground.
  At level 2 Teach dig_in.
}
```

It lowers the same way (LocalKinds.calling), to a `CharacterClass` made from the one it is `like`: a calling's record
is wide (its hit die, arms, armour, proficiencies, slots, spellcasting), and `like` keeps the declaration short. Its
own: `Raise`/`Lower` laid over the qualities it is like; `Teach` added to its techniques; `At level n Teach` a feature
at that level, after those it is like. `playable` and `described` are its own, never inherited; nor is the
encyclopedia's prose of the one it is like. A people may `Take up` a calling its module declared before it.

### Its join: the campaign's own installation (chosen over the catalog in hand)

`Callings.of` is read at 43 sites in 20 files, most with no catalog in hand (Spellcasting, Overlays, Advancement,
TraitGrants, creation's chassis, the company's choices). Two ways:

- (b) the catalog in hand, as the people slice did: thread the campaign's catalog to each of the 43, and to their
  callers. Every new reader must remember to; one that forgets reads the process's callings and silently misses the
  campaign's.
- (a) **chosen:** a campaign runs within an installation of its own, the process's with its modules' callings laid over
  (src/campaign/own-installation.ts). `Callings` is a port, so every reader of it reads the campaign's own with no change
  to any of them. A campaign already acts within `campaign.installation` (OR-520): its constructor, its commands, its
  frames (ScreenModel.build), its installs. What changed is only which installation that is, and four places that ran
  outside it now run within it: the company's choices at assembly (CampaignAssembly.country), the
  constructor's making of the company, the assembly's settling, and a kept country's fork.

Campaign isolation holds by construction. Nothing is written into the process's installation: the overlay is a new
frozen object, `{ ...base, id, callings }`. It is made once for a base and the callings laid over it (by their records
as written, in the caches' registry: memo-census gains nothing), and held by the campaign for its catalog, so a
campaign asks again for nothing but a comparison, its forks and restores run within the same object, and what is kept by
the installation (a WeakMap over it) is kept for it as for any other. Every
part but its callings is the base's own object, so the caches kept by a part (HarmTriggers by the creatures domain,
composed things by the catalog domain) hold across both. A campaign with no callings of its own runs within the
process's installation itself, as before: nothing is made, and the lookup is one property read. Two catalogs
declaring the same calling differently are each read within their own (test/small/calling-in-kyr).
test/small/installed-alternating and harm-triggers-installed stay green; day3's installed-caches finds no new
process-wide Map.

The start's cost, measured (a Tiny start of the Tethys fixture, own, horizon belongings; twelve starts a process, the
first cold, the median of the last ten warm). On a quiet machine: before, warm median 57-64 ms (three processes); after,
the fixture declaring its engineer, 50-53 ms with a warrior, 45-49 ms with an engineer. Interleaved with the base
branch under a load of 11: base 105-120 ms, after 91-94 ms with a warrior, 86-107 ms with an engineer. No slower within
the noise. About 75 lines of the change are the join; the rest is the form.

What it leaves:

- A calling declared by a module installed after the first is read from when that module is in; a company chosen in
  that same module cannot yet take it up (its choices are checked within the installation it was installed in). The
  company is the first module's in every world so far.
- Creation's pages (the cards before a life begins) are drawn from the setting's catalog before any module is read;
  a module's own callings and peoples are not offered there yet. A campaign of its own takes them by its company's
  choices, as the Tethys fixture does.
- The people slice's three catalog readers (CatalogContext.ancestry) stay; moving them onto the ports means laying the
  campaign's peoples over the creatures domain as well, which would make its object the campaign's (separating the
  caches kept by it, HarmTriggers among them, per campaign with peoples). The next slice, measured.

## The catalog's own peoples in Kyr

The proof that the form is whole: the catalog's human written as a `People` lowers to ancestries.json's record (its
words and provenance aside, the encyclopedia's), and a life made of it is the life made of the JSON's, byte for byte.
Moving the catalog's peoples into Kyr files read by the canon (as perks.mercy is read by PerkForms) is then a data move,
the JSON keeping their prose until the encyclopedia reads it from Kyr too.
