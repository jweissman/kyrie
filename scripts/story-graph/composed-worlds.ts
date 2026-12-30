import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import type { Module } from 'kyr-lang';
import { Campaign } from '../../src/campaign/campaign';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { TemplatePlaces } from '../../src/cli/template-places';
import { WhySources } from '../../src/cli/why-sources';
import { DrawnWorld } from '../../src/composition/drawn-world';
import { WorldAssembler } from '../../src/world/world-assembler';
import type { Doer } from './clauses';

// A world as its modules declare it, joined: what the graph is made of. aside: the installations that are only heads
// here (an adventure whose body joins as it is neared), whose own insides are read from the adventure itself. shared:
// what its modules export to others, or, played alone, would have of the country they are written to be placed in.
// written: where its declarations were written, for whoever tells an author of one (SourceFinder).
export interface ComposedWorld { name: string; module: Module; player: string; doers: Doer[]; aside: string[];
  shared: string[]; ms: number; written?: WhySources }

// The smallest seam there is to a composed module: a Campaign loaded and no session begun of it, no frame, no turn.
// Nothing makes the joined module apart from a campaign: each part is named, joined and lowered as it is installed
// into one (CampaignAssembly, Campaign.install), so one is made, its module taken, and the rest let go. Its world has
// had the rules that fire as a game begins fired once (CampaignAssembly.begin); none of that is read here, only what
// the module declares (Module.initial).
export class ComposedWorlds {
  static readonly party = [{ name: 'Mira', raceId: 'human', classId: 'warrior' }];
  // An adventure by its campaign's name (tallow), or a country drawn from a seed (s0).
  static async of(name: string, source = NodeBundleSource.shared): Promise<ComposedWorld> {
    const authored = `data/campaigns/${name}.campaign.json`, began = performance.now();
    if (await Bun.file(authored).exists()) {
      return { ...this.taken(name, await Campaign.load(authored, 'story', source), began),
        written: new WhySources(authored, source, 'story') };
    }
    const options = DrawnWorld.options({ party: this.party, origin: 'debt' });
    const world = await TemplatePlaces.during(() => WorldAssembler.assemble(name, source, options));
    const campaign = await Campaign.load(world.path, name, world.source, { party: this.party });
    return { ...this.taken(name, campaign, began), written: new WhySources(world.path, world.source, name) };
  }
  static taken(name: string, campaign: Campaign, began: number): ComposedWorld {
    const { module, playerActor: player = 'party' } = campaign;
    const busy = new Set((module.pursuits ?? []).map(p => p.actor));
    return { name, module, player, ms: performance.now() - began,
      shared: this.shared(campaign),
      aside: campaign.installations.filter(i => i.head).map(i => i.id),
      doers: campaign.actors.filter(a => a.id !== player && busy.has(a.id))
        .map(a => ({ id: a.id, actions: a.actions })) };
  }
  private static shared(campaign: Campaign): string[] {
    const given = campaign.installations.flatMap(i => Object.values(i.exports ?? {}));
    const asked = new Set([...new Glob('data/adventures/*/placed.json').scanSync()].flatMap(f =>
      (JSON.parse(readFileSync(f, 'utf8')) as { optional?: string[] }).optional ?? []));
    return [...given, ...campaign.module.entities.filter(e => e.type === 'fact'
      && asked.has(e.id.replace(/^\w*?__/, ''))).map(e => e.id)];
  }
}
