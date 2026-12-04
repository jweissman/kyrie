# The five colours as economies

*The owner, 5 December 2026. Condensed from the owner's text, in its terms; the tables are theirs. Its place on
[DIRECTION.md](DIRECTION.md) is the lead's proposal: an active direction, built with the Big Dungeon and the settlement
archetypes as its dungeon and its towns.*

Beyond the Atlas as a way of saying significance, there are five primary, countable, spendable resources: much of
the elementary economy of the game. A board game embedded within the RPG. Most interesting activities cost action
points and some combination of the five; activities produce, transform and consume them, or open more interesting
possibilities. The world is deliberately gated by this economy, so that the protagonist takes part in its elementary
processes rather than wandering among loosely connected opportunities.

## The five

| Colour | Resource | Associations |
|---|---|---|
| Red | Meat | Hunting, combat, animals, sustenance and exertion |
| Gold | Gold pieces | Commerce, employment, property, services, undertakings |
| Green | Herbs | Gathering, cultivation, medicine, alchemy, productive transformation |
| Blue | Rumours | Gossip, intelligence, research, tradecraft, information |
| Violet | Ancient coins | Extraordinary discoveries, mystery cults, magic, wondrous items |

Names may change; one resource for each colour. Real units, shown as quantities, quickly understood. They need not
all be equally material: rumours are abstract, ancient coins extraordinary, meat and herbs ordinary goods. They
coexist with the specific objects, ingredients, documents and clues of the richer simulation.

## Action points are a productive budget

Spending an action point ordinarily yields at least one resource, often more. Illustrative (not balance):

| Activity | Cost | Yield |
|---|---|---|
| Hunt | 1 AP | 2 meat |
| Gather herbs | 1 AP | 2 herbs |
| Sell game | 1 AP + 1 meat | 2 gold |
| Cultivate a garden | 1 AP + 1 meat | 2 herbs |
| Listen at a tavern | 1 AP + 1 gold | 2 rumours |
| Investigate an ancient site | 1 AP + rumours | ancient coins |
| Supply an alchemist | herbs | potions |
| Commission a document | rumours + AP | a specific document |

Never exhaust AP on navigation, looking at the interface or acknowledgements. Distinguish attention, ordinary
interaction, productive exertion and economic expenditure. Some activities consume without producing a resource, where
the reward is access, equipment, knowledge, companionship or a permanent improvement.

## A tournament of resources

Each resource has an advantage over two others and a disadvantage against two (provisional):

| Resource | Advantageous conversions |
|---|---|
| Meat | Gold, Herbs |
| Gold | Herbs, Rumours |
| Herbs | Rumours, Ancient coins |
| Rumours | Ancient coins, Meat |
| Ancient coins | Meat, Gold |

Advantage through rates, cheaper processes, accessible institutions or opened opportunities. Not five interchangeable
monies: differentiated properties and geographies (meat and herbs renewable but perishable; gold durable; rumours
circulating and losing novelty; ancient coins scarce and consequential). No unrestricted favourable loops without AP or
another real cost.

## Blue: an informational economy

Rumours: drinks at a tavern, admission to an intelligence network, a gatekeeper supplied, an audience bought, a
scriptorium's documents, research into a discovery, rumours followed to an expedition or cache. Abstract units are
distinct from specific knowledge: spending a rumour never makes a known fact forgotten (it is disclosure, research
consumed, novelty exhausted, leverage exercised). The two interact: rumours can buy research that yields knowledge, and
an extraordinary discovery can yield rumours.

## Violet: the extraordinary economy

Ancient coins come from expeditions, investigation, archaeology, extraordinary encounters and unusual institutions;
they buy admission to mystery cults, extraordinary instruction, esoteric services, sanctuaries, an oracle, instruments
activated, unusual perks and wondrous items. **Wondrous items are denominated only in ancient coins**: gold does not buy
extraordinary power. Two economies that touch but do not collapse into one currency: an aristocrat may hold none; a
commoner back from the deep may hold several. Their provenance may one day lead to the Mathematical Age (credentials,
entitlements, access tokens); not settled now.

## Gate the world through meaningful costs

| Opportunity | Requirement |
|---|---|
| A modest safe house | Gold |
| Provision an expedition | Meat |
| Prepare medicines | Herbs |
| Passage into a restricted area | Rumours |
| Enter a mystery cult | Ancient coins |
| A better productive tool | Gold, perhaps materials |
| A research document | Rumours and AP |
| A wondrous weapon | Ancient coins |

Costs legible; the player knows what they work toward and where resources come from. Willing to lock much of the
world until the protagonist has taken part in its elementary processes; never a rigid line: constitutions,
professions and companions give different routes.

## Settlements as networks of productive institutions

Hunting grounds (meat); gardens and forests (herbs); market (sell, buy, exchange); tavern (rumours, companions);
scriptorium (information into documents and knowledge); smithy (tools and equipment); alchemist (transform herbs);
guild (services, instruction, access); temple (rituals, protection, obligations); mystery cult (ancient coins on the
extraordinary); home (rest, prepare, cook, store, produce); dungeon (mixed resources, ancient coins, discoveries).
Their presence and capability change a settlement's character.

## Constitution, investment, home

- Attributes, skills, professions, ancestry, class, perks, equipment, Arcana and companions change what is available
  and how efficiently: a hunter more meat, a herbalist more herbs, a charismatic protagonist more rumours, a merchant
  better rates, a scholar more knowledge from rumours, a mystic opportunities with ancient coins, a companion's
  profession a process otherwise closed. Skill checks where uncertainty is meaningful; ordinary competence confers
  guaranteed benefits.
- Investments: a hunting instrument, a sickle, a workshop, a garden, a library, a commercial relationship, a
  companion's instruction, an extraordinary instrument. Resources make tools; tools make processes; processes make
  resources; new conjunctions open professions.
- Found family and home: the loop is **home → produce and prepare → access → adventure → return with rewards →
  invest, recover, develop → adventure again**. The dungeon an attractive alternative to routine production, never
  buried under chores.

## Authoring and presentation

An activity, conversion, cost, reward, check or gate in a few readable lines of the scripting languages (illustrative):

```text
activity ListenAtTavern:
    spend 1 AP
    spend 1 gold
    yield 2 rumours
    if proficient in Persuasion: yield additional 1 rumour
    if acquainted with innkeeper: waive gold cost
    on exceptional success: reveal specific clue
```

The player always knows: what they hold; what an act costs and is expected to yield; whether a skill or perk changes
it; what bars access; what changed. Colours used consistently; costs, yields and availability from engine semantics,
never computed by a client; the engine can say why an act was unavailable and why a yield was produced.

## The demonstration

One settlement; the five resources; a modest daily AP budget; a few productive activities and conversions; several
skill-dependent variations; a safe house to acquire; one or two companions; a dungeon found reliably whose
exploration produces desirable rewards; at least one extraordinary opportunity in ancient coins. Constrained enough to
make the player choose, rewarding enough to be pleasurable, accessible enough that preparation is not the whole game.

To learn through play: whether the five are differentiated; whether the conversions are interesting; whether AP feels
valuable; whether gates make anticipation or frustration; whether there is grinding; whether constitutions change
strategies; whether gold overwhelms; whether ancient coins make the extraordinary feel so; sinks without maintenance
chores; whether a return feels generous. Leave room for exceptional builds.

The objective is not to replace the simulation with a board game, but to give it an elementary game structure that
produces understandable intentions, meaningful constraints, satisfying rewards and a continuing desire to take part.
