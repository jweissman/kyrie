import { FamilyNames } from '../canon/family-names';
import { KyrTemplates, type KyrSection, type KyrTemplate } from './kyr-template';
import { Foundings } from './founding';
import { Draw } from './land/draw';
import { ReferenceSettlement } from './reference-settlement';
import { RegionKey } from './region-key';
import { RegionOutskirts } from './region-outskirts';
import { RegionRecruits, type Looking } from './region-recruits';
import { RegionUndertown } from './region-undertown';
import type { Region, Settlement } from './region-writer';
import { SettlementWriter } from './settlement-writer';
import { StoryPeople } from './story-people';
import { Village } from './village';
import { VillageFolk } from './village-folk';

interface Hire { calling: string; section: KyrSection; values: Record<string, string>; name: string; at: string;
  place: string }

// One of each calling to be taken on in the town a life begins in (DR-487; OR-12618): whoever there would come along
// already is counted first (had), and each calling left without anybody has one written for it, at a place where such a
// one would be and with a reason of their own: the author's (data/generation/scenes/travellers.kyrt), as is how each is
// asked. Written with the company's part of the country, which is the one town's a life begins in. Each is drawn and
// named by the town's key and their calling alone, from given names nobody else is drawn from (FamilyNames.incomer),
// so that nobody already drawn has another name, face or place for them. They stand apart: at the place with the
// fewest of them yet, and never where the life begins, so that its first page says nothing of them.
export class TownHires {
  // Theirs of the travellers' template: the sections that say how somebody is called.
  static readonly template: KyrTemplate = { ...RegionRecruits.template, sections: RegionRecruits.template.sections
    .filter(x => KyrTemplates.said([x], 'called').length) };
  static readonly callings = [...new Set(this.template.sections.map(x => x.group))];
  static lines(region: Region, s: Settlement, start?: string): string[] {
    return ReferenceSettlement.is(region, s) ? VillageFolk.lines(region, s)
      : this.of(region, s, start).flatMap(x => KyrTemplates.declared(x.section.lines, x.values, 'hires'));
  }
  // Theirs, for the country's other modules to name (the arrival's, which tells one who comes alone of one: other).
  static ids(region: Region, s: Settlement, start?: string): string[] {
    return this.of(region, s, start).map(x => x.values.id!);
  }
  // Somebody else looking for work in the town, of another calling than the inn's traveller, for one who comes alone
  // and is of the traveller's own (RegionRecruits.alone): in the town itself, the first of these it has; in the
  // village, of those about as a life begins, one who will come that day for what it has (VillageFolk.today).
  private static readonly beside = ['warrior', 'monk', 'cleric', 'thief', 'ranger', 'bard', 'mystic', 'mage'];
  static other(region: Region, s: Settlement, start?: string): Looking | undefined {
    const theirs = RegionRecruits.calling(s, region), village = ReferenceSettlement.is(region, s);
    const { where, village: there } = RegionRecruits.table, said = village ? there : where;
    const found = village ? VillageFolk.of(region, s).filter(x => !x.hours && VillageFolk.today(x.section))
      : this.of(region, s, start);
    const all = found.filter(x => x.calling !== theirs && said[x.place]);
    const one = this.beside.flatMap(c => all.find(x => x.calling === c) ?? [])[0];
    if (!one) { return undefined; }
    const words = { merchant: s.merchant, shop: SettlementWriter.trade(s).shop };
    return { id: one.values.id!, name: one.name, called: KyrTemplates.said([one.section], 'called')[0]!, at: one.at,
      where: KyrTemplates.fill([said[one.place]!], words)[0]! };
  }
  private static of(region: Region, s: Settlement, start = `${s.id}_green`): Hire[] {
    // The village a life begins in has its own, who keep hours (VillageFolk).
    if (ReferenceSettlement.is(region, s)) { return VillageFolk.of(region, s); }
    const had = this.had(region, s), places = this.places(region, s), key = `${RegionKey.of(region)}:${s.id}:hires`;
    const taken = StoryPeople.country(region), stood: string[] = [], { house } = Foundings.house(region, s);
    return this.callings.filter(c => !had.has(c)).map(calling => {
      const all = this.template.sections.filter(x => x.group === calling);
      const open = all.filter(x => places[x.when!] && places[x.when!] !== start), from = open.length ? open : all;
      const least = from.reduce((n, x) => Math.min(n, this.crowd(stood, places[x.when!])), stood.length);
      const section = new Draw(`${key}:${calling}`).pick(from.filter(x =>
        this.crowd(stood, places[x.when!]) === least));
      const place = section.when!;
      const as = section.lines[0]!.includes('"{she}"') ? 'she' : 'he';
      const name = FamilyNames.incomer({ key: `${key}:${calling}`, as, taken });
      // On its heart, in a town that has none of the places they would be.
      const at = places[place] ?? `${s.id}_green`;
      taken.push(name); stood.push(at);
      return { calling, section, name, at, place,
        values: { id: `${s.id}_hire_${calling}`, [as]: name, at, t: s.id, merchant: s.merchant, house } };
    });
  }
  // How many of them stand at a place already.
  private static crowd(stood: string[], at: string | undefined): number { return stood.filter(p => p === at).length; }
  // The callings there is somebody of already who would come along: the inn's traveller, the hand on the green, the
  // reference game's priest, and those of the town's own people whose sections say so (">> comes ranger"). Nobody who
  // has to be gone underground to, brought home first or paid as a veteran is counted.
  static had(region: Region, s: Settlement): Set<string> {
    // The town near the village has the callings the village has not, and whoever its encounters bring.
    return new Set([RegionRecruits.calling(s, region), ...Village.town(region) === s
      ? [...VillageFolk.callings, ...KyrTemplates.said(ReferenceSettlement.encounters(region), 'comes')]
      : [...RegionUndertown.handed(region, s), ...RegionOutskirts.comers(region, s) ?? []]]);
  }
  // The places a section may be written for, where the town has them; never the inn, whose page is the fullest a town
  // has, and folded its keeper's own talk away behind whoever else stood there.
  private static places(region: Region, s: Settlement): Record<string, string> {
    const t = s.id, has = SettlementWriter.rooms(region, s);
    const own: Record<string, string> = Village.town(region) === s ? {}
      : RegionOutskirts.comers(region, s) ? { edge: `${t}_stones_top`, stones: `${t}_stones_top`, yard: `${t}_drill` } : {};
    return { ...has.shrine ? { shrine: `${t}_shrine` } : {}, ...has.shop ? { shop: `${t}_shop` } : {}, ...own };
  }
}
