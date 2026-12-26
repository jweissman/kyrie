import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import type { ItemCatalog } from '../item-catalog';
import type { Change } from 'kyr-lang';
import { SkillReading } from './skill-reading';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';

// What a barred way on needs (a skill, or a kind of thing), and where the world says it is to be had: someone who sells
// the thing, or a thing that gives the skill (a coil of rope for a climb). Read from what the world holds, the needs a
// passage is written with and the skill a change waits on; never a source made up to answer it. Where none is, the
// barred way's opener is a gap in what the country supplies (EX-01's unreachable aim content: Ironkeep's breach
// needs climbing or rope, Tinhold's fall digging or a shovel, and nothing had led to either).
export interface Lead { way: string; needs: string[]; from: { seller: string; at?: string; kind: string }[] }
export class Means {
  // For each barred way on (see Threshold), what it needs and who has it.
  static leads(campaign: CampaignView, screen: Screen, barred: Set<string>): Lead[] {
    const w = campaign.world, here = screen.place.id, wanting = SkillReading.read(campaign).wanting;
    return screen.exits.filter(e => barred.has(e.id)).map(e => {
      const passage = w.related('connects').find(r => r.args[1] === here && r.args[2] === e.destination.id)?.args[0];
      const acts = new Set(e.acts.filter(a => a.disabled).map(a => a.targets?.[0] ?? ''));
      const written = passage ? w.related('needs').filter(r => r.args[0] === passage).map(r => r.args[1]!) : [];
      const needs = [...new Set([...written, ...wanting.filter(x => acts.has(x.action.id)).map(x => x.skill)])];
      return { way: e.id, needs, from: this.sources(campaign, needs) };
    }).filter(l => l.needs.length);
  }
  // The catalog's name for a kind of thing, if it is one of the catalog's.
  static item(catalog: ItemCatalog, kind: string): string | undefined { return catalog.find(kind)?.name; }
  // Who sells a kind it needs, or a kind that gives a skill it needs (a kind of the catalog kept on a shelf, or a
  // good of the module's own, sold).
  static sources(campaign: CampaignView, needs: string[]): Lead['from'] {
    const w = campaign.world, kinds = this.kinds(campaign.catalog, needs);
    const sold = [...this.shelves(campaign.module.initial).filter(([, kind]) => kinds.has(kind)),
    ...w.relates('sells') ? w.related('sells').filter(r => kinds.has(r.args[1]!))
      .map(r => [r.args[0]!, r.args[1]!] as const) : []];
    // Where the company knows the seller to be (seen, or the shop it knows they keep), never where they stand unseen
    // (OR-881).
    return [...new Map(sold.filter(([seller]) => !CompanySenses.refused(campaign, seller)).map(([seller, kind]) => {
      const at = CompanyRecall.shop(campaign, seller);
      return [seller, { seller, kind, ...at ? { at } : {} }];
    })).values()];
  }
  // The kinds that meet these needs: the needs, and every kind of the catalog that gives one of them, aids it or serves
  // for it. Found
  // once for the catalog's kinds as they are and the needs (every kind of the catalog had been gone through for each
  // frame with a barred way on).
  private static kinds(catalog: ItemCatalog, needs: string[]): ReadonlySet<string> {
    const ids = catalog.ids, key = `${ids.length}\u0000${needs.join('\u0000')}`;
    let kept = this.kinded.get(ids);
    if (!kept) { kept = new Map(); this.kinded.set(ids, kept); }
    const had = kept.get(key);
    if (had) { return had; }
    const kinds = new Set([...needs, ...ids.filter(k => {
      const item = catalog.find(k);
      return !!item && needs.some(n => item.capability === n || item.aids?.includes(n) || item.serves?.includes(n));
    })]);
    kept.set(key, kinds);
    return kinds;
  }
  // What the module sets on a shelf at the start, each seller and kind, in its order: read once for its first facts as
  // they are (a country's are tens of thousands, gone through for each frame with a barred way on).
  private static shelves(initial: readonly Change[]): readonly (readonly [string, string])[] {
    const kept = this.shelved.get(initial);
    if (kept?.length === initial.length) { return kept.shelves; }
    const shelves = initial.flatMap(c => c.kind === 'set' && c.call.name === 'shelf'
      ? [[c.call.args[0]!, c.call.args[1]!] as const] : []);
    this.shelved.set(initial, { length: initial.length, shelves });
    return shelves;
  }
  private static readonly shelved = new WeakMap<readonly Change[], { length: number;
    shelves: readonly (readonly [string, string])[] }>();
  private static readonly kinded = new WeakMap<readonly string[], Map<string, ReadonlySet<string>>>();
}
