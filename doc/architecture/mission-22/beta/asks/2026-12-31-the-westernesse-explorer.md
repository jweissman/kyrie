# The Westernesse explorer (the owner, 31 December, evening)

> Just some ideas if you want to play a bit ahead of fun friday!

With this, pasted:

> # The Westernesse Explorer
>
> Our recent cartographic experiments suggest a potentially valuable alternative way of experiencing Westernesse. We should explore this without prematurely committing to a new primary player or abandoning the storybook and voice-first experiences.
>
> The immediate ambition is simple: let us walk through the architecture that Deem generates, inspect its contents, and progressively discover the larger world in which it is situated.
>
> ## 1. The messenger experiment
>
> Create a minimal exploration experience beginning in a king's throne room. A simple commission to deliver a letter outside the city can provide direction, but elaborate quest development is unnecessary.
>
> The player should be able to traverse:
>
> - The throne room.
> - The castle's chambers, corridors and stairs.
> - The outer fortress, walls, courtyards and gatehouses.
> - The surrounding city and its quarters.
> - The roads and countryside beyond.
> - Neighboring settlements and points of interest.
>
> Allow inspection of objects, furniture, architectural features and people, surfacing their existing descriptions wherever available.
>
> This should become a living inspection instrument for procedural architecture. Galleries remain useful for isolating rendering defects and individual components, but walking through a generated place will reveal different kinds of coherence and incoherence.
>
> ## 2. Recursively navigable architecture
>
> Develop the Deem architectural pattern language around composable structures at multiple scales.
>
> | Scale | Basic architectural components |
> |---|---|
> | Room | Doors, objects, furnishings, alcoves, obstacles |
> | Building | Chambers, corridors, stairs, wings, entrances |
> | Complex | Courtyards, cloisters, connecting buildings, gardens |
> | Fortress | Walls, gates, towers, baileys, defensive approaches |
> | City | Streets, quarters, squares, institutions, thoroughfares |
> | Countryside | Roads, settlements, waterways, ruins, landmarks |
> | Region | Trade routes, geographical barriers, political territories |
>
> These structures should nest and connect coherently.
>
> A castle entrance must correspond to an actual location in its surrounding fortress. A gate in the city wall must connect a city street with an exterior road. The player should not experience these as arbitrarily related maps.
>
> Distinguish containment, adjacency, traversability and visibility. These are related but not interchangeable concepts.
>
> Continue exploring Deem templates as recursive compositions of architectural bricks, slots, inherited parameters, tables and topological constraints. Avoid introducing a second competing template language.
>
> ## 3. Z-levels and vertical architecture
>
> Begin experimenting with vertically stratified architecture.
>
> At the most elementary level, this means buildings with multiple floors, stairs, basements and rooftops.
>
> At a more ambitious level, it means entire cities whose levels are interconnected:
>
> - Elevated streets and bridges.
> - Rooftop gardens and terraces.
> - Suspended residences.
> - Towers with entrances at several elevations.
> - Streets passing beneath buildings.
> - Underground canals and cisterns.
> - Catacombs beneath inhabited neighborhoods.
> - Older cities buried beneath contemporary ones.
>
> Dun Ríerdan, the City of Seven Towers, could eventually become our exemplary realization of this principle.
>
> Establish explicit vertical connectivity. A bridge at elevation +2 is not necessarily traversable from the street beneath it.
>
> Experiment with restrained depth cues:
>
> - Parallax between architectural strata.
> - Cutaway or faded upper levels.
> - Visible lower levels where appropriate.
> - Shadows cast by bridges and elevated structures.
> - Atmospheric differentiation by altitude and depth.
>
> The aspiration is emotionally satisfying architecture with genuine vertical complexity, not simply stacking several interchangeable floor plans.
>
> Eventually the same vocabulary should support mountain monasteries, subterranean civilizations, floating cities, ships and mathematical installations.
>
> ## 4. Preserve the architectural boundaries
>
> Keep three concerns distinct:
>
> 1. **World topology:** authoritative places, entities, containment, connections and accessible actions.
> 2. **Spatial realization:** geometry, coordinates, elevations, tactical positioning and visual arrangement.
> 3. **Presentation:** drawing, camera behavior, animation and input.
>
> The core runtime should not become dependent upon a particular spatial representation.
>
> The explorer should be a downstream instrument or alternative player using clean, high-level APIs and callbacks.
>
> Do not duplicate character state, inventory, combat resolution, quest state or other authoritative mechanisms inside the renderer.
>
> Purely decorative props may be spatially realized without becoming simulation entities. Interactive objects must have a meaningful correspondence to the world model.
>
> ## 5. The explorer as an alternative Kyrie player
>
> Where integration is straightforward, begin wiring actual Kyrie interactions into spatial exploration.
>
> - Approaching an object exposes its inspection affordances.
> - Approaching a person exposes the available interactions.
> - Deliberately interacting submits the appropriate authoritative command.
> - Crossing a meaningful threshold executes navigation.
> - Entering a hostile situation activates the appropriate encounter flow.
> - Acquiring an object resolves through the existing inventory and rules systems.
>
> Proximity normally exposes an opportunity rather than automatically committing an action.
>
> The strongest proof of integration would be opening an existing campaign in the explorer and rendering the world as it actually stands. Avoid requiring a separate spatial campaign format.
>
> Be thoughtful about movement granularity. Do not execute a full campaign turn for every pixel, tile or animation frame. Meaningful transitions and simulation durations should determine runtime activity.
>
> Preserve the ability to explore, navigate and interact with the same world through MCP, the storybook and other non-spatial clients.
>
> ## 6. The illustrated scene becomes a movable instrument
>
> We need not sacrifice the painting corpus to explore a spatial interface.
>
> Experiment with compact illustrated scene cards containing:
>
> - The current location.
> - Its atmospheric image.
> - Concise descriptive text.
> - Relevant interaction affordances.
>
> The map can dominate during spatial exploration. A portrait and dialogue composition can dominate during conversation. Paintings can expand into fuller compositions at important narrative moments.
>
> Do not force every interaction into one immutable layout.
>
> The existing storybook remains valuable both as a playable experience and as an independent means of testing interactive fiction.
>
> ## 7. Combat on the map
>
> Continue the isolated Survivor experiment described in the previous brief.
>
> Use the four execution registers as a potentially general combat grammar, not something exclusively applicable to wizards.
>
> | Register | Warrior | Ranger | Wizard | Monk |
> |---|---|---|---|---|
> | Primary | Sword strike | Arrow | Missile | Palm strike |
> | Area | Roundhouse | Volley | Sleep | Sweep |
> | Aura | Guard | Vigilance | Radiance | Serenity |
> | Signature | Mighty cleave | Piercing shot | Blink | Shattering strike |
>
> Automatic combat should respond to range, cadence, targeting and relevant conditions.
>
> The player moves and positions themselves, while primary attacks, area effects and auras execute according to their policies. Signature actions provide deliberate intervention.
>
> Gradually explore companions, virtues, triggers, equipment and permanent magical grafts.
>
> Keep the discoveries applicable to conventional active-time combat. We should not need to adopt the entire explorer to benefit from improved combat timing, behavior and visualization.
>
> ## 8. Architecture should have mechanical meaning
>
> As our tactical geometry matures, experiment with meaningful architectural affordances:
>
> - Columns providing cover.
> - Doorways creating chokepoints.
> - Walls obstructing movement and suitable effects.
> - Bridges restricting approaches.
> - Elevated positions affecting appropriate attacks.
> - Open spaces favoring area effects.
> - Alcoves enabling concealment.
>
> This gives us a reason to care about the exact architectural structure generated by Deem.
>
> Conversely, different architectural configurations should encourage different combat builds and strategies.
>
> Avoid inventing elaborate geometry-specific rules before the existing combat engine is ready. Establish these affordances incrementally and author them where possible.
>
> ## 9. Storylets and buildlets
>
> These two emerging concepts may become central to Gamma.
>
> **Storylets** describe composable dramatic configurations: participants, antecedents, objectives, tensions, revelations, choices, consequences and suitable places.
>
> **Buildlets** describe composable mechanical configurations: abilities, affinities, prerequisites, modifiers, behaviors, synergies and vulnerabilities.
>
> Both should be independently authorable and capable of being realized under different circumstances.
>
> For instance, a disputed-inheritance storylet might require two related characters, a private chamber, a document and a deadline. Deem provides an appropriate place; Kyrie establishes the entities and relationships; the player encounters the drama through whichever medium they use.
>
> Spatial realization should help our existing fiction acquire greater specificity and significance. It must not substitute for improving the fiction itself.
>
> ## 10. Spatial curiosity and the adventuring loop
>
> Use the explorer to cultivate a form of curiosity that does not require a quest marker.
>
> The player should see places they want to reach:
>
> - A distant tower.
> - A bridge above the street.
> - A sealed gate.
> - A stair descending into darkness.
> - A ruined complex across a valley.
> - A light emanating from beneath an abandoned building.
>
> These should present actual opportunities for exploration, not merely scenery.
>
> Ensure that architectural depth is eventually rewarded by discoveries, meaningful encounters, resources, knowledge and character development.
>
> The goal is still the core expedition loop: venture out, discover, overcome, acquire, return, improve and venture deeper.
>
> Spatial curiosity can initiate that loop. Simulation, dramaturgy and meaningful rewards must sustain it.
>
> ## 11. Order of experimentation
>
> Keep the immediate work narrow:
>
> 1. **Messenger:** Traverse the throne room, castle, fortress, city and countryside.
> 2. **Inspection:** Make architectural details, objects and descriptions accessible.
> 3. **Verticality:** Demonstrate one coherent multilevel structure with bridges or stairs.
> 4. **Survivor:** Make the four-register combat and build experiment enjoyable.
> 5. **Integration:** Render an actual Kyrie campaign and execute existing world interactions.
> 6. **Synthesis:** Identify what these experiments contribute back to the core Westernesse experience.
>
> The first vertical experiment could be a single two-storey fortress with a courtyard, an elevated walkway and a small cellar. Prove the composition before attempting the complete City of Seven Towers.
>
> Do not make these experiments new prerequisites for closing Beta. Register the larger architectural ambitions, maintain package boundaries, and avoid unnecessary dependencies in the core runtime.
>
> Our immediate desire is to inhabit the world we're building. Let these experiments provide additional ways to play, inspect and understand Kyrie while we continue improving its foundations.

## The lead's reading

Ruled on in DR-693. Much of it is under way: the messenger (OR-14146), the wings (OR-14143), the city (OR-14118), what a shelf says
(OR-14141), the dungeon under the hall (OR-14147), the wizard's slots (OR-13983) and the one engine (OR-14180). New rows: OR-14183, a
fortress of two storeys; OR-14184, a life opened in the explorer; OR-14185, the painting as a card beside the map; OR-14186, four slots for
each calling; OR-14187, pillars, doors and heights that matter in a fight.

## Later the same evening

Of the gatehouse's three floors, drawn: "Hmmm, maybe actually make the gatehouse a _bridge_ over the main gate/entrance?" So it is:
two towers with a bridge between them over the road, walked over and walked under (OR-14183).
