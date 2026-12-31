import type { Module } from 'kyr-lang';
import { Composing, type Step, type Unasked } from '../../src/campaign/composing';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { Content } from '../../src/content';

// A small country of a few modules, written in a spec: its campaign's files, and the whole of it composed with no game
// begun in it (Composing).
export interface Written {
  kyr: string; exports?: string[]; imports?: Record<string, string>; conditions?: Record<string, string[]>;
}
export class ComposedApart {
  static readonly party = [{ name: 'Ama', raceId: 'human', classId: 'warrior' }];
  // A role's type is its place's, its way's or its group's.
  private static type(kyr: string, id: string): string {
    return new RegExp(`Entity ${id}: (\\w+)`).exec(kyr)?.[1] ?? 'place';
  }
  static source(name: string, modules: Record<string, Written>): { source: OverlayBundleSource; path: string } {
    const dir = `composed/${Bun.hash(name + JSON.stringify(modules)).toString(36)}`, files: Record<string, string> = {};
    for (const [id, { kyr, exports = [], imports = {}, conditions = {} }] of Object.entries(modules)) {
      files[`${dir}/${id}.kyr`] = `Module ${id} "${id}" {\n${kyr}\n}`;
      files[`${dir}/${id}.json`] = JSON.stringify({ version: 1, source: `${id}.kyr`, rules: ['world', 'venturing'],
        globals: /\bparty\b/.test(kyr) ? ['party'] : [], imports: Object.keys(imports),
        exports: Object.fromEntries(exports.map(e => [e, e])),
        roles: Object.fromEntries(Object.keys(imports).map(i => [i, { type: this.type(kyr, i),
          conditions: conditions[i] ?? [] }])) });
    }
    files[`${dir}/x.campaign.json`] = JSON.stringify({ version: 1, name, canon: false, party: this.party,
      modules: Object.entries(modules).map(([id, { imports }]) => ({ id, bundle: `${id}.json`, imports })) });
    const source = new OverlayBundleSource(NodeBundleSource.shared, files);
    return { source, path: source.resolve(`${dir}/x.campaign.json`) };
  }
  static async of({ source, path }: { source: OverlayBundleSource; path: string }, seed: string):
    Promise<{ module: Module; unasked: Unasked[] }> {
    const vocabulary = Content.vocabulary(), manifest = await ModuleBundle.campaign(path, source, vocabulary, seed);
    const [first, ...rest] = manifest.modules, { canon, party } = manifest;
    const composing = new Composing({ seed, source, vocabulary, canon, party });
    const joined: Step[][] = [await composing.first(first!)];
    for (const request of rest) { joined.push(await composing.next(request)); }
    const steps = joined.flat();
    return { module: steps.at(-1)!.module, unasked: steps.flatMap(s => s.unasked) };
  }
}
