import { Glob } from 'bun';

// The components a change is of, by its path: what the inner loop runs the specs of (scripts/test-for.ts). Finer than
// the layers (scripts/layers.ts), and only for choosing specs; combat and rules together are also a unit of their own,
// compiled and tested without the campaign (test/small/combat-alone).
export class Components {
  // The engine's own files that settle a fight, beside src/blows.
  static readonly fights = ['ability-use', 'arena', 'attack-routine', 'battle', 'battle-abilities', 'battle-draws',
    'battle-roll', 'combat-projection', 'compound-effects', 'effect-context', 'effects', 'fight-capabilities',
    'fight-change', 'fight-end', 'fight-options', 'fight-turn', 'foe-intents', 'gathered-modifiers', 'kind-defenses',
    'parley', 'peril', 'press-on', 'pressing', 'quarry', 'reactions', 'summoning', 'tactics', 'telegraph'];
  static readonly paths: Record<string, RegExp> = {
    language: /^packages\/kyr-lang\/src\//,
    cartographer: /^packages\/kyr-cartographer\/src\//,
    rules: /^src\/rules\//,
    combat: new RegExp(`^src/(blows/|(${this.fights.join('|')})\\.ts$)`),
    campaign: /^src\/campaign\//,
    session: /^src\/session\//,
    presentation: /^src\/presentation\//,
    player: /^src\/(frame|ui|narrative|creation)\//,
    world: /^src\/(world|canon|registry|paintings)\//,
    clients: /^(web|src\/(cli|autoplay|boot|composition|handbook)\/|src\/Kyrie\.ts)/,
    runtime: /^src\/((ports|kept)\/|[^/]+\.ts$)/,
    scripts: /^scripts\//,
  };
  static of(path: string): string | undefined {
    return Object.keys(this.paths).find(name => this.paths[name]!.test(path));
  }
  static files(name: string): string[] { return this.all.get(name) ?? []; }
  private static sorted?: Map<string, string[]>;
  // Every file there is, by its component: listed once a process.
  private static get all(): Map<string, string[]> {
    return this.sorted ??= Map.groupBy(['src', 'packages/kyr-lang/src', 'packages/kyr-cartographer/src', 'web', 'scripts']
      .flatMap(dir => [...new Glob(`${dir}/**/*.{ts,tsx}`).scanSync('.')]).filter(path => !path.includes('node_modules/'))
      .sort(), path => this.of(path) ?? '');
  }
}
