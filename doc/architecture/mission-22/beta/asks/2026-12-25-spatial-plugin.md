# The owner, 25 December 2026, in the evening: a cartographer and a spatial player, as a plugin, after the packages

Word for word:

Just something to track in the register I'd like to make sure doesn't get lost -- nothing to break your stride for

```
**Modular cartographic and spatial player plugin — deferred until runtime/player package uplift**

Following extraction of `kyr-runtime` and `kyr-player`, investigate a minimal plugin contract supporting alternative instruments, renderers and input controllers.

Use an independent cartographic library as the first proving integration. It should realize authoritative world topologies geometrically and produce terminal roguelike environments, SVG architectural plans and cartographic views at multiple scales.

Kyrie retains ownership of world state, topology, rules and consequences. The cartographer owns geometric layout and visual presentation. A thin plugin mediates between them.

**Proving cases:**
- Explore a generated dungeon in an ASCII/Unicode terminal.
- Render that same dungeon as an interactive SVG map.
- Extend the structural vocabulary to settlements, castles and regional geography.
- Return seamlessly to the ordinary literary player.

**Constraints:** optional and lazily loaded; no additional mandatory runtime dependencies, startup cost, duplicated world state or geometry logic embedded in Kyrie.

Discover the necessary plugin extension points through this integration rather than designing a comprehensive plugin framework in advance.

**Scheduling:** post-package-uplift. Does not enlarge the beta stabilization programme or block Gamma.
```

What was made of this: DR-434, held until the runtime and the player are packages, with four rows, one to each proving
case (OR-11671 to OR-11674). Beta's order and gamma's scope are as they were.
