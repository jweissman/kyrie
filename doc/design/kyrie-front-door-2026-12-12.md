# Kyrie: the front door, and the house put in order (12 December)

The owner, 12 December (asks/2026-12-12-kyrie-namespace.md): src/Kyrie.ts as the place for the boot sequence, common
configuration, hot-swappable elements and a high-level API front door, the kyrie CLI going through it; "not 500 lines
of wires"; then a deep housecleaning, data first, then test and src.

## What exists (main, 12 December)

- **Kyrie.ts holds one method,** `presentCreature`, and one spec (test/Kyrie.test.ts). Nothing else imports it.
- **The boot sequence exists, scattered.** The same four installs are side-effect imports at every composition root:
  - the setting's parts into SettingPort (src/canon/setting-install.ts);
  - the paintings into the presentation's resources (src/paintings/presentation-install.ts);
  - the installation carried through awaits (src/cli/installed-carried.ts);
  - the parse store kept on disk (src/campaign/parse-store-install.ts).

  They are repeated in bunfig.toml's preload, src/cli/kyrie.ts, the browser's worker (web/engine/engine-worker.ts),
  its pages (web/reader/reader-main.tsx) and web/compositions, each root with its own subset.
- **The ports are the inversion of control we have.** src/ports holds thirteen (the setting, callings, names,
  persona, rule constants …): what the runtime asks of its setting and is given, never reads. Each is filled by hand.
- **Configuration is thin:** eleven files in src read `process.env`, for six variables (NODE_ENV, KYRIE_DEBUG,
  KYRIE_PARSE_STORE, JOURNEY_TRACE, JOURNEY_STRICT, GITHUB_SHA).
- **A life is begun three ways:** PlayTool.start, SetOut.begin and RunnerCreation.begin, chosen in Runner.main; the
  teleplay, the autoplay bots and the quality walk each reach one of them by their own route.
- **The table:** src's root holds 47 files beside its 19 folders; test's root holds 1,344 specs beside 1,078 in
  subfolders; data has 22 top-level folders (data-layout.md).

## The design

**1. Kyrie is the composition root, and only that.** It sits above everything: the setting modules included. Nothing
under src, packages or web/engine imports it (the owner: "we don't want internal references to the global default
class"); the import lint holds that at zero. Roots import it: bin/kyrie, the browser's worker and pages, the scripts,
the specs.

**2. `Kyrie.boot()`: the boot sequence, once, in order.** It does the four installs, reads the configuration, and is
idempotent (a second call returns the booted Kyrie). bunfig's preload becomes one file that calls it; each root's
handful of side-effect imports becomes one call. A root that needs less says so (`Kyrie.boot({ store: false })` for
the browser, which keeps no parse store on disk).

**3. `Kyrie.config`: read once, at boot.** One typed object for the six variables and the CLI's common flags,
replacing `process.env` reads in shared src (AGENTS.md: never at module load). A spec or an agent passes its own to
`boot`.

**4. Services: static members resolving to memoized lookups, hot-swapped in a scope.** `Kyrie.setting`,
`Kyrie.paintings`, `Kyrie.store`: each a getter over its port, built on first use and kept. `Kyrie.with(overrides,
fn)` runs `fn` with some swapped (Tethys's setting, a fake store, a fixed clock) for that call alone, carried through
awaits the way the installation already is (installed-carried's AsyncLocalStorage). A service is added only when a
second implementation of it exists, so the registry grows by need, not by wires.

**5. The front door: a few verbs for a life.** For the CLI, scripts, specs and agents alike:

```ts
const life = await Kyrie.begin({ world: 's0', as: 'human/warrior/Aud', opening: 'oubliette' });
life.offered();            // the engine's rows: id, label, kind
await life.act('look');    // one act; returns what was said
await life.follow(60);     // the gold, as the teleplay follows it
life.said();               // the turn as Runner says it
```

`begin` chooses among the three starts. The kyrie CLI's play, the runner, the teleplay and the bots go through it;
every other CLI command keeps its body and is reached through `Kyrie.cli(args)`.

**6. For tests and agents.** `Kyrie.fragment(kyr, { prelude })`: the fragment harness's front door (OR-407), a Kyr
fragment with a minimal prelude instead of a world. `Kyrie.begin({ ahead: true })` starts from a world made ahead (450
ms against 5.7 s cold). `presentCreature` and its spec are retired; the boot's spec replaces them.

## The house in order

The owner's order: data first, then test, then src. Each move goes in its own commit, mechanical, gated, and
re-measured.

1. **data:** doc/architecture/mission-22/beta/data-layout.md: kernel, settings and scenarios, behind a path alias,
   folder by folder.
2. **test, by the feature map.** The feature files already name each met scenario's spec, so the map assigns most
   specs a capability. A spec moves to `test/<aspect>/<capability>/` (I-play … VI-platform, the map's own tree);
   test/small, test/support and test/fixtures stay. A move script carries every key that names a spec by path
   (timings.json, lanes.json, quarantine.json, canary.json, the feature files) in the same commit. The specs no
   scenario names are listed, not guessed: each is given its capability, or retired with its reason.
3. **src, by layer.** The owner's ruling of 2 December: src's root is Kyrie.ts and folders. Each of the 47 root files
   goes to the layer's folder the import lint already places it in (rules, fight, creature, generation …). This
   comes last, after the packages' order (platform-separation.md), so no file moves twice.

## Order

1. `Kyrie.boot` and `Kyrie.config` at every root, and the lint holding Kyrie out of shared code (OR-8326).
2. The front door's verbs, the CLI's play and the teleplay through them (OR-8327).
3. Services with `Kyrie.with`, beginning with the setting (Tethys beside Westernesse) and the store (OR-8328).
4. data's move (OR-8329), test's (OR-8330), src's root (OR-8331).
