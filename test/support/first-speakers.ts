import { WorldAssembler } from '../../src/world/world-assembler';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { ModuleSource } from 'kyr-lang';

// What the reference town's three say (OR-2503): the trader for provisions, the dealer in what the woods give (Orym on
// s1938, Aster on s481, Finnan on s0) and the shrine's keeper, as a drawn world writes them: every Topic of theirs and
// its Says, their names put for their ids, from the world's own Kyr as assembled (two seconds a world, no session).
export interface Spoken { seed: string; who: string; name: string; topic: string; text: string }
export class FirstSpeakers {
  static readonly roles = ['merchant', 'innkeeper', 'priest'];
  static async of(seed: string): Promise<Spoken[]> {
    // Written as Kyr (ModuleSource.asText, the differential harness's switch): since the generated declarations went to
    // the bundle as values (OR-8067), the world's files had no Person or Topic left to read.
    const was = ModuleSource.asText;
    ModuleSource.asText = true;
    const world = await WorldAssembler.assemble(seed, new NodeBundleSource(), {})
      .finally(() => { ModuleSource.asText = was; });
    const files = [...(world.source as unknown as { files: Map<string, string> }).files]
      .filter(([p]) => p.endsWith('.kyr') && !p.includes('.ir.')).map(([, t]) => t);
    const names = new Map(files.flatMap(t => [...t.matchAll(/Person (\S+) "([^"]+)"/g)].map(m => [m[1]!, m[2]!])));
    const town = /^(s\d+)_/.exec([...names.keys()].find(id => /^s\d+_innkeeper$/.test(id)) ?? '')?.[1] ?? 's1';
    const ids = new Set(this.roles.map(r => `${town}_${r}`));
    const name = (text: string) => text.replace(/\{their (\S+?)\}/g, 'their')
      .replace(/\{(\S+?)\}/g, (all, id: string) => names.get(id) ?? all);
    return files.flatMap(t => this.topics(t).filter(x => ids.has(x.who)).map(x => ({ seed, who: x.who,
      name: names.get(x.who) ?? x.who, topic: x.topic, text: name(x.text) })));
  }
  private static topics(text: string): { who: string; topic: string; text: string }[] {
    const rows = text.split('\n'), out: { who: string; topic: string; text: string }[] = [];
    for (let i = 0; i < rows.length; i++) {
      // What is said of a country seen through (RegionBorders.back) waits for a whole story, and is no first hour's.
      const m = / when stale\(/.test(rows[i]!) ? null : /^\s*Topic (\S+) with (\S+)/.exec(rows[i]!);
      for (let j = i + 1; m && j < rows.length && !/^\s*\}/.test(rows[j]!); j++) {
        const says = /Says "([^"]*)"/.exec(rows[j]!);
        if (says) { out.push({ who: m[2]!, topic: m[1]!, text: says[1]! }); }
      }
    }
    return out;
  }
}
