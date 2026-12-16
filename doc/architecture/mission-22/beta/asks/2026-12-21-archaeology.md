# The owner, 21 December (r4): a project archaeology, and its punchlist to reconcile against the register

Verbatim ("Some results from a little project archaeology, just trying to make sure we've effectively captured the
vision -- hopefully some things to take away for us here"). The punchlist arrived truncated at its section L; the owner sent
the rest from section 5 on in a second message, joined here.

## The brief

We have undertaken an archaeology of the historical Westernesse design discussions (16 October onward), comparing them with the current feature map, capability files, buglist and historical registers.

The purpose is to preserve design intentions, not to expand the M22-beta active queue. The aim of r4 remains to close Beta, with adequate architecture, language maturity, performance, integrity and the reference experience.

**Please reconcile the attached punchlist against the registry in a bounded pass.**

For each item, distinguish:

- Already represented adequately by an existing wanted or met scenario.
- Represented only by a broader direction, with a material aspect of the original intent missing.
- A genuinely unregistered requirement.
- A creative direction or hypothesis that belongs in the design corpus, not the buglist.
- A deliberately superseded or deferred intention.
- A potential violation of an existing Beta contract that merits investigation.

Return existing row identifiers where applicable. Strengthen existing entries rather than duplicating them. New directions need not become active work and should not become defects merely because we have not built them.

A particularly interesting finding: of 322 capability files examined, 125 contained no scenarios. Many of these represent the deepest aspects of our ambitions for the simulation, including knowledge, company agency, civilization and production, high magic, material interaction, art and culture, and emergent narrative.

We should gradually populate these with **interesting fictional experiences of their own**, not generic scenario names or artificial tests designed only to raise a coverage figure.

For Gamma, it would be desirable to identify groups of capabilities that could be proved together by substantive acts of design and authorship:

- An expeditionary home and a company with independent commitments.
- An investigation that joins evidence from disparate sources and creates new opportunities for dialogue and action.
- A productive settlement with interdependent occupations, tools, resources and trade.
- A magical laboratory with actual material processes and extraordinary interventions.
- Paragon journeys exercising distinctive builds and forms of agency.
- Independently authored institutions and adversaries that discover and affect one another in the shared world.
- Scenes of ordinary life, pleasure, art, religion, comedy and companionship.
- Rare wonders that change how the character perceives and interacts with the world.
- A genuinely compelling high-level life and expedition.

Treat these as future creative commissions, not reasons to postpone the Beta close.

We are particularly interested in the extent to which the architecture will allow these experiences to be expressed with progressively fewer native-code changes and less special-purpose machinery.

The larger historical and cosmological ideas should be gathered into a coherent, revisable worldbuilding record. Do not turn them all into immediate implementation obligations. Preserve their imaginative substance; distinguish settled canon from possible directions.

The success of the reconciliation is that when we come to design the next mission, we can see the world we have actually been imagining, not merely the residual list of defects in the world we have happened to build.

## The punchlist

I've used three categories below:
- Gap candidate
   — I did not locate a registry entry that adequately expresses this specific intention.
- Deepen
   — related work is registered, but the original idea merits a more demanding scenario.
- Design record
   — preserve as creative direction or an experiment; do not automatically convert into engineering work.
The Beta/Gamma/later designations are my suggested dispositions, not existing mission commitments.

### A. Fundamental game loop and dramaturgy

| Candidate | Specific intention to preserve | Disposition |
|---|---|---|
| A01. Playable fantasies | Work backwards from actual desired lives: ranger and animal companion, impoverished scholar, wandering smith, knight with a free company, powerful sorcerer. Prove that these lives are possible, not merely that their features exist. | Gap candidate  Gamma |
| A02. Origin antecedents | An origin establishes something that occurred before play: a crime, debt, allegiance, loss, relationship or commission. Those facts continue operating after the opening. An origin must not be discarded after generating its introductory text. | Deepen  Gamma |
| A03. The five campaign frames | Explore one sustained frame per principal Atlas color: a commission, an investigation, a military enterprise, a productive livelihood and a quest for wonders. The frame supplies direction without prescribing responses. | Gap candidate  Gamma |
| A04. Strategic versus tactical adversaries | A captain is the tactical adversary; the institution imprisoning you, its interest in you and its control of the territory constitute the strategic adversary. Defeating one does not automatically defeat the other. | Deepen  Beta fixture |
| A05. Incidents change the culmination | Untying different knots actually changes the eventual confrontation: who participates, whether reinforcements arrive, whether flight is possible, what resources are available and what settlements can be reached. | Deepen  Beta fixture |
| A06. Aftermath as game state | A fight, escape or rescue generates promises, enemies, injuries, rumors, changed affiliations and opportunities for later scenes. Returning to town must not simply restore the original narrative equilibrium. | Deepen  Gamma |
| A07. Episodic continuity | One completed adventure generates the circumstances of another. A recipient of help might subsequently become a patron, antagonist, companion or source of a completely different mystery. | Gap candidate  Gamma |
| A08. Found family | Companions increasingly acquire a shared history, private jokes, loyalties, shared practices and personal concerns. Homecoming matters emotionally, not merely because it resets hit points. | Deepen  Gamma |
| A09. A home that becomes something | The safehouse can become a guildhall, barracks, laboratory, workshop, church, academy or estate depending on activities and investments. These should be productive institutions, not cosmetic upgrades. | Deepen  Gamma |
| A10. Distinct episodic grammars | Treasure hunting, rescue, investigation, romantic intrigue, horror, tournament, disaster response and siege should have distinctive structures. Avoid disguising one generic quest template with different nouns. | Deepen  Gamma |
| A11. Narrative point of view | A single event has different meanings to different participants. A triumphant liberation may be a tragedy to the family of its defeated antagonist. Let histories contain divergent perspectives without changing the facts. | Gap candidate  Later |
| A12. Demobilization as drama | What happens to a free company or army after victory? Veterans, obligations, ambitions and capabilities persist when their original purpose disappears. An epic resolution generates new social tensions. | Design record  Later |

Relevant existing rows: OR-7750 is an unusually good specification of the contested opening; OR-8332 specifies the rationality of a trapped situation; OR-7751 covers the episodic repertoire; OR-8622 covers the company and safehouse.

The files I would particularly populate are stories-feed-stories.feature, divergent-histories.feature, participants-act.feature, many-causes.feature and lasting-bonds.feature. All five were empty of scenarios when I inspected them.

The historical roots here go back to our October 25 conversation about mobilization, demobilization and ancient dramaturgy, and our November 19–20 conversations about situations and strategic wills. They aren't just recent reactions to the oubliette.

### B. Combat, conflict and meaningful danger

| Candidate | Specific intention to preserve | Disposition |
|---|---|---|
| B01. Detection precedes aggression | Foes who have not detected the party permit reconnaissance and avoidance. Foes who have detected the party and intend harm should act. The player is not granted unlimited deliberation simply because the UI awaits input. | Deepen  Beta/Gamma |
| B02. Engagement is a decision with constraints | Knowing that a confrontation is imminent permits standing one's ground, withdrawing, bargaining, surrendering, hiding or preparing an intervention where plausible. An enemy's disposition and awareness determine which are possible. | Deepen  Beta/Gamma |
| B03. Commit to a fight | After a meaningful opening decision, commit to letting a fight play out. Autoplay respects exactly the same mechanics, dangers and resource expenditures as manual combat and can interrupt at consequential changes. | Deepen  Beta loop |
| B04. Decision rights | A companion controls their own actions by default. Intimacy, training, command structures or explicit orders extend the player's authority; they do not automatically turn every companion into another puppet. | Deepen  Gamma |
| B05. Combat policies as equipment for the mind | Configure simple standing strategies for companions and formations: protect, survive, conserve magic, focus on a dangerous enemy, or retreat when a threshold is reached. Policies themselves become part of a build. | Deepen  Gamma |
| B06. Comparative tactical simulation | Compare available actions by expected changes in survival, victory, resource consumption and risk. Eventually expose appropriate estimates through a tactician's knowledge, not an omniscient victory calculator for everyone. | Gap candidate  Gamma |
| B07. The arena as design laboratory | A constrained gladiatorial life with increasingly dangerous daily opponents, accelerated growth, meaningful preparation and release conditions. Use it to discover interesting combat builds extremely quickly. | Deepen  Gamma |
| B08. Non-numeric forms of superiority | Great foes can require discovering a vulnerability, destroying an external source of power, altering terrain, persuading an ally or changing the conditions of the encounter. | Gap candidate  Gamma |
| B09. Formations without a tactical grid | A formation can initially be a set of protections, attack preferences, reactions and orders. It need not imply an elaborate spatial combat engine. | Deepen  Gamma |
| B10. One conflict framework at different scales | A duel, negotiation, ship-to-ship encounter and engagement between detachments should reuse appropriately generalized concepts of initiative, intention, resistance, cost and resolution. | Deepen  Later |
| B11. Beyond initial defeat | Capture, abandonment, injury, surrender, ransom, imprisonment and rescue become subsequent situations. Losing need not mean a reset or immediate termination. | Deepen  Gamma |
| B12. Build-based combat acceptance | Generate thousands of legal combatants and parties, including exceptional combinations. Measure which abilities matter, dominated choices, pathological reactions, time to resolution and different routes to victory. | Deepen  Gamma |

OR-8025, OR-8489 and OR-7954 already preserve much of our recent combat design. The second, in particular, gives companions individual clocks and automatic policies.

But there are no scenarios in companion-orders, party-tactics, threat-perception, great-foes, manoeuvres, weapon-kinds or size-in-combat.

I would not fill those files with abstract declarations about the combat system. I would populate them with encounters.

An armored knight meeting an opponent whose attacks ignore the armor he has chosen. A wounded companion guarding a door without being told every turn. A dragon whose vulnerability is only discovered by studying its habits. A party deciding before a confrontation that its healer should preserve one spell for the retreat.

These are the kinds of things whose existence, collectively, would make combat captivating.

### C. Epistemology, investigation and the blue game

This may be the category where the gap between our ambitions and the registry is most consequential.

| Candidate | Specific intention to preserve | Disposition |
|---|---|---|
| C01. The claim as a record | Represent who asserted a proposition, when, to whom, on what grounds, with what confidence and with what relationship to other claims. Do not collapse testimony immediately into established fact. | Gap candidate  Gamma |
| C02. Conflicting accounts | Two reliable-looking witnesses offer incompatible explanations for an event. The player can investigate the discrepancy, distinguish mistakes from deception and confront witnesses with relevant evidence. | Gap candidate  Gamma |
| C03. Distributed conjunctions of evidence | An undertaking becomes intelligible after evidence from several groups has been acquired, with alternative sources within each group. No single NPC needs to deliver the complete quest hook. | Deepen  Gamma |
| C04. Clues serving multiple mysteries | A document found during one adventure is pertinent to another, perhaps one not yet discovered. Clues should be referential objects in a shared world. | Gap candidate  Gamma |
| C05. Learned facts expand conversation | Reading about an extinct people opens meaningful questions for an antiquarian, a merchant or a person carrying an inherited object. Blue discovery grows the player's conversational vocabulary. | Deepen  Gamma |
| C06. Knowledge becomes an action | Understanding a mechanism permits operating it; recognizing a cult's symbol allows impersonation; knowing an adversary's grievance creates the possibility of negotiation. | Gap candidate  Gamma |
| C07. The intellectual life | Gathering one's thoughts combines, reorganizes or reevaluates actual knowledge. It should not be a generic action that manufactures a random clue. | Deepen  Gamma |
| C08. Research programs | Institutions and individuals undertake investigations that take time, need particular evidence and instruments, and change what is possible for society when completed. | Gap candidate  Later |
| C09. Literacy changes the game | Letters, calendars, maps, contracts, archives and books become sources of agency. Illiteracy prevents genuine activities rather than merely hiding a decorative widget. | Deepen  Gamma |
| C10. Incrementally deciphered languages | Learn individual words, concepts and patterns of an ancient or alien language. Previously encountered inscriptions acquire new meanings as the character's linguistic competence grows. | Gap candidate  Later |
| C11. Naming as knowledge | The player can discover why a place is named as it is, infer something from its name, and learn its older or culturally distinct names. Geography, history and language should corroborate one another. | Deepen  Gamma |
| C12. Divination as knowledge, not omniscience | Every extraordinary sense has scope, resolution, reliability and limitations. A successful divination opens genuine opportunities while preserving uncertainty beyond its power. | Gap candidate  Gamma |
| C13. Regional intelligence networks | Information travels by witnesses, letters, couriers, travelers, spies and institutions. Rumors age, spread, become distorted or lose their relevance as the situation changes. | Deepen  Gamma |
| C14. Rumors and facts remain distinct | A unit of the abstract blue resource can pay for an exchange or represent informational capital. It is not a substitute for the actual specific proposition that the character has learned. | Gap candidate  Gamma |

OR-424, OR-7205 and the existing belief and inference pins give us a starting point. But knowledge-provenance, knowledge-opens, revised-understanding, topics-from-awareness, telling-and-writing, learning-kinds and true-clues have no scenarios of their own.

A very good Gamma commission would be a mystery that actually requires all seven.

Imagine taking an apparently minor adventuring commission to discover why sheep have disappeared from the hills. By the end, you have uncovered conflicting accounts, learned the significance of a place-name, found an unusual inscription, followed an economic transaction, and identified a person in town who has a reason to conceal what they know.

The important thing is not that we write this specific adventure. It is that we make writing that kind of adventure easy.

### D. Progression, perks and the character as a form of life

| Candidate | Specific intention to preserve | Disposition |
|---|---|---|
| D01. The level-zero-to-epic life | Begin with an ordinary person with no heroic calling. Learn, acquire capabilities, qualify for a profession or heroic class, develop a company and ultimately achieve exceptional standing, without starting a new character. | Gap candidate  Gamma |
| D02. Alternative means of advancement | Wealth, education, service, marriage, institutional office, training, exploration and achievement each create different kinds of advancement. Not everything must pass through adventuring XP. | Gap candidate  Gamma |
| D03. Progressive character book | Scrap of paper, journal, bound book, record of a company and extensive character folio: the sheet's growth reflects the character's knowledge, standing and new kinds of agency. | Deepen  Gamma |
| D04. Charms acquire meaning from their place | The same charm slotted into competence, ability or perk space could grant genuinely different powers. Charms are interesting decisions rather than collectibles with fixed bonuses. | Deepen  Gamma |
| D05. Perks advance qualitatively | A minor perk may develop into an extraordinary one by use, training or achievement. Advancement opens another domain of action, rather than simply increasing the same modifier. | Gap candidate  Gamma |
| D06. Builds tested backwards from capabilities | Design a character who can achieve a remarkable result, establish how their combination of characteristics makes it possible, then make that build obtainable through ordinary play. | Gap candidate  Gamma |
| D07. Distinct ancestry moieties | Sub-ancestry can correspond to different environments, cultures, physical features and forms of knowledge. Even two characters with the same ancestry and class need not have equivalent worlds available to them. | Deepen  Gamma |
| D08. Ancestry changes the starting world | Generate the opening in terrain and among people that make sense for the character's origins, with appropriate differences in resources, familiar institutions, companions and opportunities. | Deepen  Gamma |
| D09. Profession before calling | The smith, interpreter, scribe, physician or farmer can possess a rich set of actions independent of their heroic class. Profession is not merely an introductory backstory. | Deepen  Gamma |
| D10. Teachers as characters and institutions | Ordinary instructors offer skills; professors organize studies; masters teach feats; rare gurus possess a singular capability. Their teaching is earned by interesting activities. | Deepen  Gamma |
| D11. Higher-level playable fixtures | Instantiate coherent level 5, 10, 15 and 20 parties with a plausible history, equipment, affiliations and known places. Test whether high-level play is genuinely viable without requiring a tester to grind there. | Gap candidate  Gamma |
| D12. Warband and company builds | Character roles combine into greater capabilities at the group level. A company with particular specialists, training, equipment or relationships can perform acts unavailable to any member alone. | Deepen  Gamma |
| D13. Legends bring history back into the rules | Dragonslayer, Kingmaker or Liberator becomes a lasting world fact that changes recognition, authority, negotiations and what the character can attempt. | Deepen  Gamma |
| D14. The life of a piece of equipment | Important items acquire a history as they are made, found, transferred, damaged, repaired, reforged and associated with deeds. A reforged sword remembers that it is the same sword. | Gap candidate  Gamma |
| D15. Capabilities beyond level twenty | Epic growth brings new jurisdictions, perceptions, identities, forms of movement and powers of transformation. It must not mean indefinitely increasing the size of a combat statistic. | Gap candidate  Later |

There is very good existing coverage of some of our most playful build ideas. I found:
- OR-6084: constrained starts expressed as perks.
- OR-6085: rare secret conjunctions, explicitly about one build in fifty, including the Winter Queen.
- OR-6086: forbidden Arcana that radically constrain the character.
- OR-6087: major Arcana, gifts and drawbacks, restricted to mystical lives.
- OR-6080: Legends earned through actual deeds.
- OR-7948: combat roles, star signs and mystical schools of fighting.
- OR-6097: the perk map's gaps, including profession microperks.
Those are not things I would add again. They are things we should feel good about having preserved.

What I would insist on adding is a set of actual character journeys and contrasting endgame builds. The grand character design will remain conceptual until we can routinely inhabit those designs.

### E. The economy and the formation of civilization

The five-resource economy is already recorded much more accurately than I expected. OR-7715 and OR-8617 get the countable resources, conversion processes, action economy, safehouse and gated story development across.

The possible loss lies downstream—in the relationship between that deliberately small game economy and our more ambitious simulation of society.

| Candidate | Specific intention to preserve | Disposition |
|---|---|---|
| E01. Productive action points | A normally productive expenditure of fatigue or AP earns resources or starts a process that produces them. The budget creates interesting choices about what to do today, not merely a limit on clicking. | Deepen  Beta/Gamma |
| E02. Five differentiated economies | The resources have genuinely different acquisition, expenditure and conversion strategies. Test the regular tournament of five resources rather than five equally fungible currencies. | Deepen  Gamma |
| E03. Basic tools gate professions | A person cannot practice a trade merely because their character definition includes it. They need access to the relevant tools, material, place and knowledge. | Gap candidate  Gamma |
| E04. Industrial bootstrapping | Begin with a handful of root professions and simple tools. Model how progressively more complex tools allow new industries to appear. Establish that the profession graph is materially realizable, not just logically connected. | Gap candidate  Later |
| E05. Intergenerational combination | Children of people practicing different professions have opportunities to inherit and combine their knowledge. Without access to appropriate tools and materials, those opportunities might be lost. | Gap candidate  Later |
| E06. Geography restricts technical development | Particular regions cannot support certain branches of the profession graph without abundant timber, fertile soil, metals, fuel or imported materials. Trade provides genuinely new productive capabilities. | Deepen  Gamma/Later |
| E07. Independent roots of civilization | Experiment with several different initial sets of basic professions in different geographical conditions. Observe which paths through the algebra become available to each society. | Design record  Later |
| E08. Material stocks and flows | Food, timber, metals, currency and information exist in quantities. Their movement and consumption support processes, households, workshops and institutions. Resources do not simply appear when a menu asks for them. | Gap candidate  Gamma/Later |
| E09. Tools accelerate work | A better implement increases the feasibility or productivity of a process. Improving a region's tools is a viable career and a contribution with visible downstream consequences. | Gap candidate  Gamma |
| E10. Trade routes sustain specialization | A blocked river or lost caravan affects production, shortages, employment and prices elsewhere. Repairing or protecting a route restores those capacities. | Gap candidate  Later |
| E11. Productive capital | A safehouse, forge, farm, ship or company transforms resources and makes new processes available. Ownership entails maintenance and risk, not merely a daily gold award. | Deepen  Gamma |
| E12. Social standing emerges historically | The prestige of a profession depends partly on its cultural and economic circumstances. A smith, farmer or astronomer could occupy a position of exceptional status in a particular society. | Design record  Later |
| E13. Reconstructible artifacts | If an object can exist in the world, seek a causal account of how it could have been made. An artifact beyond contemporary technology still belongs to the industrial history of some civilization. | Gap candidate  Later |
| E14. One profession graph across ages | Primitive, medieval, contemporary and Mathematical Age occupations occupy a sufficiently continuous space of productive and intellectual possibilities. Different worlds realize different regions of the graph. | Gap candidate  Later |

The October 19 discussion of sui generis generation is important here. You put the objective particularly clearly: if an artifact can be found, it should be possible for a civilization to have created it, and for a culture to have trained the people capable of its production.

That is arguably a deeper version of simulationism than simply simulating more actions.

The algebra is our opportunity to give civilization an intelligible structure. The simulation is our opportunity to give that structure a history.

Relevant empty files include production, processing-stages, training-trade, trade-routes, transport, quantities, workshops, techniques, livelihoods, price-knowledge and resource-families.

I would begin the practical work with one village, one trade route, one workshop and three interdependent occupations. The simulation need not become an economic encyclopedia before it can become interesting.

### F. Companies, institutions and strategic agency

| Candidate | Specific intention to preserve | Disposition |
|---|---|---|
| F01. A standing commitment as a common process | An undertaking belongs to an actor or institution, advances on the world's clock, has a policy and can be observed or interrupted. A vow, patrol, research project and military expedition share this structure. | Deepen  Gamma |
| F02. Commitments beyond the player | Other people undertake activities by the same general machinery. Their purposes do not have to be represented as quests offered to the protagonist. | Gap candidate  Gamma |
| F03. Institutions as distributed entities | An order has branches, offices, a headquarters, membership, a treasury, objectives and history. An author declares its structure; world assembly supplies appropriate locations and people. | Deepen  Gamma |
| F04. Rolling up an organization | Discover an organization's peripheral activities, identify local members, uncover the links between them and eventually reach its leadership. Partial knowledge of this network makes premature action risky. | Gap candidate  Gamma |
| F05. Independent institutional development | A guild, cult or free company recruits, establishes facilities, accumulates resources, changes leaders and pursues aims while the protagonist is elsewhere. | Gap candidate  Gamma/Later |
| F06. Cross-adventure relationships | Introduce two independent authored organizations with competing or complementary goals. Let their relationship arise from the common world rather than an explicitly scripted crossover. | Gap candidate  Gamma |
| F07. Rival adventuring companies | Other parties explore sites, discover treasures, establish relationships, suffer defeats and advance their own aims. Their achievements can precede or frustrate ours. | Gap candidate  Gamma |
| F08. Two strategic wills | A ruler and an adversary pursue opposed plans across the same territory, with limited information, resources and time. Neither exists solely to create encounters for the player. | Deepen  Later |
| F09. Strategic delegation | Send a subordinate or another party to an objective. They travel, provision themselves, act according to standing orders, report developments and may fail, refuse or improvise. | Gap candidate  Gamma |
| F10. The retinue is not the party | An entourage, staff, household or bodyguard differs from the intimate group of adventuring companions. Larger organizations need different command relationships and responsibilities. | Deepen  Gamma |
| F11. Scale of command | Personal influence, company leadership, territorial command and sovereign strategy differ in what actions they permit, what commitments they create and how long those acts take to have effects. | Deepen  Later |
| F12. Intelligence before strategic action | A king or vizier should contend with incomplete reports and consequential decisions too. Greater standing grants reach, not access to the simulation's private truth. | Gap candidate  Later |
| F13. Inherited institutional history | An institution remembers previous rulers, defeats, disputes, agreements and extraordinary acts. It does not revert to its initial configuration when particular members die. | Gap candidate  Later |

OR-8648 preserves standing commitments, but in a much narrower form than the potential common architecture warrants. It names the company's stipend, patrol and vow; what is interesting is that these should be the same kind of process that allows an adversary to undertake a plan.

In the November 19 conversation, we also contemplated agents that see the same four meaningful actions as the player, only with authority over different orders of intervention.

I found the earlier strategic spike in the historical archive (SS-01) and the closely related living-conflict direction OR-3991. So we should not commission another generic strategic system. Instead, we should specify individual experiences that demonstrate the obligations those rows imply.

The most relevant empty files: company-work, delegation, group-standing, group-viability, institution-history, shared-practice, leadership-scale, contracts and lasting-bonds.

### G. The material and natural world

Our more ambitious simulationist discussions repeatedly returned to a simple point: the world ought to contain things the player can act upon in ways the author did not specifically anticipate.

| Candidate | Specific intention to preserve | Disposition |
|---|---|---|
| G01. Material interactions across domains | A spell, tool, creature or environmental process modifies the same material properties. Fire can illuminate, warm, destroy, threaten or transform, depending on what it reaches. | Gap candidate  Gamma |
| G02. Contained substances | A vessel can hold wine, water, oil or other substances. They can be mixed, spilled, replaced or put to useful or harmful fictional purposes. | Gap candidate  Gamma |
| G03. Mechanisms have comprehensible parts | A lock, hoist, gate, trap or astronomical device is composed of parts. The player can understand, obstruct, repair or circumvent it using actual capabilities. | Gap candidate  Gamma |
| G04. Physical capabilities become world verbs | Dexterity permits balancing, climbing, catching or delicate manipulation; strength permits leverage and lifting; constitution permits sustained exertion. These operate outside combat. | Deepen  Gamma |
| G05. Alternative interventions are compositional | One obstacle can be addressed by physical force, machinery, knowledge, money, magic or social cooperation without requiring six bespoke branches that reproduce the whole scenario. | Deepen  Gamma |
| G06. Discoverable natural history | Animals, plants and minerals have a comprehensible relationship to the terrain and climate where they occur. Naturalists can learn, classify and exploit those relationships. | Deepen  Gamma |
| G07. Creatures as more than enemies | Follow tracks to an animal's territory, understand its feeding behavior, revisit its dwelling, tame it or otherwise act upon its life without necessarily fighting it. | Gap candidate  Gamma |
| G08. Ecological change | Repeated extraction, habitat damage, seasonal variation or the introduction of an extraordinary species changes local abundance and behavior. | Gap candidate  Later |
| G09. Microscopic discovery | A microscope or extraordinary sense reveals a previously inaccessible scale of the world. It has practical applications in scholarship, alchemy, medicine and understanding old technology. | Gap candidate  Gamma |
| G10. Actual supernatural transformation | Polymorph, animated objects, summoned beings, planar travel and transmutation preserve the appropriate identities and consequences of what they transform. They are not cosmetic conditions with combat bonuses. | Gap candidate  Gamma |
| G11. Changed laws change ordinary life | A magical or technologically exceptional region has different productive possibilities, religious practices, dangers and ways of constructing dwellings. | Deepen  Later |
| G12. Phenomena have histories | A ruin, strange forest, abandoned mine or hazardous landscape gives evidence of physical, magical or historical processes that produced it. | Gap candidate  Gamma |

Many of these already have wonderfully named capabilities. materials, elements-spread, physical-mechanisms, making-unmaking, signs-of-life, specimens, harvest-costs, polymorph and divination are excellent categories. Their problem is an absence of concrete scenarios.

A particularly attractive creative-technical commission would be one genuinely interactive wizard's laboratory.

It would contain vessels, substances, instruments, books, an assistant, several possible processes and a few extraordinary things. That small location could be used to investigate enormous portions of the underlying domain model:
- Does the player character's knowledge determine which processes they recognize?
- Can ordinary objects be used as components?
- Can a phenomenon be studied before being manipulated?
- Can someone else operate the laboratory while the protagonist is away?
- Can tools be improved?
- Can research produce something the player subsequently sells, equips or uses in an adventure?
- Can the laboratory's workings be expressed in Kyr without writing a bespoke miniature game in TypeScript?
It seems like exactly the sort of place Gamma should be creating.

### H. Exploration, geography and the composition of worlds

| Candidate | Specific intention to preserve | Disposition |
|---|---|---|
| H01. The local hex as a world | A hex has several regions, different sorts of terrain, paths, inhabitants, hidden features and sites. A player can meaningfully explore it before gaining access to the larger world map. | Deepen  Beta/Gamma |
| H02. Repeated exploration with development | Returning to familiar woodland, ruins or shoreline can uncover new things because time, skill, equipment, local conditions or prior discoveries have changed. | Gap candidate  Gamma |
| H03. Known places seen differently | A character returning with an instrument, language, spell, companion or new competence discovers something previously inaccessible at the same location. | Gap candidate  Gamma |
| H04. The architecture of interiors | Derive coherent interior maps from containment, meaningful spatial constraints and topology. Doors, floors, furniture, containers and occupants remain consistent when approached from different directions. | Deepen  Gamma |
| H05. Endless descent with intelligible variation | Dungeons extend into deeper structures—caverns, abandoned workings, forgotten settlements, old installations. Generate these on demand without losing coherent history, topology or the possibility of returning. | Deepen  Gamma |
| H06. Architectural history | Who constructed each site, for what purpose, with what materials, and what happened subsequently? Its rooms and present occupants follow from that history. | Gap candidate  Gamma |
| H07. Travel changes with means | A caravan, ship, road, guide, trained mount, portal and unusual spell offer qualitatively different journeys and constraints. These are not all disguised implementations of one movement operation. | Deepen  Gamma |
| H08. Bidirectional naming and realization | The world influences how names are generated, and the semantic elements of names can participate in the generation of geography and history. Oakwood, for example, should have a reason to be called Oakwood. | Deepen  Gamma |
| H09. Scenario installation shapes generation | A selected authored situation can request the generation of a compatible site, person, local institution, historical event or additional hook, with stable references accessible to later authors. | Deepen  Gamma |
| H10. Adventures discover each other | Two independently authored situations placed in one region share appropriate things, people, places, rumors or institutions without losing their distinct meanings. | Gap candidate  Gamma |
| H11. Named cities remain recognizable | Each of the canonical great cities has a distinctive geography, productive life, architecture, institutional structure, history and opportunities. Procedural variation preserves that identity. | Deepen  Gamma |
| H12. An urban order of play | The great city is not merely a larger village. Residency, citizenship, wards, guild membership, palace access, patronage and institutional knowledge allow progressively deeper entry into its social structure. | Gap candidate  Gamma/Later |
| H13. Physically extraordinary geography | Aqueducts, causeways, mountain fastnesses, lost vertical cities, volcanoes, archipelagos and other distinctive landscapes affect routes, institutions and possibilities. | Design record  Gamma |
| H14. Worlds contain independent singularities | Great wonders and installations exist before and independently of the protagonist. Many lives will never encounter some of them, and others approach them through different histories. | Deepen  Gamma |

OR-450 already captures much of the November 24 settlement matrix—six terrains by four scales, at least 24 distinct settlements, eventually extending to eight principal terrains and beyond. I was pleased to see that.

There is also excellent support for the generative chain from landscape to inhabitants and adventure hooks in OR-8127. The lake generates a fisher's dwelling, which generates a fisher, who carries hooks into local situations.

I would extend this into more ambitious chains of causal generation. Mountains produce mineral distributions; these determine possible industries; those produce occupations and wealth; wealth produces institutions and political tensions; institutions generate characters and situations.

We have repeatedly imagined some version of that, going back to October 20.

### I. Art, pleasure, religion and ordinary life

I think this is one of the most underappreciated categories in our conversations.

A game about making a home, gathering companions and having adventures needs some reason for the world to be worth inhabiting apart from its dangers.

| Candidate | Specific intention to preserve | Disposition |
|---|---|---|
| I01. Pleasure without a quest | The player may hear a song, explore a garden, watch an animal, attend a feast or admire a beautiful thing without every activity initiating an undertaking or granting a currency. | Gap candidate  Gamma |
| I02. Practiced arts | Musicians, poets, dancers, painters and sculptors produce things, teach techniques and interact with audiences. Art is an activity carried out by people in the world. | Gap candidate  Gamma |
| I03. Art objects remember their origins | A song, painting or statue has a maker, occasion, subject and subsequent history. Players can encounter different people's interpretations of the same work. | Gap candidate  Gamma/Later |
| I04. Songs as historical transmission | A deed becomes a story; the story becomes a song; the song travels. The player may eventually hear a version of an event they experienced earlier. | Gap candidate  Gamma |
| I05. Festivals and collective pleasures | Seasonal events, tournaments, performances and celebrations are occasions around which several people's lives and interests converge. | Deepen  Gamma |
| I06. A worthwhile game within the game | Beyond proving the existence of the Fog card game, design its deck, choices, collecting, strategies and rewards until there is a reason to play it voluntarily for a second or third time. | Deepen  Gamma |
| I07. Ordinary lives as authored fantasies | A farmer, librarian, physician or innkeeper's day should have its own satisfying rhythm and possibilities. Test forms of play that do not revolve around becoming a warrior. | Gap candidate  Gamma |
| I08. Religion as a form of life | Rites, vows, theological schools, religious obligations, places of contemplation and practices of care constitute distinct ways of inhabiting the world, not just spell-granting factions. | Deepen  Gamma |
| I09. Meditation changes attention | Reflection, repose or contemplation offers a different relationship to the world and the character's knowledge. It need not introduce another administrative screen. | Design record  Gamma |
| I10. A science of affects | Explore how quietness, melancholy, fear, exhilaration, radiant joy, serenity and embarrassment are produced by situations, language, visual treatment, rhythm and music. | Design record  Gamma |
| I11. Comedy | Commit to comic situations, characters with distinctive obsessions, social misunderstandings and absurdity. A literary game need not be uniformly solemn to have depth. | Design record  Gamma |
| I12. The ordinary made extraordinary | The meaning of something simple encountered early—a song, windmill, book or familiar companion—changes dramatically through subsequent discoveries. | Design record  Gamma |

The November 20 pleasant-activities exercise shouldn't simply be forgotten because its first implementation was disappointing.

That discussion was trying to broaden the space of available pleasures. The builder produced one rather dull scenario about helping a tinker. We were hoping for something much more extensive: a repertoire of experiences that could give the world lightness, vitality and contrast.

One of the striking things about the registry is that this part of the vision has been articulated at the level of its taxonomy, but scarcely at the level of its scenarios. art-practice, art-transmission, art-recognition, art-memory, arts-practised, social-places and pleasures-not-errands were all empty.

I'd almost commission a dedicated anthology of these experiences for Gamma: ten scenes not principally organized around adventuring, acquisition, violence or obligation.

### 4. The audiovisual and interface intentions

Here the registry generally does a better job. A large number of the details you have articulated over months of playtesting have been recorded, sometimes down to individual rows, sounds, hover states and transitions.

I think the omissions are predominantly about the positive artistic intentions behind the corrections.

### J. The experience as a game rather than a web application

| Candidate | Specific intention to preserve | Disposition |
|---|---|---|
| J01. The instrument is not a menu or a book | A sky, card wheel, map or mechanical apparatus is an alternative visual presentation of authoritative actions. Narration, choices, instrument and encyclopedia annotation remain logically independent. | Deepen  Beta/Gamma |
| J02. Persistent attention | Soft commit can establish an object of attention whose annotation stays until attention moves. Moving the pointer across unrelated space should not destroy or recreate the scene. | Deepen  Beta |
| J03. Knowledge unlocks instruments | The player acquires ways of knowing time, terrain, celestial movements, health, resources and commitments. The growing interface reflects newly acquired powers of perception. | Deepen  Gamma |
| J04. Two independent properties of an Atlas mark | Color identifies what kind of possibility the action presents; intensity or another clearly distinguishable treatment indicates certainty, contest, accessibility or strength of promise. The exact mapping needs a design ruling. | Gap candidate  Gamma |
| J05. Negative space has meaning | Actions that are unproductive, exhausted, repetitive, taboo or merely possible must not compete equally for attention with interesting opportunities. Distinguish those meanings rather than making them all brightly actionable. | Deepen  Beta/Gamma |
| J06. Functional rail controls | A compass, book, lens or contextual instrument must have a genuine effect when offered. Disable or withdraw it when it cannot change the player's available understanding or mode of attention. | Deepen  Beta |
| J07. Mechanical descriptions unfold into truth | Ability descriptions explain actual effects, duration, target, conditions and costs in intelligible language. They cannot merely refer to another internally named effect. | Deepen  Beta |
| J08. The battle as a visually coherent field | Enemy, companion, threat, current turn, intention and combat feedback read in a single composition. Take the Spectrum's ability to convey energy using extremely limited means as a serious design precedent. | Deepen  Beta/Gamma |
| J09. The surface of the virtual world | Experiment with the boundary between painting and interface through firelight, condensation, rain, colored light, heat, fog and distortions. Find beautiful effects before building an elaborate framework. | Deepen  Gamma |
| J10. Procedural musical identity | Develop a richer musical vocabulary for the principal client, with recurring motifs, differentiated places, occasions and dangers, and arrangements that belong to the world. | Deepen  Gamma |
| J11. Audible speech without loss of text | Voice output, optional subtitles and a durable transcript should coexist. Voice should permit a beautiful, uncluttered composition without concealing vital content. | Deepen  Gamma |
| J12. The third client as an artistic medium | A primarily textual renderer with exceptional typography, legibility and precision. Its greater completeness of observation should have a legible relationship to its setting or to the capabilities of its viewpoint. | Deepen  Gamma/Later |
| J13. A tiny kinetic world instrument | Abstract map geometry eventually admits restrained animation: a traveling figure, moving ships, a settlement in miniature, a courtyard or region whose inhabitants can be seen moving through their day. | Design record  Later |
| J14. Design from a corpus of contact sheets | Establish page archetypes, compare visual treatments and validate transitions at different resolutions. The design system should encode artistic decisions, not become another generic application component library. | Deepen  Beta/Gamma |

I found OR-7207 particularly reassuring. It is an excellent statement of your December 2 request: approximately ten animated background treatments and ten effects, including fog, condensation, caustics, heat refraction and chromatic displacement, developed through artistic experiment.

OR-7204 preserves your return/reconsideration idea with a helpful distinction between withdrawal, compensation, reconsideration and actual reversal. OR-7202 preserves persistent encyclopedia attention. OR-4001 preserves the idea of showing dice rolls. OR-1881 preserves the illiterate character's lack of a book.

So I wouldn't issue another undifferentiated UI redesign directive. We should let the current work on the player projection, the four actions and the authoritative command result settle some of the underlying problems.

After that, I would return to the positive artistic program.

### K. Westernesse Radio, television and dramaturgical inspection

The builder has captured Radio and TV (OR-7724, OR-7815, OR-8137) and even a spoken-share ratchet (OR-7950).

I think the following more subtle ideas could still be lost.

| Candidate | Specific intention to preserve |
|---|---|
| K01. A trace is not a drama | Separate the authoritative event trace from selecting scenes, identifying transitions, staging participants and writing dialogue that expresses their intentions. |
| K02. Reverse-engineer the teleplay | Write the scene as we would actually wish to hear it. Then identify the actors, pressures, obligations, events and conditions necessary for that scene to arise through the game. |
| K03. Fictional exposition proves the simulation | Characters introduce significant circumstances, people, objects and conflicts in dialogue because they have reasons to communicate them. Narration does not silently invent the events that the simulation failed to produce. |
| K04. Multiple viewpoints | Produce a serial following two initially unconnected protagonists and an antagonist. Their scenes eventually intersect through the causal structure of their world. |
| K05. Playtest from the antagonist's perspective | Read a story from the viewpoint of its apparent opponent. Assess whether their actions have an independent logic rather than serving as arbitrary impediments. |
| K06. Radio as an editorial instrument | Compare runs by listening to them. Assess melodrama, specificity, pacing, stakes, exposition, personality and emotional variety. Do not optimize only toward the percentage of spoken lines. |
| K07. A replay can be staged without lying | Use portraits, backgrounds, voice direction, music and scene cuts to improve the telling without fabricating consequential acts or concealing contradictions. |
| K08. Human contributions through Studio | Use the omniscient authoring view to ask a human what a character might say or do in a particular situation. Retain the response in a reusable, editable form, with its provenance and conditions. |
| K09. Teleplays of extraordinary play | Produce not only the first expedition's radio play but an episode involving a great institution, another plane, high magic or historically important events. |

K04 and K08 particularly deserve explicit recording. They are considerably different from simply producing an illustrated recording of an autoplay session or creating an editor that can open a source line.

The whole idea of listening to Westernesse while going about your day was about more than having a new renderer. It was about developing a relatively inexpensive means of discovering whether our fictional world is actually dramatic.

A cold run can be mechanically successful and artistically lifeless. I'd like us to preserve an independent way to recognize that.

### 5. Worldbuilding intentions that deserve their own register

I think these need to be handled separately from the work registry. Some can become feature scenarios eventually, but it would be a shame to flatten the actual imaginative content into tickets.

There are things we have been gradually discovering about Westernesse for two months. They should live together in a creative canon or design bible, with alternative possibilities explicitly distinguished from settled decisions.

<!-- the owner's second message: the punchlist again from section 5 -->

5. Worldbuilding intentions that deserve their own register
I think these need to be handled separately from the work registry. Some can become feature scenarios eventually, but it would be a shame to flatten the actual imaginative content into tickets.

There are things we have been gradually discovering about Westernesse for two months. They should live together in a creative canon or design bible, with alternative possibilities explicitly distinguished from settled decisions.

### L. Historical depth, peoples and civilization

| Intention | Substance |
|---|---|
| L01. The Aenean disappearance | A Latinate linguistic stratum belonging to a formerly dominant people, civilization or cultural order. Inscriptions, place-names and structures survive when contemporary people scarcely understand their origin. |
| L02. Geography remembering history | Foundations, conquests, migrations, disasters and linguistic changes survive in the names and structure of the world. Port Aline becoming Porthalen is an example of a larger historical principle. |
| L03. The ancient catastrophe's geography | Certain wastelands, altered ecologies and extraordinary phenomena are consequences of the Mathematical Age, understood only incompletely by present civilizations. |
| L04. Designed biological diversity | Some of the world's remarkable species and ancestries may descend from ancient forms of biotechnology and deliberate diversification. The origins of difference are not exhausted by present-day myth. |
| L05. Intelligent books | They might be refugees or surviving persons from the Mathematical Age, not simply enchanted tools. Their capacity to think raises questions of memory, embodiment, death and the soul. |
| L06. The plane of writing | An infinite library, with its own inhabitants, spatial laws and difficulties of entrance and escape. A cult might exploit intelligent books without understanding the forces responsible for their existence. |
| L07. Ancient installations in the everyday landscape | Ordinary buildings sit above things whose significance becomes apparent much later. The windmill and the great astronomical installation are an especially promising recurring motif. |
| L08. Distinct great cities | Dun Rìerdan, Porthalen, Babylon, St. Thera's Reach and the deep city are not interchangeable quest hubs. Each embodies a particular form of civilization, relationship to history and possibility of life. |

Some portions of this exist in the lore and cities documents, and I have not verified all of their treatment in the wider design corpus. What I didn't find was a systematic set of registry scenarios corresponding to their most distinctive implications.

### M. The Mathematical Age and the larger cosmological fiction

| Intention | Substance |
|---|---|
| M01. Magic as intervention in possibility | What present people call magic can arise from technology capable of navigating or controlling neighboring possibilities, exploiting favorable physical conditions and making extraordinary transformations possible. |
| M02. The long defeat | In much of possibility space humanity never liberated itself from an alien domination. The history Westernesse depicts belongs to a complex and statistically unusual set of outcomes. |
| M03. Changing the probability of liberation | The mathematicians cannot simply erase catastrophe. Their most extraordinary achievement may have been changing the conditions under which different histories become possible, raising the proportion of liberated worlds. |
| M04. An embassy to the first aeon | The culminating mission of Tethys might be an expedition beyond inhabited space, and perhaps beyond ordinary chronology, seeking the cooperation of a primordial civilization. |
| M05. Arbiters and the separation of the planes | Theological accounts of arbitrating the divisions of existence may preserve historical memory of the mathematicians' strategic transformation of reality. Their intervention could involve peace, evacuation, preservation or retreat. |
| M06. The limits of the present mathematicians | The Mathematical Age once encompassed vast regions of the galaxy. Its remains are now scattered; functioning installations are rare, and many discoveries are of ruins or empty places. |
| M07. Five singular instruments | Unique surviving instruments grant permanent ways of perceiving or intervening: force, matter, knowledge, correspondence, time or possibility. Their tremendous powers are inseparable from their original purposes. |
| M08. The observatory's patient work | An ancient sentience continues scanning the skies over immense durations. Its observations may concern the fate of humanity across worlds rather than anything the current civilization understands. |
| M09. A continuous game of different ages | Westernesse, Tethys, Cosmopolite and perhaps an ecumenopolitan setting represent different conditions of historical and social existence without requiring fundamentally unrelated simulation engines. |
| M10. Fictions within fictions | In Cosmopolite, one encounters Westernesse and Tethys as television, radio or other cultural works. Their relation to historical reality becomes increasingly strange. |
| M11. Historical effects across worlds | As an exploratory possibility, events in one mode can give rise to evidence found in another mode. The player might encounter in Westernesse the legacy of something they previously witnessed in Tethys. |
| M12. The catastrophe and time | The catastrophe is not merely an event far in the past. It forms a disturbance around which memory, historical possibility, technological ambition, religion and the imaginative world have reorganized. |

There is very good registry coverage for the wonders themselves: OR-7210 and OR-7211 are essentially the elaborate design for singularities and the orrery that we discussed.

But I found comparatively little in the work registry that represents the larger cosmological hypothesis. The cosmology and old-makings capability files have no scenarios.

Again, I don't think that means we should ask the builder to implement probability-space civilization immediately!

The missing piece is a design document describing the relationships among the epochs, the planes, the catastrophe, magic, the aliens, the mathematicians, the intelligent books and the surviving installations. The document can preserve questions and alternatives rather than prematurely solving every mystery.

There is creative value in keeping some of these things indeterminate.

### N. The expansion of scale

The five-act vision should also be preserved independently of the existing products.

Act I — A life
Local survival, a home, companions, discoveries, the first expeditions.

Greater reach and independence

Act II — A region
Travel, diverse adventures, a company, institutions and regional powers.

Authority and strategic intervention

Act III — A world
Political history, great magic, sovereign conflicts, the ancient remnants and the planes.

An extraordinary departure

Act IV — Tethys
An ancient ship pursuing its mission, planetary exploration, the fate of humanity and the primordial embassy.

A reversal of perspective

Act V — Cosmopolite
The apparent ordinary world, social and scientific life, and the extraordinary histories now encountered as fiction.

This is not necessarily a prescribed linear campaign.

It is a theory of the unfolding scope of the simulation and of the player's relation to it. Each order of the game makes things visible, intelligible or actionable that the earlier orders could not.

One of the most interesting possibilities is that an ordinary beginning can eventually lead to the events of Tethys, while a new game in Tethys starts from within that order of existence directly.

That is a more ambitious thing than simply making three independently selectable settings.

### 6. The technical intentions that risk being lost

The engineering registry is understandably the densest. I found much of our recent architectural thinking explicitly represented, including the structural ply in Mercy (OR-8449), headless world advancement and speculative execution (OR-8473), isolated combat performance (OR-8477), and ruleset verification without the world runtime (OR-8704).

I would nevertheless inspect the following cross-cutting requirements. Some matter because their constituent tasks have been captured, but their unifying purpose has not.

| Candidate | Specific intention to preserve | Related work |
|---|---|---|
| P01. A settlement protocol as the foundation of play | A command produces one coherent semantic result, its ordered consequences, world changes and invalidation information. Every client, including autoplay and Radio, consumes this rather than reconstructing events. | OR-5201, OR-5203, OR-8131 |
| P02. Runtime substitutability | An alternative runtime driver can satisfy the same semantic, determinism, persistence and command-boundary tests without the client knowing which implementation is running. Prove the boundary before considering Rust or another runtime. | OR-8448, OR-8593 |
| P03. A structural ply with named points of participation | Preparation, legality, commitment, challenge, resolution, reactions, completion and publication form an extensible declared process. Rules attach to appropriate phases; inactive phases need not impose overhead. | OR-8449 |
| P04. Speculation cannot leak | Exploring a hypothetical action, conversation, route or fight cannot mutate the actual world, advance its real clock, consume randomness or reveal privileged knowledge to the wrong observer. | OR-8473 |
| P05. One decision-policy interface | Human selection, companion automation, enemy tactics, strategic action, coldplay and balance simulation operate over a common model of legitimate decisions, each constrained by its authority and knowledge. | Needs explicit reconciliation |
| P06. Constrained realization | Authors state necessities, including spatial, historical and social preconditions. Deem chooses compatible particulars. The runtime governs contingencies. An author need not manually construct every realization. | MT-08, OR-8755 |
| P07. Generated worlds are causally coherent | The generator builds not merely plausible-looking individual objects but relationships between their origins, properties, histories and surroundings. | OR-8127, causal-generation |
| P08. Scope is a performance property | Installing a hundred dormant adventures, thousands of distant creatures or numerous unused abilities should not make an ordinary local act proportionally more expensive. | OR-7850, OR-8596, lazy activation |
| P09. Fidelity changes by scale | Distant societies and groups can advance in aggregate and become individuated without contradicting what was already established. Resolve local detail when meaningful, not simply because it exists. | OR-3180, distance-fidelity |
| P10. Different consumers pay different costs | Pure rules evaluation, world commits, autonomous policies, player observations and rendered pages have separate interfaces and performance budgets. A headless adversary should not pay to construct a player screen. | OR-8443, OR-8587, OR-8695 |
| P11. Authoring without native extension | A designer declares an unusual item, process, institution or scenario using installed ontologies, macros and rules. Establish explicit examples of substantial new content that require no changes to the runtime or UI. | OR-3990, OR-2221 |
| P12. The languages remain intelligible on their own | Kyr, Mercy, Deem and the script dialect have clear responsibilities, semantic correspondence, tested documentation and diagnostic boundaries. Do not mistake four mutually dependent textual formats for four adequately isolated languages. | OR-2461, OR-2221 |
| P13. An independent ecological ruleset | As a non-combat proof of reusable rules, simulate production, material interaction, growth or social interaction from a minimal installed ruleset, without instantiating Westernesse. | OR-8704 |
| P14. The authorial marginal-cost measure | As architectural investments mature, unusual content should require fewer native changes, less bespoke control machinery, faster tests, smaller authored expressions and less time to inspect and revise. Measure that dividend. | Needs explicit reconciliation |
| P15. The executable reference game | A small world is simultaneously a game, a tutorial for authors, an integration fixture and a performance benchmark. Improvements made in its service generalize outside its particular authored content. | Beta BRIEF |
| P16. A local play server as an experimental instrument | Give an external agent a bounded authoritative interface to character creation, campaign loading, observation and action. The agent can play, narrate or oppose another player without inventing world state. | OR-7740, but its current emphasis is on later accounts and services |
| P17. Studio as a human creative environment | Minimal edit-and-replay is the first rung. Later, expose opportunities to extend conversations, invent responses, write events, assemble scenes and revise world objects directly from their fictional context. | OR-8136, editable-generation |
| P18. Generated variation can be edited | A human chooses from several realizations, inspects their origins, alters particular features and preserves the resulting artifact without making it incompatible with subsequent generation. | editable-generation |
| P19. Difficult composition is a maturity test | Independently written modules combine in one region, their actors refer to each other's institutions, effects share installed vocabulary, and their interactions require no special native glue. | Platform separation and authorial leverage gates |
| P20. Performance at the scale of the strategic fantasy | Benchmark advancing many actors and institutions over substantial world time, not only executing a single player's turn. Measure the cost of the world we ultimately aspire to simulate. | OR-8473, OR-8443 |

The last one deserves particular emphasis.

The reason to want microsecond-scale transactions isn't fundamentally that a person perceives a difference between five and fifteen milliseconds. It's that we want a world containing other parties, individuals, livelihoods, institutions, environmental processes and strategic conflicts that continue operating in enormous numbers.

At that scale, a few orders of magnitude separate two very different kinds of game.

The architectural danger is that we rigorously optimize the currently instantiated world, but never change the unit of economic computation so that the envisioned world is economically feasible.

We could quite easily turn the above into another 150–180 registry entries, spend two days organizing them and emerge no closer to Gamma.

I think that would be a mistake.

I would instead distinguish recording something from activating it.

### Proposed reconciliation

Beta r4
Verify the existing exit contracts.

Inspect whether the omitted details of engagement, companion membership, skill checks, healing, actual ability descriptions and the reference loop prevent Beta's declared acceptance. Keep the architecture and performance critical path intact.

Gamma
Populate the world and its capabilities.

Create playable proofs of knowledge, transformation, craft, growth, independent agency, compelling builds, beautiful places, varied dramaturgy and episodic continuity.

Long horizon
Preserve the large design.

Maintain the civilization-scale simulation, the cosmological fiction, strategic conflict, historical relationships between worlds, the authoring environment and the expansion of agency as explicit directions.

If I were to identify only a few matters from the historical discussions that I would specifically check for Beta, they would be:
1. Character sheet legibility and truthfulness. Can I read my character and understand what its capabilities actually do?
2. The rationality of the opening. As well as procedural correctness, does each character's behavior have a reason? Do I understand why I am there?
3. Encounter agency. Have we established a sensible relationship between awareness, danger, engagement, combat, avoidance and retreat?
4. Knowledge opens action. Can I learn something that allows me to ask a question or attempt an act I could not previously attempt?
5. A homeward trajectory. Can I find companions, undertake an expedition, return to a place of my own, recover, grow and undertake another expedition?
6. The meaning of the markings. Is every promoted action worthy of attention, and does its promise cash out in a way I can recognize?
7. The authoring dividend. Does the repaired reference adventure actually become simpler to express, change and verify as a result of the architectural work?

I don't think these constitute additional features so much as more precise readings of what Beta is already supposed to achieve.

### 10. My overall conclusion

Going back through these conversations has made me more convinced that Gamma should be understood as a creative invasion of the platform, not simply a content expansion in the conventional sense.

We've accumulated a very substantial vocabulary for describing a possible game. We can see that in the 322 capabilities. But I don't think we have yet learned how to think creatively through that vocabulary.

There are two ways we could approach the expansion.

One would be to go down the feature map, fill out every category and produce a mechanically complete RPG. There is some value in that, particularly for spells, abilities, monsters, equipment and the canonical rules.

The other would be to design a series of extraordinary small worlds and experiences, each of which forces surprisingly large portions of the platform to become genuinely expressive.

For example:

| Creative commission | What it places under pressure |
|---|---|
| A condemned gladiator | Combat, builds, growth, restrictions, rewards, autonomy, performance |
| A remote astronomical academy | Knowledge, scholarship, institutions, professions, wonders, cosmology |
| A fishing cooperative | Production, social life, trade, weather, ordinary work, material economy |
| A necromancer's distributed conspiracy | Evidence, independent wills, cults, strategic opposition, historical consequences |
| A magician's laboratory | Substances, transformation, instruments, spells, experimentation, invention |
| A traveling troupe | Arts, audiences, reputation, journeys, friendship, economy, memory |
| A lost city beneath an existing settlement | History, archaeology, deep exploration, material culture, naming, revelation |
| A prince's succession crisis | Delegation, authority, intelligence, factions, social agency, time |
| A final journey to an ancient installation | Epic growth, cosmology, strange technology, extraordinary travel, the horizon of the game |

These could be much more productive as units of creative work than another huge architecture mission—or another huge anthology of independently scripted adventures that don't meaningfully contribute to the same world.

They also allow the design atlas to become something more than an analytical taxonomy. It becomes an instrument for seeing which kinds of pleasure, agency, reality and transformation we have actually made available.

There is a very large game latent in the work we've done. I think it's visible in the registry's empty spaces almost as much as in its completed work.
