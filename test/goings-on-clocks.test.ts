import { describe, expect, it } from 'bun:test';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { BundleManifests } from '../src/campaign/bundle-manifests';

// Every going-on and situation a country draws keeps a clock, or says why it keeps none (the play-structure
// investigation's PT-29: not every going-on kept a clock, so whether a country went on depended on drawing one that
// did). A clock is the hour or the deadline asked of in its Kyr (watch(clock), untilLight(clock), a deadline), or the
// time a favour is wanted by (favourDue, data/rules/bonds.kyr); a manifest's `unclocked` says why not: the den grows
// no worse for being left. A brick's manifest is its script's front matter.
class Clocks {
  static readonly roots = ['goings-on', 'situations'].map(d => join(import.meta.dir, '..', 'data', d));
  static readonly clock = /\((clock)\)|\bdeadline\b|\bfavourDue\b/;
  // One that runs out, as no hour of the day does: a guest who walks at night and a tide that covers a stair read the
  // hour, and neither story grows worse for being left (stately-home, tide-bell).
  static readonly runs = /\b(?:watch|untilLight)\(clock\)|\bdeadline\b|\bfavourDue\b/;
  // The Kyr of a module and of the modules within it (the drover's oxen).
  static kyr(dir: string): string {
    return readdirSync(dir).map(f => join(dir, f)).map(p => statSync(p).isDirectory() ? this.kyr(p)
      : /\.(kyr|scene)$/.test(p) ? readFileSync(p, 'utf8') : '').join('\n');
  }
  static all(): { id: string; clocked: boolean; runs: boolean; unclocked?: string }[] {
    return this.roots.flatMap(root => readdirSync(root).filter(d => statSync(join(root, d)).isDirectory()).map(d => {
      const path = ['module.json', 'situation.scene'].map(f => join(root, d, f)).find(existsSync)!;
      const manifest = BundleManifests.of(readFileSync(path, 'utf8'), path);
      const kyr = this.kyr(join(root, d));
      return { id: d, clocked: this.clock.test(kyr), runs: this.runs.test(kyr),
        ...manifest.unclocked ? { unclocked: manifest.unclocked } : {} };
    }));
  }
}

describe('a going-on\'s clock', () => {
  it('is kept by every going-on and situation, or declined with why', () => {
    const all = Clocks.all();
    expect(all.length).toBeGreaterThan(8);
    expect(all.filter(m => !m.clocked && !m.unclocked?.trim()).map(m => m.id)).toEqual([]);
    // And none says it keeps none when it has one that runs out.
    expect(all.filter(m => m.runs && m.unclocked).map(m => m.id)).toEqual([]);
  });
});
