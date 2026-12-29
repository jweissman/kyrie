import { EntityIndex, type LandChart } from 'kyr-lang';
import type { Campaign } from '../../campaign/campaign';
import type { BundleSource } from '../../campaign/bundle-source';
import { OverlayBundleSource } from '../../campaign/overlay-bundle-source';
import { Terrain } from '../land/terrain';
import { ModuleSource, ModuleWriter } from '../kyr-values';
import { RegionWriter } from '../region-writer';
import { MintPlans } from './mint-plans';
import { MintSite } from './mint';

// One potential work on every tract. Only the dig is a country's, the rest is its own module,
// placed on that very hex. Take names and identities from the installed country, including renamings.
export class BuriedMints {
  static async open(campaign: Campaign, base: BundleSource, seed: string) {
    const here = campaign.world.one('at', 'party') ?? '', match = /^(\w+)__t(\d+)$/.exec(here);
    if (!match || !campaign.world.test(ModuleWriter.call(`${match[1]}__mint_dug`, here))) { return; }
    const rid = match[1]!, cell = Number(match[2]), id = `mint${rid}c${cell}`, land = `${rid}__region`;
    if (campaign.installed.includes(id)) { return; }
    const chart = campaign.module.charts?.[land];
    if (!chart || chart.places[here] !== cell) { return; }
    const names = EntityIndex.of(campaign.module.entities).byId;
    const [home, other] = this.nearest(chart, cell, rid);
    if (!home) { throw new Error(`No settlement in ${land}`); }
    const plan = MintPlans.draw(`${seed}:${here}:${chart.cover[cell]}`, { id: 'town', name: names.get(home)!.name,
      merchant: this.named(names, `${home}_merchant`), priest: this.named(names, `${home}_priest`),
      innkeeper: this.named(names, `${home}_innkeeper`) }, true);
    const refuge = other ? `${other}_green` : [`${home}_taproom`, `${home}_shop`, `${home}_shrine`]
      .find(p => names.has(p)) ?? here;
    const filled = { country: land, tract: here, party: 'party', town_green: `${home}_green`,
      town_merchant: `${home}_merchant`, town_priest: `${home}_priest`, town_innkeeper: `${home}_innkeeper`,
      refuge, seller: other ? `${other}_merchant` : `${home}_traveller` };
    const lines = ModuleSource.written(() => MintSite.buried(plan, names.get(other ?? refuge)!.name));
    const files = RegionWriter.site(id, plan.house, Object.keys(filled), lines);
    await campaign.install({ id, bundle: `${id}/module.json`, filled, anchor: { land, place: `${id}__mint`, cell } },
      new OverlayBundleSource(base, files));
  }

  // Somebody by the name alone, as its lines are sentences: "Each sale Myriil, the trader at the gate of Grovewatch,
  // who sells what the woods ask for and buys what comes out of them makes in Grovewatch …" (OR-12252).
  private static named(names: ReadonlyMap<string, { name: string }>, id: string): string {
    return names.get(id)!.name.split(', ')[0]!;
  }
  static nearest(chart: LandChart, cell: number, rid: string): string[] {
    return Object.keys(chart.places).filter(p => p.startsWith(`${rid}__`) && /^s\d+$/.test(p.slice(rid.length + 2)))
      .map(id => ({ id, distance: Terrain.hexes(chart, cell, chart.places[id]!) }))
      .sort((a, b) => a.distance - b.distance || (a.id < b.id ? -1 : 1)).map(t => t.id);
  }
}
