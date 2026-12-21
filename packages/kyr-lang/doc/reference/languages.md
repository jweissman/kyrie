# Kyrie's languages, by layer

*3 December 2026. What each language is for, where it lives, and how they hand off to each other. When a new
construct is proposed, this page says which language it belongs in. Where the code disagrees with the page, the
disagreement is a row to file, not a reason to change the page quietly.*

## The rule

| Language | Its job | Where it lives | Who writes it |
|---|---|---|---|
| **Scene** (script) | Stories: scenes, speakers' lines, what a place shows, acts and their consequences, guards and endings, in prose; a person with much to say in a file of their own (`.persona`: doc/design/persona-form.md (archived: docs-prune-2026-12-28)) | `data/adventures/<id>/*.scene`, `*.persona` | Authors |
| **Mercy** | Ontology first: values, kinds, weights and measures, universal constants and types. Second, the runtime's internal command language, which is also the action language of menu rows, with reflection. Last, macros and a standard library, which also serve Scene's phrases | `data/rules/*.mercy` | Authors of a setting and of the engine |
| **Kyr** | Mechanisms: entities, relations, rules, kinds, endings, occasions; the world's state and how it changes | `data/rules/*.kyr`, a script's companion `*.kyr`, `packages/kyr-lang` | The engine's authors; an author only for what prose cannot say |
| **Deem** | Variation: tables and templates drawn by stable seeds, the "header files" for procedural generation | `data/generation/{tables,templates}`, Kyr templates `*.kyrt` | Authors of a setting |
| **TypeScript** | The host: the engine's runtime, the presentation (frames, questions, marks), the clients | `src/`, `web/`, `packages/*/src` | The engine's authors; never content |
| **Catalog JSON** | Reference data: items, plants, creatures, habitats, with their sources | `data/catalog/` | Authors and generated (Orsino) |

Prose belongs in Scene; what a thing *is* (its kind, its measure, its type) belongs in Mercy, and so does what the
engine is told to do; a mechanism belongs in Kyr; anything that should vary belongs in Deem; TypeScript holds no
content, and content holds no TypeScript.

## The layers, and which languages each speaks

| Layer | Package (direction) | Languages |
|---|---|---|
| Kyr the language | `kyr-lang` (exists) | Kyr's grammar, the Scene and Mercy grammars and their lowering, in TypeScript |
| The runtime: campaign, rules | `kyrie-runtime` (to extract) | Kyr rule modules (`data/rules/*.kyr`); Deem's runtime; TypeScript |
| The generic player: session, presentation, creation | `kyrie-player` (to extract) | TypeScript only: engine-owned questions, frames and hints (TB-09) |
| Settings: Westernesse, Tethys | data, per setting | Scene, Mercy, Deem, Kyr companions, catalog JSON |

Each layer imports only from those below; the import lint keeps its counted baseline.

## The handoffs

- **Scene → Mercy → Kyr (lowering).** A script's lines are matched against phrases defined with Mercy's macros and
  lowered to Kyr modules (`SceneLowering`). That is a use of Mercy's library, not its purpose. What prose cannot say
  goes in the script's companion `.kyr` file, never in a fenced block of Kyr inside the script.
- **Kyr → Deem (`Make`, wanted: OR-7348).** A world statement or a script's effect phrase ("There is treasure here")
  asks a public Deem template for a thing, which enters the world as a real fact, keyed by the statement's identity
  (packages/kyr-lang/doc/design/deem-kyr-interop.md (archived: docs-prune-2026-12-28): templates named `@…` are Kyr's to
  call).
- **Deem → Kyr (the rare loopback, wanted).** A very important Deem line may call into Kyr through a function given to
  its context, at bounded depth: Deem makes an institution and asks Kyr to place it.
- **Ability Kyr ↔ scene Kyr.** A calling's abilities are Kyr; a script invokes one by its name, at its stated cost,
  under the rules (casting is causally legible).
- **Persona → SRD six (OR-7331).** The persona's graded words are the model; the six are a projection, three terms
  each. The persona's words never reuse an SRD ability's or skill's name.

## Where it stands (3 December)

- Scene: 3 of 56 adventures are scripts (glassfall, latethunder, leaven). The raiser lifts the rest one at a time.
- Persona (4 December): one person in a file of their own, leaven's Ysmay Dreel; every name it writes is bound on the
  symbol table or said at its line (OR-7445). The next people to move are OR-7447's.
- Mercy: four files today (atlas, perks, scene, voices), mostly phrase libraries; its ontology (kinds, measures,
  constants, types) and its command language are the larger work ahead. The owner, 3 December: Mercy began as the
  engine's internal command language, doubling as the action language of menu items; it is above all the ontology.
- Deem: the generation setting runs whole in the CLI (`deem browse --settingDir . --scenario generation`); the persona
  core and its six are templates; `Make` is not built yet.
- Packages: only `kyr-lang` is separate. Wrong-way layer edges 62; edges in folder cycles 546 on main (228 on the pure
  branch, landing).
