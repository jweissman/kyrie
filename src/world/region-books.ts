import { buildSetting, Generator, Template } from 'deem';
import data from '../../data/generation/scenes/antique-books.json';
import { Draw } from './land/draw';
import { KyrTemplates } from './kyr-template';
import text from '../../data/generation/scenes/antique-books.kyrt' with { type: 'text' };
import { RegionKey } from './region-key';
import { RegionGeography } from './region-geography';
import { RegionSites } from './region-sites';
import { SettlementWriter } from './settlement-writer';
import type { Region, Site } from './region-writer';

interface Volume { title: string; cover: string; index: string; proof: string }

export class RegionBooks {
  private static readonly setting = buildSetting(data.tables, data.templates);
  static readonly template = KyrTemplates.parse(text);
  static lines(region: Region, taken: Record<string, string>): string[] {
    const sites = region.sites.filter(s => taken[s.id] === 'arcology'
      || (!taken[s.id] && (s.work?.deep || s.work?.great))).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    if (!sites.length || RegionBooks.first(region)) { return []; }
    return this.shelved(region).flatMap(s => {
      const seed = `${RegionKey.of(region)}:${s.id}:antique-book`;
      const site = new Draw(`${seed}:destination`).pick(sites);
      const room = SettlementWriter.standing(region, s, 'innkeeper');
      const seat = RegionGeography.seats(region).find(candidate => candidate.site === site);
      if (!seat) { throw new Error(`Antique book destination ${site.id} has no mapped seat`); }
      return this.volume(seed, `${s.id}_antique_book`, { room, keeper: `${s.id}_innkeeper`, site,
        country: RegionKey.of(region),
        where: RegionSites.where(seat, region), arcology: taken[site.id] === 'arcology' });
    });
  }
  // The towns whose innkeeper keeps a book: those with an inn.
  private static shelved(region: Region) {
    return region.settlements.filter(s => SettlementWriter.rooms(region, s).taproom);
  }
  // The starting country holds none, nor any Mathematical trace (see RegionMarvels): its first town is thin, and an
  // old name there is learned only where it is cut (the owner, 26 November: the starting world a first town and the
  // big dungeon; test/old-names, test/first-questions). They are found a march off and beyond.
  static first(region: Pick<Region, 'at'>): boolean { return region.at?.[0] === 0 && region.at[1] === 0; }
  private static profile(seed: string): Volume {
    const runtime = Template.bootstrapDeem({ seed: Draw.seed(seed) }, this.setting);
    const value = Generator.gen('antiqueBook', { __setting: this.setting, __deemRuntime: runtime });
    if (Array.isArray(value) || !['title', 'cover', 'index', 'proof']
      .every(k => typeof value[k] === 'string' && value[k].trim())) {
      throw new Error('Invalid generated antique book');
    }
    return { title: String(value.title), cover: String(value.cover), index: String(value.index),
      proof: String(value.proof) };
  }
  static volume(seed: string, id: string, { room, keeper, site, where, arcology, country }:
    { room: string; keeper: string; site: Site; where: string; arcology: boolean; country: string }): string[] {
    const v = this.profile(seed), q = JSON.stringify;
    const registry = Draw.seed(`${country}:source-registry`).toString(36).toUpperCase();
    const stamp = `${arcology ? 'ARC' : 'SUR'}-${registry}-${site.id.toUpperCase()}`;
    const title = `${v.title} (${stamp})`;
    return KyrTemplates.group(this.template, 'book', { id, keeper, room, site: site.id, title: q(title),
      cover: q(`${v.cover} Its source designation is ${stamp}, in ${site.name}.`), ask: q(`Ask to borrow ${v.title}`),
      lent: q("'Bring it back dry. The last borrower said the damp was historical.'"),
      read: q(`Read the itinerary in ${v.title}`),
      index: q(`${v.index} The plate ${stamp} points to ${site.name}: ${where} The route is readable without solving the mathematics.`),
      resolve: q(`Resolve the mathematical appendix of ${v.title}`),
      proof: q(`${v.proof} The source is ${site.work?.made ?? site.old ?? site.name}, now called ${site.name}.`),
      unresolved: q('The itinerary remains usable. The appendix has not resolved.') }, 'antique-books');
  }
}
