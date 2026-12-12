# Canon behind the setting's ports (platform separation, stage 3)

A design note, 28 November, the one [platform-separation.md](platform-separation.md) asks of every port: what the
runtime asks, what a setting answers, and how a second setting answers it. It covers the three ports the generic
layers' reads of `Canon` fall into, and records the first cut, the rule constants.

`Canon` (src/canon/canon.ts) is the Westernesse fantasy domain's catalog. The runtime and the player read it directly
as an ambient service locator: they reach for the domain where they should be given one. The remedy follows the root
blocker's two rulings:

- **Classify before replacing.** Every read is classified by the owner it is meant to have before any is moved.
- **Small ports owned by the lower layer.** The runtime declares what it asks; the fantasy rules answer it; another
  setting answers with its own or omits it. Replacing `Canon.x` with `context.canon.x` would keep the problem under
  another name, so each port asks only what its readers read, typed, never the catalog whole.

## The census

`bun scripts/canon-ports.ts` counts every `Canon.` read in the generic layers. These are the runtime and the player of
scripts/layers.ts: campaign, rules, ports and the engine's root files; session, presentation, ui, frame, narrative
and creation. Each read is classed by the member it names. `test/small/canon-ports` holds each class's count, kept in
[ratchets.json](../../../../ratchets.json), to fall. It also fails on a read of a member no class names, so a new member is
classified before it lands.

| Port | Members | 28 Nov, before | After the first cut | Where |
|---|---|---|---|---|
| Rule constants | `rules` | 26 | **0** | campaign 12, root 7, rules 5, presentation 1, ui 1 |
| Resolution | `resolve`, `isSpecies`, `isDevice`, `isAncestry`, `isBody`, `soul` | 35 | 35 | root 15, ui 6, presentation 5, rules 4, creation 2, narrative 2, campaign 1 |
| Character ontology | `ancestries`, `classes`, `backgrounds`, `traits`, `skills`, `abilities`, `conditions` | 60 | 60 | presentation 28, creation 13, ui 8, campaign 4, root 4, rules 3 |
| The fantasy rules' own | `creature`, `species`, `catalogued`, `defended`, `variations`, `temperament`, `habitats`, `materials`, `coins`, `coinScale`, `wonders`, `domains` | 26 | 26 | root 20, narrative 2, and one each in campaign, presentation, rules and ui |
| In all | | 147 | 121 | |

The lead's estimate of the same day was about 143. The difference is the narrative layer's four reads, which it had
left out, and `soul`, counted here as resolution.

The fourth row is not a port of this stage. Its members are the later groups of the third review's order: bodies and
creatures, then materials and the economy (currency an installed capability, the allotment's pounds its second
consumer), then wonders and belief. They are counted so that they are seen, and so that a new one is not added.

## 1. The rule constants (done)

**What the runtime asks.** The numbers and named ids its mechanics turn on, and nothing else of the vocabulary:

- what kinds of harm the domain's effects deal (`damageTypes`), and which of them a blow's armour and guard read as
  physical (`physicalDamage`);
- what an effect may give (`resources`: gold, experience, slots);
- each kind of save by the quality it is made with (`saveKinds`), and how often one may be made against a kind
  (`saveLimit`);
- a fight's numbers (`combat`):
  - the death save, a trigger's save and turns, system shock;
  - a summoner's hold, the spells a day of one with no calling (`castings`);
  - the odds of getting away by failed tries (`flee`), a bare hand (`fist`);
  - the recoveries that are a night's (`recharge`), the tags and tellings of defenses, the areas of spells;
  - and the ids the rules name: the slain condition, raising, the two rests, being drained;
- the advancement table: experience by level, and what defeating a body, a people's member or anyone else is worth.

**The port.** `src/ports/rule-constants.ts` declares `RuleConstantsDomain` and the reader `RuleConstants`. It is a
part of the campaign-scoped installation (`InstalledDomain.ruleConstants`, src/ports/installed.ts), not of the
process-wide `SettingPort`: the third review's ruling, that the ports' lifetime comes before their number, puts every
new port on the installation in scope. Asked of an installation that brings none, it fails plainly by name
("allotment installs no ruleConstants"), as the conditions port does.

**What the fantasy rules answer.** `FantasyRules.ruleConstants` is `Canon.rules`, the canon's vocabulary
(data/catalog/vocabulary.json), typed now as the port's domain plus what the canon reads of it itself (the
attributes, the elements, the procedures). It is the same object, so nothing in play can differ: every number the
runtime read before, it reads now from the same place, by another door.

**The cut.**
- The 26 reads were re-pointed: field use, consequences, creature facts, the field resolver, daily uses, advancement,
  a fixed stat block, level drain, flight, summoning, effects, the mechanics' text and the telling of defenses.
- `Content.rules`, an alias of `Canon.rules` with 13 readers (tactics, kind defenses, effects, the combat model, the
  character sheet, the mechanics' text, the Orsino registry), was deleted, its readers on the port.
- The layer lint's wrong-way edges fell from 71 to 62: nine files of campaign, rules and ui no longer import the
  canon at all (runtime → setting 47 → 39, player → setting 24 → 23).
- src/ports is now placed in the runtime by the layer lint (it had been on no layer and so unchecked). It adds no
  edge.

The setting's own readers (the handbook, the registry, the page's flight odds, three authoring tools) still read
`Canon.rules`: they are the setting or its clients, and may.

**How Tethys answers it.** Tethys installs its own rules domain (direction-2026-11-26-tethys.md: advanced technology,
no callings, no SRD). Its constants are its own, through the same port:
- kinds of harm: kinetic, thermal, ionising, and kinetic alone what plating turns;
- resources: credits, command points, experience;
- saves: a crew member's checks against a system's failure, by the quality each is made with;
- a fight's numbers: breaking off by a jump drive's spool in place of fleeing, and a ship's own figures for a hold of
  drones;
- the named ids: a member lost in place of slain, a refit at a station as the night's recovery;
- an advancement table by missions flown.

The port's own spec (test/small/rule-constants-port) installs such a domain beside the fantasy rules: its odds of
breaking off, its castings and its word for a member worn down answer the runtime's rules within its scope, and the
canon's answer is untouched after.

**How the allotment society answers it.** It installs none. It has no fight and no harm, its money is the campaign's
currency (pounds), and the kernel's talk, checks and votes read no rule constant. Today it plays within the fantasy
rules' installation as every campaign without its own does, so nothing in it changes. The port makes the dependency
visible where it was hidden: a civic domain that installs only the kernel fails by name at the first fight number it
is asked for, never silently with the canon's.

**A finding for the kernel.** Three of the reads are not a fight's numbers at all, though the vocabulary keeps them
under `combat`:
- the slain condition's id, read by every death (Consequences.slay, the field's tending of the fallen, what would help
  someone);
- the two rests' procedures;
- the nights a use comes back on.

Death is the kernel's (BOF-25: "`dead` being the engine's"), and so is a night's rest. The domain should name only
the condition that carries them, and the kernel should own what they are. That is the overlay work of
installed-domain.md (the dead as an overlay on a stable identity), not this port's.

## 2. Resolution (next)

**What the runtime asks.**
- **An id's canonical form in its family:** `Canon.resolve(family, id)`, an old or alternative name for a calling,
  a condition, an ability, a trait, an item or a species. 22 reads, a calling's the most of them (8).
- **What kind of thing an id is:** a person of a people (`isAncestry`), a creature's body (`isSpecies`), a device
  that fights without being a creature (`isDevice`), either (`isBody`), and a spirit with a pronoun (`soul`). 13 reads,
  in the fight engine, the screen and the voice.

**The port, as it should be cut.** These are two capabilities, not one, and neither is a new grab-bag:

- **Aliases belong to each family's own port.** The conditions port already has `resolve?` and
  `Conditions.resolve`. The abilities, traits and callings ports take the same optional `resolve`, an id that needs no
  resolving being canonical already. The items' and species' aliases go to the catalog (below). The generic layers'
  reads by family: classes 8, conditions 5, traits 4, species 3, abilities 1, items 1. Of them, the five conditions'
  reads can move today with no new port at all.
- **What kind of body an id is belongs to the campaign's catalog.** `ItemCatalog` (campaign-scoped, holding the
  module's own kinds) already answers `isSpecies` and `isBody`, falling back to `Canon` for the catalog's kinds. The
  runtime asks the catalog in scope. The fallback becomes a small `BodiesDomain` on the installation (`kind(id):
  'person' | 'creature' | 'device' | undefined`, and `soul`), which the fantasy rules answer from ancestries, species
  and devices. Readers that hold no catalog (the voice, the screen) are given one; they do not reach for Canon.

**How Tethys answers it.** No aliases: its ids are its own, so it gives no `resolve`. Its bodies are its own kinds: a
ship and a drone are devices, its crew persons, a stowaway organism a creature. Its `soul` is never asked, since
nothing of it is a spirit.

**How the allotment society answers it.** No aliases, and bodies only of persons. It declares its own people
(BX-01's L1, still pinned: a campaign's own kinds of people), and until then answers "human" as a person through the
fantasy rules it plays within. Its proof is that a person who is no catalog ancestry is a person.

**Acceptance (OR-2241).** Resolution's count at zero in the generic layers; every family's aliases resolved by its
own port; the kind of a body asked of the catalog in scope; the allotment society's own people resolved as persons
with no canon in its installation.

## 3. The character ontology (after)

**What the runtime and the player ask.** What a character is made of, for the rules and for the sheet:
- a people: its name, whether it is playable, what it adds (ancestries: 12);
- a calling: hit die, saves, spells, its kit (classes: 9);
- a past (backgrounds: 6);
- traits and perks (10), skills by the quality each rests on (9), abilities (9) and conditions by their name and
  description (5).

Of the 60 reads, 28 are presentation's (the character sheet, the company preview, the mechanics' text), 13 are
creation's, 8 the screen's.

**The ports, as they should be cut.** Four of the seven families already have their port (src/ports: conditions,
abilities, traits, callings), each a `one(id)` and a `table()` on the installation. Two moves remain:

- **Re-point to the ports that exist.** 33 of the 60 reads (classes, traits, abilities and conditions) need no new
  port, only their readers moved.
- **Three small ports for the families that have none:** peoples (ancestries), pasts (backgrounds) and skills, each the
  same shape and each optional. Optional matters here as nowhere else: the kernel needs a playable actor, not a
  fantasy character sheet ("creation is an installed capability"). A person with no people, no calling and no past is
  a whole person to the kernel.
- **Creation's 13 reads are not the runtime's.** Creation's rules are the fantasy-rules domain's own (the
  classification's "fantasy mechanics, and the creation rules"). Creation becomes an installed capability, its steps
  asked of the installation, and the player's creation flow asks it rather than the canon.
- **Presentation's 28 are words.** Names and descriptions of the families go through the families' ports where the
  rule is read, and through the setting's presentation resources (src/ports/presentation-resources.ts) where only the
  word is: a skill's name on the sheet is a term, not a rule.

**How Tethys answers it.**
- **Peoples:** none, or one. A life with one people asks nothing (the core's creation already does this: OR-2090).
- **Callings:** stations (helm, gunnery, engineering, medicine), the crew's roles whose configuration matters.
- **Traits:** the durable upgrades and feats bought by command points.
- **Skills:** its own (astrogation, systems, negotiation), each on a quality of its own.
- **Abilities:** the ship's and the crew's acts (a broadside, a scan, a patch under fire).
- **Conditions:** overlays on the ship (becalmed, a fouled hull: installed-domain.md's minimal domain).
- **Pasts:** service records.

The same ports carry them, and the player draws them through the same frame, so Tethys plays through the same
universal player and still feels like a different game.

**How the allotment society answers it.** With almost nothing, which is its value as a proof:
- no calling (today a commoner of the catalog's: CompanyChoices.refused's half-repair of L1);
- no abilities (BX-02: the catalog's abilities come only with the care package, none on the kernel);
- no conditions;
- one skill at most (talking a committee round);
- its own people, or none.

Every reader must then take an absent family as "nothing of that kind", never as a failure, wherever the kernel's
play (talk, checks, votes, money) reaches it.

**Acceptance (OR-2242).** The ontology's count at zero in the generic layers; the three missing families on ports
of their own; creation asking an installed creation capability; the allotment society making its plot-holder with
no calling, no ancestry of the catalog's and no abilities, alternating with a Westernesse life in one process
(test/boundary-coexist) as before.

## 4. The fantasy rules' own: the bestiary (15 December)

The first group of the fourth row, bodies and creatures, is a port of its own: `BestiaryDomain` (src/ports/bestiary.ts)
on the installation, beside the bodies' port, answered by `FantasyRules.bestiary` from the canon. It asks a body's
record (`creature`), the bestiary's own kinds (`catalogued`), a kind's `temperament`, the kinds of country
(`habitats`), and the base kinds and their variations (`species`, `variations`, read where a blow's riders are
validated). Summoning, the item catalog, the content's validation, the voice's context and the mechanics' text ask
it; an installation that brings no bestiary is refused by name (test/small/bestiary-port, where a made-up bestiary
answers Summoning.habitat within its scope and the canon's is untouched after).

It took 14 of the row's 17 reads (root 11, narrative 2, presentation 1), and the mechanics' text's edge to the
canon. The row's 3 left are materials and the economy's: `materials` (the creature's and the item catalog's) and
`domains` (the campaign's items), the next group, with currency an installed capability.

## 5. The fantasy rules' own: materials and belief (15 December)

The row's last three reads are two small ports on the installation, beside the bestiary's: `MaterialsDomain`
(src/ports/materials.ts: a material by its id, read where a creature's inventory is validated and where a weapon of a
material passes a guard) and `BeliefDomain` (src/ports/belief.ts: a faith's domain by its id, read where a shrine
blesses). `FantasyRules.materials` and `FantasyRules.belief` answer from the canon; an installation that brings
neither is refused by name (test/small/materials-belief-port, where a made-up forge's moonsteel passes silver's guard
within its own scope). The fantasy rules' own row is 3 -> 0, and the edges of the creature, the item catalog and the
campaign's items to the canon are gone (layers 32 -> 29). The coins and the wonders, which the row's class still
names, have no generic read left. The other reads of materials and domains are the setting's own (the registry's Kyr
links, a region's faith), where the canon is theirs to read.

## The order, and what each deletes

1. **The rule constants:** done here (OR-2240). It deleted 26 Canon reads, `Content.rules` and nine wrong-way edges.
2. **Resolution:** the conditions' five aliases first (no new port), then the other families' `resolve`, then the
   catalog's bodies (OR-2241). It deletes `Canon.resolve` and `Canon.is*` from the generic layers.
3. **The ontology:** the 33 reads onto the existing ports, then peoples, pasts and skills, then creation as an
   installed capability (OR-2242). It deletes the most player → setting edges: creation's entries, first spells, the
   company preview, the character sheet.
4. **The fantasy rules' own:** bodies and creatures, then materials, coins and wonders, by the third review's order,
   into gamma where they block neither the supported loop nor the two domains' proof.

Each lands alone, writes its counts back to ratchets.json and the layers baseline, and changes
nothing in play: every world and game the same, by the golden walk's traces and the census specs.
