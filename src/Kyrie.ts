import { ParseCache, type ParseStorage } from 'kyr-lang';
import { SettingInstall } from './canon/setting-install';
import { PresentationInstall } from './paintings/presentation-install';
import { Config, type KyrieConfig } from './ports/config';
import { Installed, type Carrier } from './ports/installed';
import type { LivesDomain } from './ports/lives';
import { Realiser, type RealiserDomain } from './ports/realiser';
import { PresentationResources, type WorldReadings } from './ports/presentation-resources';

// Kyrie, the composition root (OR-8326; doc/design/kyrie-front-door-2026-12-12.md (archived: docs-prune-2026-12-28)
// §1–3): above everything, the setting's modules included, and imported only by the roots (bin/kyrie, the browser's
// worker and pages, the preload the scripts and specs run under), never by shared code (the import lint:
// scripts/layers.ts). Its boot does, once and in order, what every root had done by its own side-effect imports, each
// its own subset:
//   the configuration, read from the environment once (Config: never as a module loads);
//   the setting's parts given the runtime (SettingInstall: SettingPort, the presentation's tables, the canon's
//   ontology);
//   the paintings given the presentation (PresentationInstall);
//   the setting's realiser given the runtime, where the root gives one (Realiser, OR-8593: how a campaign's kits are
//   composed, which only the world knows, and which this file cannot import without the world's folders and the
//   runtime's root reaching each other: the roots' boots give it, src/boot/node-boot.ts, web's worker and pages);
//   what the screen reads of the world's own making, where the root gives it (ScreenReadings, OR-8590), for the same
//   reason;
//   the lives of the d20 game (src/ports/lives.ts: how somebody is made and what the world is told of them), where the
//   root gives them (FantasyLives, DR-642), for the same reason; none, and no campaign of the fantasy rules begins;
//   the installation carried through awaits, where the process has a carrier (Node's and Bun's AsyncLocalStorage);
//   the parse store kept on disk, where the process has one.
// A second boot returns the Kyrie booted. A root leaves out what it has none of: the browser has no carrier and keeps
// no store on disk (`Kyrie.boot({ store: false })`); a Node root gives both (src/boot/node-boot.ts).
export interface KyrieBoot {
  // The environment the configuration is read from (the process's, by default), or the configuration itself.
  env?: Record<string, string | undefined>;
  config?: Partial<KyrieConfig>;
  // What carries an installation through awaits; none, where the process has one campaign (the page's worker).
  carrier?: Carrier;
  // How the setting composes a campaign's kits (Composition.realiser); none, a campaign that asks for kits says so.
  realiser?: RealiserDomain;
  // What the screen reads of the world's own making (ScreenReadings.given); none, the screen's plain readings.
  readings?: WorldReadings;
  // The lives of whoever is in a world (FantasyLives.domain).
  lives?: LivesDomain;
  // The parse store, opened once the configuration is read (it says whether one is kept); false, none.
  store?: false | (() => ParseStorage | undefined);
}
export type BootPart = 'config' | 'setting' | 'paintings' | 'realiser' | 'readings' | 'lives' | 'carrier' | 'store';
export class Kyrie {
  private static done = false;
  // What the boot did, in its order: once, however many times it is asked.
  static readonly parts: BootPart[] = [];
  static get booted(): boolean { return this.done; }
  static get config(): KyrieConfig { return Config.current; }
  static boot(o: KyrieBoot = {}): typeof Kyrie {
    if (this.done) { return this; }
    this.done = true;
    const env = o.env ?? (typeof process === 'undefined' ? {} : process.env);
    Config.give({ ...Config.read(env), ...o.config }); this.parts.push('config');
    SettingInstall.install(); this.parts.push('setting');
    PresentationInstall.install(); this.parts.push('paintings');
    if (o.realiser) { Realiser.provide(o.realiser); this.parts.push('realiser'); }
    if (o.readings) { PresentationResources.provide({ readings: o.readings }); this.parts.push('readings'); }
    if (o.lives) { Installed.provide('lives', o.lives); this.parts.push('lives'); }
    if (o.carrier) { Installed.carriedBy(o.carrier); this.parts.push('carrier'); }
    if (o.store) { ParseCache.store ??= o.store(); this.parts.push('store'); }
    return this;
  }
}
export default Kyrie;
