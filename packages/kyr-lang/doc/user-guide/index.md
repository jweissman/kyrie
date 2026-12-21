# The user guide

For someone who wants to write something new in Kyr: a story, a place, a person, a variation. It is read in order.
Its first part, the introduction, is the authoring trail written for Westernesse, the first world written in Kyr; it
is that world's way in until the guide has one of its own that no world needs.

## Introduction

| | Page | You will be able to | Sound today? |
|---|---|---|---|
| 1 | [What Westernesse is](introduction/westernesse.md) | say what the game is for and what a player should feel | yes (the vision is the owner's; the product is not yet accepted) |
| 2 | [How it is built](introduction/architecture.md) | place a change in the right layer: Kyr, Deem, the runtime, the save, the canon, the page | yes |
| 3 | [A first encounter](introduction/first-encounter.md) | scaffold an adventure, write a person, a thing and an ending in Kyr, compile, lint, play and test it | yes |
| 4 | [An adventure in the shared world](introduction/adventure-in-the-world.md) | install it as a province of the generated world, played by the player's own company, and save and reload it | yes, with limits (preset-party scaffold M19-75; no CLI route to a province) |
| 5 | [Variations with Deem](introduction/variations-with-deem.md) | change a table or a Kyr template and meet the change in every generated town | yes, for tables and town templates; most generators are still TypeScript (ARV-H4) |
| 6 | [Canonical plants, animals, monsters, items](introduction/canon.md) | add a record to the catalog and have the world use it | partly: records load; a creature's habitats, abundance and measured danger are landing now |
| 7 | [Contributing to a settlement or a city](introduction/settlements.md) | add a place or a person to a generated town without duplicating it | for generated towns, yes; for an authored city shared by adventures, **no** (M19-77) |
| 8 | [Testing reachability, consequences, save and reload](introduction/testing.md) | prove what a player reaches, what an act changes, and that it survives a reload | yes |
| 9 | [When the contracts are not enough](introduction/extending.md) | know where an engine change belongs, and how to record what you could not do | yes |
| 10 | [Scenes, opportunities and what a character perceives](introduction/scenes-and-opportunities.md) | write a place the page paints, whose worthwhile acts reach the player's foreground, and whose signs only some characters notice | yes for what it describes; its "not built yet" list is open |

## Beside it

- [The manual](../manual/index.md): every construct, with the friction that shaped it.
- [The reference](../reference/index.md): what a module means, and the languages beside Kyr.
- Westernesse's own authoring notes stay with the setting: doc/authoring
  (doc/authoring/README.md (archived: docs-prune-2026-12-28)) (the
  author's checklist, how the page's words should read, corpus friction, the teleplay and radio tools).
