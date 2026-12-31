# A pattern language for architectural forms (the owner, 30 December, late)

> I'd like you to try to design a pattern language for architectural forms -- here's some ideas there

What follows was pasted with it, and is kept whole. Left out are three small pictures that stood beside its links, and its
headings are set lower to stand under this one.

## The paste

These latest experiments suggest something even more interesting than the previous set.

The first set demonstrated variations in architectural **form**. This set demonstrates variations in architectural **history**.

It's recognizably the same building throughout. We can see what has happened to it: abandonment, fire, flooding, subsidence, conversion into a granary, fortification, incorporation into a great house, and eventual reclamation by the forest.

That's a remarkably good direction for Deem. Imagine generating a world in which buildings possess recognizable origins, but what you actually encounter is the result of several centuries of transformations.

You might eventually become quite good at identifying what a ruin *used to be*.

And the ruin's original architecture could help you infer where something ought to be concealed.

I think we can develop a fairly substantial design language from this.

### **I. An architectural pattern language**

There are some interesting precedents for what we're contemplating.

Christopher Alexander and his collaborators, in *A Pattern Language*, describe architecture through recurring relationships that can be composed at different scales. Their patterns concerning circulation, hierarchies of open space and courtyards are especially relevant to us: they concern the organization of movement and activity rather than simply the outward appearance of buildings.



From procedural game design, Joris Dormans's work on generating missions and spaces using distinct generative grammars also seems pertinent. We have a slightly different emphasis, because we want spaces to exist independently of any particular mission imposed upon them, but the separation between functional structure and spatial realization is valuable.



I would like Deem to operate at several different levels:

| Level                     | Concern                                    | Example                                  |
| ------------------------- | ------------------------------------------ | ---------------------------------------- |
| Topological primitives    | Elementary organization                    | Path, cycle, branch                      |
| Architectural patterns    | Meaningful relationships between spaces    | Courtyard, gatehouse, thoroughfare       |
| Building typology         | A family of related architectures          | Monastery, castle, academy               |
| Complex                   | Recursive composition of building types    | University campus                        |
| Urban fabric              | Composition of public spaces and complexes | Walled city                              |
| Historical transformation | Change to existing architecture            | Ruination, occupation, extension         |
| Spatial realization       | Geometry, material, decoration             | Illustrated map or roguelike environment |

The first six could largely operate upon abstract world structure. The seventh belongs primarily to the downstream spatial instrument.

And I wouldn't necessarily implement these as seven architectural subsystems. They are seven useful orders of composition within Deem's existing generative facilities.

### **II. The fundamental topological primitives**

We discussed some of these previously, but I would extend the vocabulary a little.

**Spine**

Principal progression

**Circuit**

Continuous circulation

**Hub**

Shared center

**Branch**

Differentiated exploration

**Braid**

Alternative approaches

**Enclosure**

Successive thresholds

**Lattice**

Redundant connections

**Stack**

Vertical development

**Constellation**

Distributed complexes

These operations should be capable of recursive composition.

A node in a lattice might itself contain a courtyard. A node in a courtyard might contain a tower. A tower might contain a vertical stack. A chamber at the bottom of the stack might expose a connection to an entirely different topological complex.

And those operations should not imply particular graphical forms. A circuit isn't necessarily circular. A spine need not be a straight corridor. A stack could consist of several underground strata extending across a very irregular area.

The topology establishes the relationships. Geometry realizes them.

### **III. Architectural patterns: the meaningful building blocks**

The next level is the one I think we should really concentrate on for a design atlas.

These aren't simply graph shapes. They're patterns that express the reasons human beings organize spaces in particular ways.

#### **Patterns of circulation**

| Pattern               | Architectural meaning                                          | Examples                            |
| --------------------- | -------------------------------------------------------------- | ----------------------------------- |
| Thoroughfare          | A principal route connecting important places                  | City street, palace gallery         |
| Processional approach | A route whose successive spaces increase in significance       | Temple entrance, ceremonial avenue  |
| Passage               | A relatively narrow connection between larger spaces           | Corridor, tunnel, alley             |
| Circuit               | A route permitting return without retracing every step         | Cloister, market block              |
| Crossroads            | Intersection of several significant routes                     | Village center, dungeon junction    |
| Bypass                | Alternative access around an important obstacle                | Servants' passage, concealed tunnel |
| Causeway              | A restricted connection across otherwise difficult terrain     | Island temple, marsh fortress       |
| Stairwell             | Vertical connection between independent realms                 | Tower, catacombs                    |
| Landing               | Transitional space distributing vertical and horizontal access | Palace floors, mine levels          |
| Promenade             | A route intended partly for experience and observation         | Garden walk, waterfront             |

#### **Patterns of enclosure and access**

| Pattern           | Architectural meaning                                             | Examples                                  |
| ----------------- | ----------------------------------------------------------------- | ----------------------------------------- |
| Perimeter         | A boundary separating an interior territory from its surroundings | City walls, fortified enclosure           |
| Gatehouse         | A protected, socially or militarily controlled threshold          | Castle entrance                           |
| Nested enclosure  | Successively more restricted domains                              | Inner bailey, temple sanctum              |
| Forecourt         | Transitional space before formal entrance                         | Palace, academy                           |
| Threshold chamber | A space that mediates passage rather than merely connecting       | Vestibule, guardroom                      |
| Sanctuary         | A privileged interior realm                                       | Shrine, protected refuge                  |
| Bastion           | A defensible space commanding surrounding territory               | Wall tower, frontier outpost              |
| Restricted wing   | Spaces accessible to particular people or roles                   | Private apartments, archive               |
| Concealed annex   | A subordinate environment whose entrance is not apparent          | Hidden treasury, clandestine meeting room |

#### **Patterns of activity and gathering**

| Pattern          | Architectural meaning                                   | Examples                    |
| ---------------- | ------------------------------------------------------- | --------------------------- |
| Great hall       | A principal shared interior space                       | Feasting hall, throne room  |
| Courtyard        | An outdoor center surrounded by affiliated structures   | Monastery, college          |
| Commons          | Public territory supporting multiple activities         | Village green, campus       |
| Market           | A center of economic circulation                        | Market square, bazaar       |
| Cell cluster     | Repeated small spaces organized around a larger realm   | Dormitories, monks' cells   |
| Workshop court   | Productive spaces sharing resources and circulation     | Smithies, artisans' quarter |
| Garden enclosure | A cultivated environment with a degree of privacy       | Physic garden, noble estate |
| Residential wing | A cluster of domestic spaces with differentiated access | Palace, barracks            |
| Forum            | A space for assembly, debate or collective decisions    | Senate, university hall     |

#### **Patterns of storage and infrastructure**

This category is particularly important if we want settlements and institutions to function rather than merely look convincing.

| Pattern                       | Purpose                                                                |
| ----------------------------- | ---------------------------------------------------------------------- |
| Reservoir                     | Collection and storage of water                                        |
| Granary                       | Accumulation and distribution of provisions                            |
| Depot                         | Staging materials for transportation                                   |
| Service yard                  | Handling goods and activities that needn't occupy formal public spaces |
| Processing chain              | Several connected spaces performing successive transformations         |
| Stable or transport enclosure | Housing and servicing means of transportation                          |
| Drainage network              | Removing material or water from occupied spaces                        |
| Archive                       | Persistent organization of knowledge and records                       |
| Utility passage               | Access supporting maintenance, service or supply                       |

These give architecture a relationship to the profession and economic systems.

A smithy shouldn't merely contain a forge. There should potentially be somewhere to receive raw materials, somewhere to store them, a working area, and some means by which the finished products reach the market.

That functional architecture supplies excellent opportunities for the simulation to operate.

#### **Patterns of depth and mystery**

| Pattern           | Purpose                                                               |
| ----------------- | --------------------------------------------------------------------- |
| Antechamber       | Establishes a transitional approach to something significant          |
| Vault             | Protects a valuable resource                                          |
| Crypt             | Contains remains and historical evidence                              |
| Deep gate         | Controls passage between major subterranean regions                   |
| Convergence       | Several explorative routes lead toward a significant destination      |
| Refuge            | A potential place of recovery within a dangerous environment          |
| Lost level        | A stratum separated from ordinary circulation                         |
| Hidden continuity | Apparently unrelated structures form part of the same ancient complex |
| Singular chamber  | A place organized around a unique object or phenomenon                |
| Abyss             | A major environmental feature separating territories                  |

I think we could eventually produce a catalogue of fifty to a hundred such patterns.

But a dozen carefully implemented patterns would already give us a surprising amount of architecture.

### **IV. The pattern of progressively restricted realms**

There is one particular idea from the architectural literature that I find extraordinarily pertinent to our navigation difficulties: reaching a destination by passing through a hierarchy of recognizable circulation realms. Alexander's treatment of this principle applies it to both buildings and collections of buildings.



Imagine approaching Dún Ríerdan's royal palace.

You move from the region to the city, from the city to its royal quarter, from the quarter to the palace precinct, from the precinct into the palace, from the palace into its private wing.

Each realm possesses its own identity, and each threshold means something.

**Countryside**

**City**

City gates

**Royal quarter**

**Palace**

Great hall

Formal reception

Private wing

Household access

Service court

Servants' circulation

Royal sanctuary

Restricted access

Nested architectural realms provide both spatial orientation and socially meaningful thresholds.

I would like the menu-based player to reflect this organization too.

Going back from a private wing should return you to a recognizable parent realm. Reaching the city from the surrounding region should not suddenly confront you with every available person and object in every building.

The architectural pattern language is therefore not just a way of producing maps. It can fundamentally improve the intelligibility of the action menu.

And it gives us a way of progressively revealing the world without artificially hiding its underlying existence.

### **V. Composing an actual castle**

Let's try to think of a castle not as one enormous template, but as a composition of patterns we have already identified.

A modest motte-and-bailey-inspired complex could consist of:

- An exterior approach and associated settlement.
- A controlled perimeter.
- A gatehouse.
- An enclosed lower court.
- A service and accommodation cluster.
- A restricted approach to the elevated stronghold.
- A keep with several vertical levels.
- A secure inner chamber.

Then add an independent provisioning network. The inhabitants require food, water, equipment, shelter and storage.

Illustrative composition of a fortified perimeter, lower enclosure, service clusters, controlled inner threshold and stronghold. Each constituent can itself be realized as a subordinate Deem template.

What's interesting is how much of this can be generated from fairly simple compositional relationships.

And you can immediately start asking architectural questions:

- Does the provisioning route pass through the residential quarters?
- Can defenders move between defensive positions?
- Where do visitors wait?
- Which routes are available to servants and inhabitants?
- Where can the population retreat if the lower enclosure is taken?
- Is there access to water inside the stronghold?

These are meaningful constraints. They are not requests for a particular arrangement of pixels.

And different answers would produce quite different castles.

### **VI. Composing a city**

Cities should work much the same way, but now our basic components are themselves complexes.

I would begin with three broad settlement families.

| Settlement family    | Structural organization                                   |
| -------------------- | --------------------------------------------------------- |
| Road settlement      | Buildings and activities arranged along a principal route |
| Market settlement    | Convergence of roads around a shared economic center      |
| Fortified settlement | One or more enclosed realms with controlled access        |

Then a city might develop through combinations of these.

A principal thoroughfare connects the western and eastern gates. Several quarters attach to it. Each quarter possesses a local center and some characteristic institutions. The palace occupies its own enclosure. The waterfront connects to a separate network of warehouses and piers. The university takes the form of several affiliated campuses.

And one of the loveliest things would be to generate cities with a consciously differentiated urban fabric.

| Quarter             | Dominant patterns                                          |
| ------------------- | ---------------------------------------------------------- |
| Royal quarter       | Processional avenues, enclosures, formal courtyards        |
| Commercial quarter  | Markets, arcades, intersecting thoroughfares               |
| Artisan quarter     | Workshop courts, service yards, processing chains          |
| Religious quarter   | Sanctuaries, gardens, pilgrim accommodations               |
| Academic quarter    | College courts, libraries, laboratories                    |
| Residential quarter | Local streets, domestic clusters, common spaces            |
| Harbor quarter      | Depots, causeways, piers, service circulation              |
| Poorer outskirts    | Incremental extensions, irregular access, shared resources |

We can retain significant variation within each of these.

I also want us to resist the temptation to generate cities solely from a single master plan. Some of them should have grown around an ancient fortress. Some around a ford. Some around a market. Some might have swallowed several formerly independent settlements.

Dún Ríerdan could be a particularly compelling example of this kind of historical layering.

### **VII. Campuses and institutions**

Campuses are especially interesting because they're compositions of relatively autonomous buildings brought together by shared institutional activity.

An academy might possess:

- A principal assembly hall.
- Several colleges.
- Libraries.
- Residential courts.
- Laboratories.
- A garden.
- A shared dining hall.
- An observatory or another specialized installation.
- Restricted research facilities.

The parent Deem template can determine the academy's wealth, disciplinary focus, population, culture, age and prestige.

Each subordinate template inherits those characteristics.

A wealthy academy specializing in astronomy might construct a magnificent observatory and extensive scholarly residences. A poor religious academy devoted to preservation of manuscripts might possess a relatively modest residential complex organized around a particularly important archive.

The pattern language is shared. The function of the institution determines its realization.

And from a gameplay perspective, each part of the campus should ideally supply a meaningful aspect of scholastic life.

You don't merely visit the academy. You attend lectures, consult somebody in their study, enter restricted collections, participate in debates, visit laboratories, find accommodation, submit work and gradually develop a position within the institution.

That structure could sustain many of our noncombat character careers.

### **VIII. Deep dungeons need more than layers**

I think we should be particularly careful about designing deep dungeon architecture.

A fifty-level sequence of disconnected generated maps would be an improvement over shallow structures, but it wouldn't fully realize the fantasy of exploring an enormous underground territory.

I want the levels to belong to something.

Possibly something that has developed over several distinct historical periods.

Several independently composed architectural strata, connected through ordinary descents, later-discovered routes and historically unrelated structures.

Moreover, the dungeon's vertical depth should not be its only depth.

We can have:

- Regions that extend substantially across a single level.
- Independently inhabited territories.
- Multiple entrances from the surface.
- Unconnected pockets that become accessible through discovery.
- Long-distance shortcuts.
- Places that connect to different depths.
- Subterranean roads linking separate dungeon complexes.
- Entire settlements or refuges within the greater underground geography.

And somewhere there ought to be a meaningful frontier.

You know that your party is reasonably capable of navigating the upper crypts. You've heard about the underground sea. You have found an entrance to the ancient installation but cannot open it.

That supplies the player with the prospect of a long-term adventuring career.

Importantly, this is still largely a matter of recursive composition, connection and historical context. We don't need to hand-author every dungeon level.

### **IX. Historical transformation: perhaps the most exciting part**

Returning to the image you shared, I think these transformations deserve their own place in the pattern language.

The granary is particularly interesting because it isn't a ruined temple. It is a temple whose purpose has changed.

Imagine a world in which Deem could compose something like the following sequence:

1. A small ancient shrine is constructed.
2. A monastery develops around it.
3. The monastery becomes prosperous and extends its residential wing.
4. A war causes the abandonment of the complex.
5. The local population converts its courtyard into a granary.
6. A noble household acquires it and constructs a great house alongside it.
7. The ancient shrine continues to exist beneath the authority of the new owners.

Now the architecture is almost a historical document.

And the different periods of its existence have left behind different objects, relationships, spatial arrangements and bodies of knowledge.

I would begin building tables of historical transformations along these lines.

| Transformation | Structural operation                      | Further implication                        |
| -------------- | ----------------------------------------- | ------------------------------------------ |
| Abandonment    | Remove occupants and portable possessions | Loss of maintenance and social function    |
| Fire           | Damage structures in an affected region   | Blocked routes, exposed interiors          |
| Flooding       | Change traversability and environment     | Boat access, submerged objects             |
| Subsidence     | Disrupt sections and connections          | Lost rooms, newly exposed strata           |
| Fortification  | Add or restrict thresholds                | New defensive and access arrangements      |
| Conversion     | Change the function of existing spaces    | Different population and activities        |
| Expansion      | Attach a subordinate complex              | New facilities and circulation             |
| Partition      | Divide a formerly unified space           | Additional tenancies or jurisdictions      |
| Consolidation  | Merge smaller spaces                      | Larger storage or production areas         |
| Excavation     | Expose previously inaccessible structure  | New vertical connections                   |
| Occupation     | Assign control to a new population        | Changes to security and use                |
| Reclamation    | Increase environmental intrusion          | Roots, vegetation, erosion, altered access |
| Restoration    | Repair selected damaged features          | Revival of earlier capabilities            |

I think the key principle is that **historical transformations operate upon an existing structure rather than generate an unrelated replacement**.

That lets us preserve identity and provenance.

And ultimately, I would like some of these transformations to be available to the player through actual construction, magic, warfare or economic development.

If the world generator can transform a temple into a fortress, why shouldn't a sufficiently capable character do something similar during play?

### **X. What must Deem provide?**

I would hesitate to prescribe new syntax without inspecting the current implementation. But conceptually I think we need surprisingly few new facilities.

| Facility  | Purpose                                                        |
| --------- | -------------------------------------------------------------- |
| Generate  | Produce a topology according to a selected strategy            |
| Compose   | Connect subordinate structures through compatible ports        |
| Refine    | Replace or elaborate a node with a more detailed realization   |
| Annotate  | Assign architectural functions and contextual properties       |
| Analyze   | Derive depth, access, connectivity and strategic relationships |
| Transform | Apply historical or functional changes                         |
| Validate  | Verify architectural and traversal constraints                 |

And these operations should act upon values that the ordinary Deem expression and composition machinery can manipulate.

A high-level template can choose a cultural tradition, building type, functional requirements, scale and historical trajectory. Its children inherit that context, generate their own particulars and expose meaningful connection points.

We shouldn't need a different generator for every building typology.

The actual geometric realization remains a downstream problem. There is separate procedural-generation research on realizing dungeon layouts through spatial constraints, which reinforces the usefulness of keeping this distinct from the authoritative topological plan.

#### **What I would ask a builder to try**

### Deem: Architectural pattern language and historical composition

Extend the current architectural experiments toward a reusable pattern language within Deem.

Do not introduce a separate architectural specification syntax. Develop ordinary composable topological values and operations within the existing JSON-based generative system.

Distinguish:

1. Graph primitives and compositional operations.
2. Semantically meaningful architectural patterns.
3. Building typologies assembled from those patterns.
4. Recursively composed complexes and settlements.
5. Historical transformations applied to existing structures.
6. Downstream spatial and cartographic realization.

Establish an initial catalogue of reusable patterns, including:

- Principal thoroughfare and processional approach.
- Branching circulation, circuits and alternative passages.
- Enclosures, gates and nested access realms.
- Courtyards, halls and residential clusters.
- Service circulation, storage and productive infrastructure.
- Vertical stacks, stairs and subterranean strata.
- Restricted chambers, vaults, refuges and singular destinations.

Use named connection points to compose subordinate templates. Preserve inherited context and derive useful architectural properties from realized topology.

Demonstrate several contrasting compositions:

- A fortified castle with functional internal and external thresholds.
- A small walled town containing multiple independently assembled building complexes.
- An academic or religious campus.
- A persistent multilevel dungeon with alternative routes, distinct regions and recognizable frontiers of progress.

Expand the already promising historical transformation experiments. Transformations should alter architecture, traversal, use and relevant world state, not merely apply visual effects. Preserve the identities of surviving structures.

Generate contact sheets across many seeds and historical variations. Use cartographic realization as both an aesthetic instrument and a diagnostic of procedural architecture.

Validate containment, connectivity, access restrictions, coherent entrance/exit structure, vertical continuity and preservation of relevant invariants after transformation.

Keep metric geometry and graphical realization downstream of the authoritative topology.

The experiential objective is not simply to produce beautiful maps. It is to create places that are coherent, historically meaningful, explorable, transformable and sufficiently deep to support repeated adventures.

I think there's enormous potential here. And the fact that the historical transformations already appear to be perceptually recognizable in these images is especially encouraging.

I haven't inspected how the current generator implements them, so I don't yet know whether the transformations affect actual Deem topology and simulation state or principally the cartographic realization. That distinction is worth investigating.

But imagine the eventual player standing outside a ruined temple in the eastern wastes, looking at its architecture, noticing that the surviving structure is characteristic of a particular ancient tradition, and inferring from previous explorations that there ought to be another chamber beneath the central shrine.

They excavate.

And they're right.

That would be an extraordinary moment, because the player has learned something about the *generative architectural logic of the world*, not simply memorized the location of a secret in a predetermined dungeon.


## The lead's reading

- **It is a way of writing places, and not a page of pictures.** The words go into Deem beside those there are; no language apart
  is wanted.
- **The question asked is answered:** in the first sheet of a shrine through eight events, the events changed the prototype's own
  record and no plan of the engine's. In the trial made for this ask they change the engine's plan itself. Neither is in the game.
- **The player who digs and is right is the measure of it.** It asks that every place of a tradition be true to it, so that
  somebody who has learnt the one can read the other.
- **The four compositions asked for were drawn,** and an abbey beside them, over 200 keys each, with six histories.

The rulings are DR-670 to DR-672; the design is [A pattern language for
architecture](../../../../design/2026-12-30-a-pattern-language-for-architecture.md); the rows are OR-13990 to OR-13995.
