# Institutions, careers and the war: a continuation architecture

*29 November 2026. A design study and implementation sketch. It does not commission a new engine, a complete
historical campaign, or a universal simulation of politics. It starts from what Kyr, Deem, the assembly ledger and the
corpus already prove: one authored institution, existing offices, generated casts, deterministic placement, portable
situations, durable facts and sagas that select episodes.*

## The aim

A player should be able to meet an institution as more than a named person at a counter:

- a guild has offices, apprentices, rules, rivals, stocks, dues, quarrels and a way of admitting or expelling a member;
- a spy network has cells, cut-outs, collectors, dead drops, compromised stations and incompatible aims inside it;
- a mystery cult has rites, initiations, forbidden knowledge, a public mask and a private doctrine;
- a trade association has market power, members who disagree, a resource it protects and a cost imposed on outsiders;
- an army, chapter, court or conspiracy can lose an office-holder without becoming a different institution.

The first mission remains local and legible. A lie, a saved worker, a stolen book, a broken route or a changed roll of
members has visible consequences. Only some institutions extend into a regional network, and only a very few into a
civilization or a plane-spanning conflict.

A useful progression is:

```text
one incident
→ one local office or lieutenant
→ a cell, lodge, hall, chapter or company
→ a regional institution with several offices
→ a coalition, polity or clandestine network
→ a strategic conflict
→ a crossing or plane whose laws express the conflict
```

This is not a mandatory quest ladder. Each rung is an invitation earned by contact, evidence, membership, a deed or a
claim. An adventure may end at any rung.

## What already exists

The repository is closer to this than the surface suggests.

| Piece | Existing proof | Reuse |
| --- | --- | --- |
| Institution-shaped situation | `data/situations/fellowship/` and `test/fellowship.test.ts` | A Deem-drawn guild, garrison or chapter with four halls, generated officers and a missing reply |
| Role and export binding | `module.json`, `module-exports.ts`, `role-requirements.ts` | A module can import places and actors and export a relation or participant |
| Generated people | `story-casts.ts`, `cast.ts`, `module-assembly.ts` | Authored role declarations are filled from deterministic generated casting while keeping provenance |
| Reusable world kits | `data/kits/`, `src/world/compose/` | Slots are selected from the assembly ledger; proposals are drawn by context; a placement is refused when its world cannot support it |
| Existing-person ledger | `Ledger.people()` | The assembler already records people, where they dwell and what craft they practise |
| Recurrent situations | `data/scenarios/fellowship.scenario.json` | One institution can be installed in a generated world and heard through tavern, road and market channels |
| Story shapes and sagas | `direction-2026-11-28-story-shapes.md`, `direction-2026-11-28-sagas.md` | Threads, beats, situations and a very few sagas can carry a persistent institutional arc |
| Consequential world events | `befell`, canon events, receipts, `Direction...causal-world` | A distant institution may affect another adventure through a public event, never a hidden shared flag |
| Long campaign | `data/adventures/tallow/long-*`, `direction-2026-11-27-the-long-campaign.md` | Local supply, a courier, a road guard, the Ferryman and a wider war already interoperate across authored modules |
| Profession families | `data/catalog/backgrounds.json` | Fourteen life kinds carry skills, gear, questions, contact channels and relationship language |
| Callings | `data/catalog/classes.json` | Six playable callings already open distinct acts and acquire level features |
| Arcana | `data/arcana/faces.json`, `data/rules/arcana.kyr` | Twenty-two stable trumps, three proved as physical cards, a carry/learn/graft/bond progression frame |
| Atlas colours | `data/rules/atlas.mercy` | Five opportunity meanings: aim/gold, payoff/green, knowledge/blue, danger/red, wonder/violet |
| Institutional feature pin | `test/the-long-man-company.test.ts` | Internal splits already prove that helping one office can shut out another |

The missing part is not a faction engine. It is the ability to ask assembly for a person or office as it can already ask
for a place:

```text
existing person who fits this office
  → bind and preserve their history
  → else generate the office and a person from Deem
  → commit both to the assembly ledger
  → stage the institution
```

## The smallest institutional contract

### Identity

An institution is an entity whose identity survives a changed name, lost head, split chapter or moved hall. Its ordinary
state is represented by facts already used elsewhere:

```kyr
Institution order "the Guild of Reed-Cutters".
Office head in order.
Member person in order.
Chapter hall belongsTo order.
Claim order over river.
Intent order seeks securityFor order.
Rival order opposes otherOrder.
```

These are a sketch of World Kyr declarations, not implemented syntax. They should lower to ordinary relations rather
than introduce a second state machine.

Minimum semantics:

| Thing | Retained fields |
| --- | --- |
| **Institution** | stable id, public name, kind, founding event or provenance, seat, procedure, traditions, current offices, claims, resources, rivals |
| **Office** | institution, role, holder, obligations, powers, appointment rule, vacancy, succession |
| **Membership** | person, institution, chapter, rank, duties, standing, joined/left, sponsor, testimony |
| **Chapter or cell** | parent institution, place, leader, members, secrecy, means, local aim, compromised state |
| **Intention** | desired condition, ground, means, urgency, constraints, wake conditions, last action |
| **Relation to another body** | ally, rival, supplier, patron, subordinate, host, competitor, infiltrated, claimed, at war |

An institution never owns private copies of possession, wounds, travel, knowledge or time. It reads and writes the same
facts and ordinary actions as a company.

### Offices and people in the assembly ledger

`Ledger.people()` now knows a person's craft and dwelling. Extend its person projection with facts that a kit can query:

```text
practises(person, profession)
dwells(person, settlement)
office(person, office, institution)
memberOf(person, institution)
chapterOf(person, chapter)
station(person, station)
knowsOf(person, institution)
serves(person, patron)
claimant(person, thing)
```

A binder can then prefer the following in order:

1. an exact authored binding fixed by the scenario;
2. an existing person who already holds the office or practises the needed craft;
3. an existing person who fits by capability, motive, dwelling and schedule;
4. a generated person bound to the needed office;
5. refusal, if the institution's need cannot be met honestly.

The world must be able to explain why a generated person appeared. They are placed for good; they do not disappear when
the episode ends.

A first proof should bind an existing `tinker`, `priest`, `merchant`, `guard` or `innkeeper` to a fellowship before it
generates a new actor. A spec should show the same authored conflict twice: once with a town's existing guild master,
once with a generated master where the world has none.

### One ask from Kyr to Deem

A compact author declaration can be shaped like this:

```kyr
Need institution guild at town
  offices master, treasurer, apprentice
  needs hall, craft, dues, internalRival
  prefer existing profession tinkerer
  fill missing by Deem
  expose member, office, dues, regard, rival.
```

This is an author-facing sketch. The implementation can lower it to a kit manifest and a situation request:

```json
{
  "institution": {
    "kind": "guild",
    "scope": "settlement",
    "roles": {
      "master": { "reuse": "practises(?master, theCraft)", "min": 1, "max": 1 },
      "treasurer": { "reuse": "station(?treasurer, trade)", "generate": true },
      "apprentice": { "reuse": "memberOfHousehold", "generate": true },
      "rival": { "relation": "rivalOf(?rival, ?master)", "optional": true }
    },
    "resources": ["hall", "craft", "dues"],
    "conflict": "internalSplit",
    "exports": ["member", "officer", "claim", "regard"]
  }
}
```

Kyr keeps the meaning and the player-facing acts. Deem supplies what is missing: office-holder names, biographies,
temperaments, one local cause, a rival's pressure and a seeded distribution of recruits. It does not decide the
institution's outcome.

### A kit for an institution

The existing fellowship is the first proof. Generalize its shape without templating prose:

| Kit part | Owns |
| --- | --- |
| `institution.roles` | head, treasurer, keeper, recorder, warden, apprentice, rival, dependent, claimant |
| `institution.resources` | hall, roll, tally, stock, seal, shrine, archive, safehouse, route, notice-board |
| `institution.procedures` | admission, dues, tribute, vote, succession, audit, expulsion, silence, summoning |
| `institution.causes` | proud independence, sold trust, dead officer, injury, infiltration, debt, vacancy, reform |
| `institution.outcomes` | restored, split, captured, dispersed, reformed, vacant, transferred, exposed |
| `institution.exports` | membership, offices, claims, routes, rumours, standing, witnesses, named enemies |

The installing adventure keeps every consequential sentence. A guild of bell-founders and a cult of the Old Light may
use the same office and succession topology, but their words stay their own.

## Institutional behaviour

A collection of people becomes interesting through actions it can take, remember and refuse. Build every substantial
institution from at least three behaviours:

1. **one routine that keeps it alive**: a roll, craft, watch, tithe, sermon, shipment, inspection or card game;
2. **one pressure from above or below**: a demand from a patron, a refusal from a member, a hungry dependent;
3. **one internal split**: rival offices, a reformer and a traditionalist, a profitable compromise and a dangerous duty;
4. **one external rival or claim**: another guild, a state office, a house, a cult, a market, a road;
5. **one material remnant**: a roll, seal, route, warehouse, rite, tool, badge or document that can move between people.

An institution should never be represented by regard alone. Regard is pressure; membership, office, custody, procedure,
resources and memory are state.

### Rolling up lieutenants

A spy ring or slaving chain should not be a list of bosses to kill. Each lieutenant is a small institution or office:

| Lieutenant | Questions | Player leverage | What survives |
| --- | --- | --- | --- |
| recruiter | who do they persuade, and with what promise? | witness, mark, family, payment route | recruits may leave, testify or remain |
| broker | what is bought, moved or disguised? | debt, stock, licence, rival buyer | a route or market changes owner |
| quartermaster | who feeds and equips the network? | supply, transport, shortage, corruption | one resource becomes scarce or available |
| captain | who carries people, messages or goods? | safe crossing, mutiny, route, family | a crew, vessel or passage survives |
| keeper | who holds records, hostages or safehouses? | custody, rite, seal, knowledge | records or captives change hands |
| magistrate | what lawful cover protects the work? | office, public evidence, career | the office remains or is vacated |
| patron | what larger claim funds the chain? | scandal, succession, coalition, need | a claim enters or leaves the strategic war |

The roll-up occurs when a lieutenant's custody, testimony, route or claim identifies the next office. It is not unlocked
by a quest counter. A wrong lead, compromised witness or deliberate decoy can still change what is known.

## A worked institutional saga: from Saltgrave to the Sixty-Sixth Web

This is a proposal, not canon. It shows how a local adventure can open a larger war without becoming a compulsory main
quest.

### The local opening: The Chain Below Saltgrave

Use *Thrume*'s Saltgrave, Tallow's smuggling routes, the Wrong Boat's Trust, Quittance's Offices and the Book of Faces'
identity traffic as different views of one commodity: people moved under names that do not belong to them.

A company finds a sleeper missing from a Saltgrave dream-house. The immediate question is not “where is the Dark Lord?”
It is which of three local bodies can tell:

- the Salt Office's clerk, who insists the sleeper completed a contract;
- the Tallymen, who carried a crate labelled bell-metal on the Calx road;
- the Founders' Exchange factor, who paid in advance for twelve hands and a master craftsman.

Four consequences are possible: free the local victims, buy the route, expose the office or turn the network's identity
system against it. One lieutenant can be recruited or lost. A survivor can know only a coin-mark, a bell-note or a
passage in a language the player has not learned.

### The roll-up: the Brass Chain

The next institutional tier contains:

- the **Salt Office's examiner**, a sincere clerk whose procedure launders capture into contract;
- the **Calx broker**, who buys transport from independent smugglers;
- the **River-Mistress**, a captain with a genuine grievance against both offices and the chain;
- the **Keeper of Faces**, who assigns a dead identity to every captive;
- the **patron in the Ash**, who believes conquered roads require a labour reserve.

The player does not need to defeat all five. Testimony from one, control of another and a route owned by a third can
collapse the network. Each institution continues after it loses a lieutenant. The Brass Chain can split, reform, sell
one branch, or become a lawful coalition employer with the same material means and a different stated purpose.

### Strategic scale: the Empire of Light and the Lord Below

The Chain's profits and captives enter an existing strategic question:

- one coalition claims that repaired roads, lamps, gates and paid garrisons prevent predation, and demands grain, labour
  and obedience in return;
- another power breaks those controls, turns a road guard into a toll, and offers local chiefs protection against the
  coalition;
- a third field, the guilds, houses, chapters and towns, can supply, resist or bargain with either side without agreeing
  that either deserves obedience.

The Light must remain capable of coercion. The Dark Lord must remain capable of feeding soldiers, granting freedom and
keeping a bargain. Their distinction is operational and doctrinal, not a private goodness score.

The campaign reads their actions through world events:

```text
roadGuardInstalled
routeTaken
officeVacated
cellExposed
shipmentDiverted
treatyBroken
hostageFreed
keeperDefected
planeGateOpened
```

Different adventures can contribute facts without sharing private flags. A company that never learns the larger cause
still sees the local quartermaster, closed road or changed market.

### Plane scale: the Sixty-Sixth Web

The final institution need not be “the final boss.” It is a polity whose labour, memory and command system are strange:

- each web-road is administered by a house of spider-brokers;
- captives are counted as future dreams rather than bodies;
- a lieutenant's rank is the number of false names under which they have carried out an order;
- the Queen is a sovereign office that several demon bodies may hold at once;
- the Sixty-Sixth Door is a legal boundary: beyond it, a name from the upper world has no owner unless witnessed by
  someone who crossed.

The capstone is not simply hunting a spider queen. It asks which institution the player has built enough trust, evidence,
resources and routes to survive or replace. Possible outcomes include breaking one queen, freeing a named population,
installing a rival claimant, changing the counting law, cutting the route, or returning as the new accredited envoy of
the Chain's survivors.

## Institutional quest shapes

These are recomposable story forms, not universal prose.

### The office roll

A missing or corrupt office-holder makes one procedure fail.

1. Witness the procedure working badly.
2. Discover the cause: vacancy, capture, split, bribery or fear.
3. Roll up to the appointing body or the person who controls the resource.
4. Choose a successor, restore the office, abolish it or change its procedure.
5. Live with the result in a later queue, price, route or claim.

**Uses:** fellowship keeper, reeve, bell-warden, guild master, priest, customs examiner.

### The hostile recruitment

Two institutions want the same person, place or capability.

1. Both make a concrete offer.
2. The person has a need neither institution can meet alone.
3. The player can recruit, hide, expose, buy, protect or split the claim.
4. The unchosen institution acts on what it knows.

**Uses:** spy networks, cult cells, rival guilds, army deserters, artisans with dangerous knowledge.

### The cut-out chain

A cell must identify the next person without knowing the whole network.

1. A token, route, phrase or object gives one step.
2. A local lieutenant can be compromised, turned or lost.
3. Each witness changes what can safely be followed next.
4. A false route remains consequential.

**Uses:** slavers, smugglers, masked registries, couriers, succession claimants.

### The inherited burden

An office brings a duty the player did not choose to have.

1. A title, seat, testimony or custodianship passes to the company.
2. Someone below asks for a favour and someone above demands restraint.
3. Refusal, delegation and fulfilment create different burdens.
4. The office persists after the holder is gone.

**Uses:** guild paragon, inherited warrant, cult mantle, captaincy, keeper's post.

### The institutional split

Helping one office harms another.

1. The split is observable in practice, not ideology alone.
2. Both sides have a need the other neglects.
3. The player can make one side powerful, reconcile, expose, divide or leave.
4. The institution's future behaviour changes.

This is already proved by the Long Man's company-level split and the fellowship's proud keeper. It should become the
normal first test for factions, before adding influence meters.

## Existing-adventure hooks

These do not rewrite the source story. Each is a later invitation, an exported fact or a reusable person.

| Adventure | Institution | What it contributes | Next hook |
| --- | --- | --- | --- |
| **Eel Bell** | Founders' Exchange, Tide-Wardens, Bream's route keep | failed-work recovery, tide knowledge, a route chart and a commercial rival | a buyer sends the same factor after another bell, gate or impossible sound |
| **Tallow Deep** | Tallymen, Board of Excise, Brasiers' Company, Ferryman's supply | smuggling, informants, salvage, deep routes, actual logistics | Sib's contacts or the Calx road expose a larger transport network |
| **Wrong Boat** | Trust, toll-clerks, a printer's broadside | legal cover, public ridicule, identity, message warfare | Brill seeks the anonymous printer; Bess's broadside asks for other suppressed verses |
| **Sallowfield** | Wyre's unpaid company, Ash purser, village runners | recruited/paid soldiers, contested supply, courier work | Kit carries a message into a siege elsewhere or joins a couriers' chapter |
| **The Dorothea** | House of Marchbank, Skerrow lamp-keepers, port trades | monopolies, light as infrastructure, shipping institutions | a chartered route carries cargo for either coalition, or a lamp office refuses a war order |
| **Quittance** | five insurance Offices and the city as host | casework, claims, mutual aid, corruption, fire brigades | a set of reused cases becomes one regional Office; its decisions create standing enemies |
| **Book of Faces** | Concord, Sleeves, Faces, Candid/Old Names | identity laundering, cells, masks, legitimacy | the same Face system grants cover to a spy, thief, envoy or fugitive in another city |
| **What Tessary Owes** | Board, Scruples, returned company | obligations, institutional bad faith, veteran networks | a veteran company knows the route of a missing muster and can become a loyal unit or a rival order |
| **The Long Man** | water-keepers, steward's house, chapel, foremen | commons, custodianship, internal split | a guild of wardens asks who owns a road's maintenance after the dam changes hands |
| **The Liberty of the Ice** | false flock, bondhouse, temporary law | impersonation, cover identity, recruited believers | a con becomes a real office, with people who depend on it and a rival institution exposing it |
| **Low Water** | Office of Measures, Collegium, Interval | expert institutions, contested measurement, infrastructure | a regional inspection service becomes an intelligence network because it measures everything |
| **Thrume** | Salt Office, dream-houses, giant houses, dream logistics | labour extraction, contracts, alien political houses | the slaver chain's first legal cover and the route to nonhuman courts |

## Arcana as institutional quest seeds

Each major arcana is not a universal class or morale. It is one situation whose meaning may recur. Carrying a card may
change odds; completing its associated quest earns a small persistent deed and changes which institution will teach or
recognize the player.

| Arcana | Tiny institutional quest | Progression or hook |
| --- | --- | --- |
| Fool | Enter a closed guild by serving at the door; the fool is the only one who asks the wrong useful question | admission without title; later, outsider testimony |
| Magician | A factor sells the same cargo under three names; follow the trick, the ledger and the hand | counterfeiting, cover identity, the Magician's office |
| High Priestess | A chapter knows who was copied out of its archive but keeps the witness silent | access to restricted testimony; paragon: keeper of a living archive |
| Empress | A harvest guild hoards seed while dependent hamlets starve | distribute, seize, bargain or guarantee a store; later civil logistics |
| Emperor | Two offices both issue lawful orders in a vacant seat | determine who commands a route; later claimant network |
| Hierophant | A cult repeats a rite whose original meaning has changed | restore, reform, preserve or expose doctrine; unlock a chapter |
| Lovers | Two rival chapters are built on the same family and cannot both survive unchanged | shared safehouse, split or final break; companion and spy consequences |
| Chariot | A guild convoy carries incompatible cargo and must choose one road | route and team command; later quartermaster career |
| Strength | Free a captive without making the captor a martyr | humane force, restraint and a recruit who remembers how it was done |
| Hermit | Find the retired keeper whose one refusal stopped an entire institution | apprenticeship, private testimony, successor quest |
| Wheel | An institution's luck is engineered: who rotates offices, shortages and blame | expose, inherit or take over the procedure |
| Justice | A legal body can prove one crime but not who benefits; no hearing climax | witness, custody, motive and office consequences |
| Hanged Man | Keep one role while surrendering an ability, comfort or public name | infiltration, false rank, a persistent cost |
| Death | An office survives the death of its holder; rival heirs fight over what it means | succession, vacant seat, institutional memory |
| Temperance | Balance a guild's need for fuel, a town's food and a shrine's silence | mixed-resource quest; unlocks brokerage and transport |
| Devil | Leave an exploitative bond that still protects its members | choose liberation, reform or a better patron; cult leverage |
| Tower | A respected institution falls in a scene, but its records and people remain | save cells, flee, preserve proof, build a successor |
| Star | A lost office leaves a route no one remembers; one lamp, beacon or map answers | restoration and exploration; founder of a new chapter |
| Moon | A sleeper cell has three true stories about itself | distinguish belief, claim and truth; unlock a spy lineage |
| Sun | A public institution wins a visible victory with a cost its celebration hides | publicity, reform, witness, later unrest |
| Judgement | Muster those an institution failed, ignored or erased and let them choose what happens next | institutional reckoning by action, not a court |
| World | A company has members, offices and duties in more than one layer of the world | plane-crossing capstone and the ability to make another institution portable |

A card questlet should be small: one place, one office, one material decision and a consequence another story can read.
A paragon may be awarded only for completing the card's institutional capstone in a particular way, not merely for
holding the card.

## Birth signs as affiliations, not stat packages

No zodiac exists in the current product. Do not bolt twelve stat modifiers onto creation. Use a sign as a **small
interpretive affiliation**: a person, rite, contact or image that changes how the world reads their origin and which tiny
quest naturally reaches them.

These are provisional names for a western campaign; changing them is artistic work, not an engine dependency.

| Sign | Public image | One tiny quest | Institution it tends to reveal |
| --- | --- | --- | --- |
| The Road | a pair of worn milestones | carry a message after the official courier refuses it | messengers, road wardens, smugglers |
| The Torch | a hand under a flame | keep one light while someone wants all lights counted | lamp-keepers, watch, fire service |
| The Loom | two threads crossing | discover who changed the marks on a shared roll | guild, union, cloth-house |
| The Gate | an open hinge | find the lawful person who can open a road after the officer vanishes | border office, garrison, customs |
| The Crown | a broken circle | serve a claimant without agreeing with the claim | court, dynasty, succession council |
| The Key | a key cut in half | return one half while preventing the other being used | locksmiths, spy cells, custodians |
| The Bell | a bell without a clapper | identify who is making people answer a signal | shrines, foundries, warning networks |
| The Net | a net with one knot untied | choose who escapes a fishing, toll or intelligence net | sailors, excise, clandestine collectors |
| The Book | a page missing its first line | recover a form whose omission changes what an office can do | archive, chapter, registry |
| The Mirror | a face not repeating | find who is moving under another person's legal identity | Faces, cult, espionage |
| The Spade | a turned clod | reveal what a road crew or grave-digger was ordered to cover | earth trades, burial office, military labour |
| The Wolf | a track that doubles back | protect an outpost by discovering which side the trail was meant to lead | scouts, raiders, frontier houses |

A sign quest does not define personality. It grants one contact, one omen-reading, or one institution-specific topic.
The sign's card pairing is useful only as a discovered relation: The Road may point to the Chariot in one district and
The Fool in another if the local story grounds that connection.

## Professions as careers

The catalogue holds far more professions than a campaign should hand-author. The stable contract is by profession
family, not a special plot engine per portrait.

For each profession, Deem generates a career from:

1. the profession's stable id and kind;
2. its existing gear and learned skills;
3. its contact channel;
4. one local material or service it produces;
5. one institution that would pay, reject, teach or regulate it;
6. a neighbouring profession from the concept algebra;
7. one paragon task that only the profession's practice can perform cleanly, though other callings may improvise.

### Four career rungs

| Rung | What it asks |
| --- | --- |
| **Licence** | perform the profession once under visible pressure |
| **Practice** | repeat it with a companion, scarce material or changed condition, and revise after failure |
| **Standing** | teach it, defend it, settle a professional quarrel, or hold an office |
| **Paragon** | make a material, social or extraordinary result that opens a new capability, office or institution |

The paragon is a deed, not a level check. A smith who forges a tool for the deep; an advocate who proves a claim without
owning the court; a spy who dissolves a cell without exposing every informant; a healer who makes an epidemic visible
and changes its route. Each earns a named capability tied to the actual deed.

### Profession-family quest frames

| Family | Institution to enter | First career question | Paragon shape |
| --- | --- | --- | --- |
| wild | ranger fraternity, hunt, herd or woods office | what must not be killed, though it is profitable? | become a keeper whose judgement changes a region's ecology |
| roads | courier order, caravan house, survey guild | whose route stays open only because somebody carries it? | found or reopen a route through war or a plane |
| mechanisms | craft guild, foundry, clock office | what failed work still tells the truth? | build an object with two qualities and a lasting institutional consequence |
| shadows | spy network, thieves' house, customs cell | which lie is protection, and which is extraction? | dismantle, inherit or transform a clandestine network |
| healing | hospital, apothecary chapter, plague office | who is counted as worth treating? | establish a treatment, route or office that survives the practitioner |
| faith | temple, cult, chapter, lay order | what rite has outlived its cause, and who pays? | found a rite, reform a doctrine or hold a miracle in public custody |
| learning | college, archive, observatory | what truth is kept because only one office can name it? | create a portable practice of knowledge and open a restricted source |
| earth | miners' fellowship, mason lodge, dungeon office | what cannot safely be extracted, and who benefits? | build a route, shelter or engine that changes a settlement |
| arms | company, garrison, watch, veterans' association | whose safety is being called duty this time? | command, disband or reform an institution under real danger |
| water | harbour, ferry, fleet, tide-warden service | which boat or light has a law the other has forgotten? | hold a sea route, rescue a fleet or found a maritime chapter |
| stage | troupe, press, fair, guild of criers | what story has become an institution when nobody meant it to? | make a work that changes the public's behaviour |
| trade | guild, market, warehouse, association | what shortage is policy and what is nature? | alter a market by a durable practice, route or common store |
| court | office, embassy, house, council, court of claims | which order is legitimate because someone can enforce it? | hold, expose or refuse a station at strategic scale |
| margins | refuge, cell, prison, labour order | what institution survives by pretending its members are not people? | free, redirect or replace a coercive system and establish a refuge |

Every one of the existing profession ids inherits a family frame. Important variants receive authored overrides; the
alchemist, cartographer, bellwright, spy, cultist, slaver-resistance worker, printer and diplomat should be among the
first because the corpus already asks for them.

## Calling mega-quests

The six callings need one crossing-scale vocation apiece:

| Calling | Institutional question | Mega-quest |
| --- | --- | --- |
| Warrior | Is command protection, obedience or a market? | **The Company That Refuses an Order**: from caravan guard to field command to dismantling a sovereign's siege network |
| Mage | Who owns knowledge, and who may use it? | **The School Beneath the Names**: libraries, schools, stolen spell-orders, a city of counting magic and a plane whose grammar must be changed |
| Thief | What does access cost, and who is exposed by it? | **The Lock That Has a Country Behind It**: cell doors, customs, false faces, a ministry and the registry in an underworld court |
| Mystic | What can be sensed that institutions deliberately make unseen? | **The Hundred Unsaid Things**: a chapel, a dissident cell, a plane of hidden motives, and a sovereign order sustained by distributed silence |
| Cleric | Which office speaks for the divine, and who bears the consequence? | **The Church Without a Head**: chapters, rites, schisms, a wounded saint's office and a divine bureaucracy across layers |
| Ranger | Who keeps the roads, borders and creatures alive? | **The Unowned March**: wardens, peoples, migration, an old imperial boundary and a wilderness whose crossings alter the war |

A bard/class row and a commoner are present in other catalog contexts. Once formally playable as callings, give them the
same pattern: the press/voice and the citizen/host rather than asking one generic adventure to stand in for both.

## Ancestry mega-quests

Each ancestry's quest should be a **people-and-institution** story, not a racial power unlock.

- **Human:** a guild or town house must decide what it owes people who leave and return.
- **Elf:** a household's century-scale memory collides with a short-lived office and a changing border.
- **Dwarf:** a hold's debt, grave, forge or clan compact crosses into a wider state.
- **Goblin:** a brood or warren is given a settlement, a boss or a military contract and must choose its own institution.
- **Gnoll:** a clan, matron, hunt and grave-duty turn a raid into a political obligation.
- **Glimmerkin:** a lamp-oil trade route and a deep clan treaty meet the surface's war.
- **Halfling:** a village's web of hospitality, inheritance and food becomes a strategic refuge.
- **Gnome:** a mechanism-house or college has to decide whether invention is a trade or a commons.
- **Half-elf:** two kin institutions demand incompatible loyalties.
- **Half-orc:** a line, company or household survives under an imposed reputation and must change it.
- **Lizardfolk:** a wetland house carries a different time-scale and succession to an imperial border.
- **Catfolk:** a company of prides, houses or guild-names disputes which remembered form is a person.
- **Sylph:** a treaty with sky, bell and air depends on people who can move where institutions cannot.
- **Undine:** a water-rights house, shrine or fleet regards land claims as temporary shore-lines.
- **Birdfolk:** a rookery, migration route or sky archive is seized by a road-building power.
- **Fae:** one promise travels through several courts while ordinary witnesses insist on material evidence.
- **Minotaur:** a labyrinth-office keeps routes, contests and prisoners according to an old rule.
- **Ogre:** a household or labour company survives being treated as a single monstrous body.
- **Merfolk:** a drowned institution's law conflicts with the people who inherited the shore.
- **Fishfolk:** a spawning, migration or salt-rights polity meets an industrial appropriation.
- **Kobold:** a warren's technicians hold an old work whose owner has changed six times.
- **Troll:** a long-lived person, crossing or bridge inherits centuries of incompatible offices.

The capstone may grant no ancestry-wide numerical superiority. It changes a relationship, route, office, perception or
continuing capability available because the story was lived by that people.

## Atlas-colour mega-quests

One supermodule per Atlas meaning crosses scales while preserving what the colour actually means.

| Colour | Mega-quest | Scale crossing |
| --- | --- | --- |
| Gold / aim | **The Road the Map Does Not Yet Own** | local undertaking → guild contract → coalition aim → a plane whose exits are claims |
| Green / gain | **The Resource That Has a People Behind It** | loot → livelihood → monopoly → a world whose abundance can be confiscated or shared |
| Blue / knowledge | **The Archive That Has Moved** | clue → evidence → office → source-relative history → a library spread across realities |
| Red / danger | **The War Seen from a Cellar** | encounter → siege → institution's supply chain → sovereign defence → abyssal strategic assault |
| Violet / wonder | **The Rule That Refuses the World** | local uncanny law → rival interpretation → cult order → plane where the rule is normal |

Each supermodule remains the same world. The colour comes from inferred opportunity, not an author-painted banner.

## Kyr and Deem implementation order

### Phase 1: the existing-person proof

Extend the assembly ledger's person projection beyond `practises` and `dwells`.

**Acceptance:** a fellowship kit asks for a master or treasurer by an existing profession. In a world with a fitting
tinker or merchant, that person is bound and named in the fellowship. In a world without one, Deem generates a person.
The authored role, generated cast and institutional relation all survive restart and replay. `test/fellowship.test.ts`
holds the existing no-person path beside the new bound-person case.

### Phase 2: office and membership semantics

Retain `Institution`, `Office`, `Member`, `Chapter`, `Claim` and `InstitutionalIntention` as ordinary compiled semantic
records. Add only the fact vocabulary needed by rules and inspection.

**Acceptance:** vacant and split offices, transfer, succession and conflicting claims can be expressed without private
flag chains. Inspection explains who holds an office, where they are, what procedure appointed them and what consequences
follow from a vacancy.

### Phase 3: one generated institutional situation

Generalize the fellowship's one missing-hall shape into an `institutional_split` kit. Prove it with a guild in one
world and a chapter or garrison in another, with different cause, prose and result.

**Acceptance:** same topology, different authored sentences, no generated prose replacing a work's voice. One existing
person is reused; one generated role fills a genuine hole. The institution can be heard of through tavern, temple and
market channels.

### Phase 4: a lieutenant chain

Build one six-node chain from a local slaving or identity-laundering ring. Each lieutenant uses the ordinary institution
kit and exposes one next lead. One node is authored; three are Deem-cast from existing people; one is generated because no
fit exists; one can defect.

**Acceptance:** the company can dismantle, redirect or reform the chain. It can roll up without killing every person. A
false document remains consequential. An absent witness does not stop the campaign; another route exists.

### Phase 5: careers and cards

Add one profession kind, one arcana and one birth sign before attempting a matrix:

- **profession:** spy or bellwright, because both touch the existing corpus;
- **arcana:** High Priestess or Justice, because it creates institutional evidence and secrets;
- **sign:** The Key or The Bell, because the sign can bind to an existing quest without predetermining personality.

**Acceptance:** all three affect entry, perception or reward, not an abstract bonus alone. The paragon is a persistent
capability derived from an actual deed.

### Phase 6: strategic conflict

Use the long campaign's Ferryman/Ash conflict as a proving war. The coalition and adversary each have an intention, a
claim, an officer, supplies, routes and witnesses. A saga asks for a local episode by need. It never instructs Kyr to set
an outcome that world state did not support.

**Acceptance:** a road scout, requisition, safehouse, lost courier and changed route can affect two different authored
adventures. A commander may succeed offscreen only through ordinary facts and elapsed travel. Replay reconstructs why.

## Guardrails

- No “faction meter” replaces custody, claims, offices, membership and memory.
- No one hidden mastermind explains every institution, cult and failure.
- A strategic power may exploit a local wonder; it need not have caused it.
- No generated person is summoned into an authored scene merely because a role is empty if an existing person can fit.
- No institution is a skin over identical choices. Its procedure, resource and split produce different legal actions.
- No saga forces an unrelated adventure's ending to retcon its cast. It reads the actual outcome or uses a local
  equivalent.
- No institution can know what its agents have not learned. Rumour, testimony, record and inspection remain separate.
- No sign or arcana quest decides the player's personality or morality.
- No profession paragon can be earned by generic regard or level alone.
- No world-scale war requires a world-turn planner in the first slice. Event-driven intentions and local scenarios are
  enough to prove the contract.
- Every generated institutional person receives a durable identity, dwelling or chapter, motive, means and at least one
  relation to an existing part of the world.
- When an institution travels across adventures, the hook is optional on first meeting and specific on return.

## Recommended proving slate

1. **Fellowship bound to an existing professional.**
2. **One rival guild with a shared craft and incompatible dues.**
3. **One spy cell from a local broker to a regional office.**
4. **One slaving-route lieutenant chain ending at a named witness, not a boss kill.**
5. **One profession career: bellwright or spy.**
6. **One arcana career: High Priestess, with an archive and secret.**
7. **One sign quest: The Key, with a physical half-key and a bounded consequence.**
8. **One supermodule connection: Tallow's Tallymen → Board of Excise → Ash supply route.**
9. **One plane crossing: the counting city or Sixty-Sixth Web, after the upper-world institutions are already legible.**

The important first move is not to build 12 signs, 22 card careers or 50 guilds. It is to make one ordinary institution
capable of reusing people, losing its officer, generating a replacement, surviving into another story, and asking a later
saga for a consequence it can actually support. Once that contract holds, the matrix above becomes authored and
procedural variation rather than another catalogue.
