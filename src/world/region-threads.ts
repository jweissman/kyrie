import text from '../../data/generation/town/threads.kyrt' with { type: 'text' };
import { Foundings } from './founding';
import { Draw } from './land/draw';
import { KyrTemplates } from './kyr-template';
import { RegionGeography } from './region-geography';
import { RegionRumours } from './region-rumours';
import { RegionSites } from './region-sites';
import { ReferenceSettlement } from './reference-settlement';
import type { Region } from './region-writer';
import { RegionKey } from './region-key';
import { ModuleSource } from './kyr-values';

// Intimations of a larger world in each settlement (data/generation/town/threads.kyrt): a coin, a credential, a
// letter, a chronicle, a veteran's tale, a preacher, a find, a levy. A different one is drawn for each of a country's
// settlements, none twice, by the country's own key, so that two seeds' towns carry different things and nothing else
// the country draws is changed. The author's text says what is held and by whom; none of it is resolved.
export class RegionThreads {
  static readonly template = KyrTemplates.parse(text);
  static lines(region: Region): string[] {
    const options = Draw.deal(`${RegionKey.of(region)}:threads`, this.template.sections.map(s => s.option),
      region.settlements.filter(s => !ReferenceSettlement.is(region, s)).map(s => s.id));
    const seats = RegionGeography.seats(region).filter(x => x.site.cell !== undefined && !x.site.work?.great
      && !x.site.work?.deep && !x.site.work?.imperial);
    // None in the reference game's town, thin and mundane (the owner, 26 November): no thread is drawn for it.
    return [ModuleSource.field({ field: 'measure', value: { name: 'heard_threads', types: ['group'], exclusive: false } },
      '  Measure heard_threads(group).', { generator: 'threads', construct: 'Measure' }), ...region.settlements.flatMap(s => ReferenceSettlement.is(region, s) ? [] : (() => {
      const option = options.get(s.id)!, near = RegionRumours.nearest(region, s, seats)[0];
      const { host } = Foundings.house(region, s), hostup = host.charAt(0).toUpperCase() + host.slice(1);
      const values = { t: s.id, town: s.name, hostup, kingdom: region.history?.successors.name ?? 'the old kingdom',
        deity: region.deity, ...near ? { site: near.site.id, sitename: near.site.name,
          where: RegionSites.where(near, region) } : {} };
      return this.template.sections.filter(x => x.option === option).flatMap(x => KyrTemplates.declared(x.lines, values, 'threads'));
    })())];
  }
}
