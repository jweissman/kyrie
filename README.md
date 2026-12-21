# Westernesse
[![main CI](https://img.shields.io/github/actions/workflow/status/jweissman/kyrie/ci.yml?branch=main&event=push&label=main%20CI)](https://github.com/jweissman/kyrie/actions/workflows/ci.yml)
[![nightly](https://img.shields.io/github/actions/workflow/status/jweissman/kyrie/nightly.yml?branch=main&event=schedule&label=nightly)](https://github.com/jweissman/kyrie/actions/workflows/nightly.yml)
[![cold start](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjweissman%2Fkyrie%2Fbadges%2Fstart.json)](scripts/health/start-shield.ts)
[![page deploys](https://img.shields.io/github/actions/workflow/status/jweissman/kyrie/pages.yml?branch=main&event=workflow_run&label=page%20deploys)](https://github.com/jweissman/kyrie/actions/workflows/pages.yml)

*Westernesse: A History of Emprise* is a fantasy role-playing game played in a web browser. It is set in Imbar, a
world of old empires and older ruins. You make a character, find companions, explore a town and the dungeon beneath
it, fight, talk, trade and come back stronger. The rules follow the fifth-edition SRD, and the presentation borrows
from illuminated books and old adventure games.

**Play it at [jweissman.github.io/kyrie](https://jweissman.github.io/kyrie/).** The site is rebuilt from the `main`
branch each time its tests pass, so it is always the latest version.

## The parts

- **Kyrie** is the game engine, written in TypeScript and run with [Bun](https://bun.sh). It holds the world's state,
  applies the rules, and decides which choices the player has at each moment. The browser page and the terminal both
  draw what the engine gives them and add no rules of their own.
- **Kyr** is a small language for describing a world: its places, people, items and the rules for what happens when
  someone acts. Adventures, towns and rules modules are written in Kyr files under `data/`. Its parser and compiler
  are in [packages/kyr-lang](packages/kyr-lang/README.md).
- **Deem** ([github.com/jweissman/deem](https://github.com/jweissman/deem)) rolls dice, evaluates expressions, rolls on
  random tables, and fills in templates to produce structured data. The game uses it to generate towns, people,
  treasure and names.

## Documentation

| For | Start with |
|---|---|
| what Kyrie is, in one document | [the product bible](doc/BIBLE.md) |
| the current state of the project | [doc/STATUS.md](doc/STATUS.md) and the running log in [doc/NEWS.md](doc/NEWS.md) |
| the design and where it is heading | [doc/design/DIRECTION.md](doc/design/DIRECTION.md), [the vision](doc/design/VISION.md), [the doctrine](doc/design/DOCTRINE.md) |
| writing adventures and content | [the authoring guide](doc/dev/authoring.md) and [data/README.md](data/README.md) |
| how the code is organised | [the architecture overview](doc/architecture/README.md) and [the contract](doc/CONTRACT.md) |
| contributing (people and agents) | [AGENTS.md](AGENTS.md) and [how work is done](doc/dev/workflow.md) |
| known bugs and open work | [the buglist](doc/architecture/bugs.md), the feature files' wanted scenarios ([the registers](doc/architecture/registers.md)) and [the record](doc/architecture/record.md) of rows closed |
| everything else | [the full documentation index](doc/README.md) |

## Running it locally

```sh
bun install
bun run web:build                  # builds the site into out/site/; open out/site/mono.html
bin/kyrie adventure --world a1     # play the same game in the terminal
bin/kyrie help                     # list every command
bun run check:fast                 # the quick check to run before committing
```
