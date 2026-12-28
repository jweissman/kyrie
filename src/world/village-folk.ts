import { FamilyNames } from '../canon/family-names';
import { Draw } from './land/draw';
import { KyrTemplates, type KyrSection } from './kyr-template';
import { RegionKey } from './region-key';
import type { Region, Settlement } from './region-writer';
import { StoryPeople } from './story-people';
import { Village } from './village';

// One who would come along: who they are, where they stand by their hours, and which part of the day is theirs.
export interface VillageHand { id: string; calling: string; name: string; place: string; at: string; hours: number;
  section: KyrSection; values: Record<string, string> }

// Those in the village who would come along (DR-510, OR-13291): each of the four basic callings three times over, one
// to each part of the day, so that whoever comes at another hour finds somebody else, and a calling looked for is
// always about somewhere. In one part of the day no two of them stand at one place. Otherwise they are in the fields.
export class VillageFolk {
  static readonly callings = ['warrior', 'cleric', 'thief', 'mage'] as const;
  static readonly hours = ['hour(clock) >= 5 and hour(clock) < 12', 'hour(clock) >= 12 and hour(clock) < 19',
    '(hour(clock) >= 19 or hour(clock) < 5)'] as const;
  static lines(region: Region, s: Settlement): string[] {
    return this.of(region, s).flatMap(x => [...KyrTemplates.declared(x.section.lines, x.values, 'village folk'),
      ...KyrTemplates.group(Village.template, 'hours', x.values, 'village folk')]);
  }
  static of(region: Region, s: Settlement): VillageHand[] {
    const key = `${RegionKey.of(region)}:${s.id}:hires`, taken = StoryPeople.country(region), t = s.id;
    return this.parts(key).flatMap((sections, hours) => sections.map(section => {
      const calling = section.group, id = `${t}_hire_${calling}${hours ? `_${hours + 1}` : ''}`;
      const as = section.lines[0]!.includes('"{she}"') ? 'she' : 'he';
      const name = FamilyNames.incomer({ key: `${key}:${calling}${hours || ''}`, as, taken });
      taken.push(name);
      const place = section.when!, at = `${t}_${place === 'edge' ? 'wood_edge' : place}`, away = `${t}_fields`;
      const values = { id, [as]: name, at, away, from: hours ? away : at, t, merchant: s.merchant,
        hours: this.hours[hours]! };
      return { id, calling, name, place, at, hours, section, values };
    }));
  }
  // Which of each calling's sections has which part of the day: the first drawn arrangement in which every part has its
  // four at four places.
  private static parts(key: string): KyrSection[][] {
    let open: KyrSection[][][] = [[]];
    for (const c of this.callings) {
      const all = Village.template.sections.filter(x => x.group === c);
      const next = new Draw(`${key}:${c}:hours`).shuffle(this.orders(all));
      open = open.flatMap(chosen => next.map(o => [...chosen, o])).filter(x => this.apart(x));
    }
    const chosen = open[0];
    if (!chosen) { throw new Error(`village.kyrt leaves two for hire at one place in every arrangement (${key})`); }
    return this.hours.map((_, h) => chosen.map(o => o[h]!));
  }
  // Whether in every part of the day those chosen stand at places of their own.
  private static apart(chosen: KyrSection[][]): boolean {
    return this.hours.every((_, h) => new Set(chosen.map(o => o[h]!.when)).size === chosen.length);
  }
  // Every order of a calling's three.
  private static orders(all: KyrSection[]): KyrSection[][] {
    return all.flatMap((a, i) => all.flatMap((b, j) => all.flatMap((c, k) =>
      i !== j && j !== k && i !== k ? [[a, b, c]] : [])));
  }
}
