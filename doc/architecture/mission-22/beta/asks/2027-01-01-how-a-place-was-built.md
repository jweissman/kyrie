# Geometry that says how a place was built and used

The owner, 1 January 2027, about 22:40: "Some interesting feedback maybe for the city builder?", with this, by a reviewer:

> I'd focus on making the geometry express how the place was built and used, rather than simply adding detail or polygons.
>
> Start with settlement logic. In board-towns.ts, houses are distributed radially around a center. Give them reasons to stand where they do: frontages along roads, a quay at the water, gardens behind houses, workshops near traffic, and a settlement edge shaped by terrain.
> Develop a local architectural grammar. For Iscoed, choose a small family of forms shaped by wet ground and available materials: raised thresholds, steep thatched roofs, timber frames on stone footings, drainage ditches, and sheltered yards. Not every building needs every feature.
> Make silhouettes do the work. Ordinary houses should read as long, low volumes with distinct roof ridges; a hall, granary, and shrine should differ in mass and purpose, not just size. The board currently uses four-sided cone roofs for houses; recognizable gables would help even at a distance.
> Connect parts structurally. Roofs need support and convincing overhangs; doors need approaches; chimneys should relate to hearths. The closer building system already has several roof types in built-roofs.ts, so the opportunity is to make their combinations feel intentional.
> Design props and figures to the same scale. Agree on a human-scale reference for doors, stairs, furniture, tools, and body proportions. Favor a few convincing, functional silhouettes over ornamental complexity.
> Make terrain consequential. Paths should follow workable slopes; water should collect and drain; buildings should meet the ground with foundations, steps, or stilts. Small transitions are what make a model feel placed.
> Keep stylization, lose toy-like uniformity. Variation should follow cause: older buildings altered over time, different occupations, exposure to weather. Randomly changing dimensions or colors alone tends to make repetition more conspicuous.
> I'd prototype one waterside street: terrain, drainage, three related buildings, one work yard, a few props, and one figure. Judge it from both the board camera and character scale before extending the grammar. That would expose scale and construction problems early.

Checked the same evening: web/reader/board/board-towns.ts sets its houses in rings about a middle, under four-sided cones, as the reviewer says.

Ruled in DR-774.
