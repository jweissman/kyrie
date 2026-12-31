import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import type { Module } from 'kyr-lang';
import type { BundleSource } from '../../src/campaign/bundle-source';
import { Composing, type Composed, type Unasked } from '../../src/campaign/composing';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { TemplatePlaces } from '../../src/cli/template-places';
import { WhySources } from '../../src/cli/why-sources';
import { DrawnWorld } from '../../src/composition/drawn-world';
import { Content } from '../../src/content';
import type { Transcript } from '../../src/session/play-session';
import { WorldAssembler } from '../../src/world/world-assembler';
import type { Doer } from './clauses';

// A world as its modules declare it, joined: what the graph is made of. aside: the installations that are only heads
// here (an adventure whose body joins as it is neared), whose own insides are read from the adventure itself. shared:
// what its modules export to others, or, played alone, would have of the country they are written to be placed in.
// written: where its declarations were written, for whoever tells an author of one (SourceFinder). unasked: what a
// module's roles ask of whoever fills them, which only a game asks as the module comes in, and may refuse it for: that
// the module is in this graph is no promise that it comes in. awaited: the stories that wait for something to happen,
// none of them in it.
export interface ComposedWorld { name: string; module: Module; player: string; doers: Doer[]; aside: string[];
  shared: string[]; unasked: readonly Unasked[]; awaited: string[]; ms: number; written?: WhySources }
// What a game was begun as: its campaign, or the country drawn for it.
export type Begun = Pick<Transcript, 'scenario' | 'seed' | 'drawn' | 'party'>;

// A world's modules composed (Composing), with no campaign made of them, no rule fired and no session begun.
export class ComposedWorlds {
  static readonly party = [{ name: 'Mira', raceId: 'human', classId: 'warrior' }];
  // An adventure by its campaign's name (tallow), or a country drawn from a seed (s0).
  static async of(name: string, source: BundleSource = NodeBundleSource.shared): Promise<ComposedWorld> {
    const authored = `data/campaigns/${name}.campaign.json`, drawn = { party: this.party, origin: 'debt' };
    const alone = await Bun.file(authored).exists();
    return this.begun(alone ? { scenario: authored, seed: 'story' } : { scenario: name, seed: name, drawn }, source,
      name);
  }
  // The world a game was begun in, and nothing the game brought about; of a drawn one that held back what was far, all.
  static async begun({ scenario, seed, drawn, party }: Begun, source: BundleSource = NodeBundleSource.shared,
    name = scenario): Promise<ComposedWorld> {
    const began = performance.now();
    const world = drawn ? await TemplatePlaces.during(() =>
      WorldAssembler.assemble(seed, source, DrawnWorld.options(drawn))) : { path: scenario, source };
    const composed = await Composing.whole({ path: world.path, seed, source: world.source,
      vocabulary: Content.vocabulary(), party: drawn ? drawn.origin ? undefined : drawn.party : party });
    return { ...this.taken(name, composed, began), written: new WhySources(world.path, world.source, seed) };
  }
  static taken(name: string, { module, definition, unasked, awaited }: Composed, began: number): ComposedWorld {
    const { actors, installations = [] } = definition, player = actors.find(a => a.player)?.id ?? 'party';
    const busy = new Set((module.pursuits ?? []).map(p => p.actor));
    return { name, module, player, unasked, awaited: awaited.map(r => r.id), ms: performance.now() - began,
      shared: this.shared(module, installations.flatMap(i => Object.values(i.exports ?? {}))),
      aside: installations.filter(i => i.head).map(i => i.id),
      doers: actors.filter(a => a.id !== player && busy.has(a.id)).map(a => ({ id: a.id, actions: a.actions })) };
  }
  private static shared(module: Module, given: string[]): string[] {
    const asked = new Set([...new Glob('data/adventures/*/placed.json').scanSync()].flatMap(f =>
      (JSON.parse(readFileSync(f, 'utf8')) as { optional?: string[] }).optional ?? []));
    return [...given, ...module.entities.filter(e => e.type === 'fact'
      && asked.has(e.id.replace(/^\w*?__/, ''))).map(e => e.id)];
  }
}
