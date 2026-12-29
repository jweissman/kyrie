import { FamilyNames } from '../canon/family-names';
import { Draw } from './land/draw';
import { KyrTemplates, type KyrSection } from './kyr-template';
import { RegionKey } from './region-key';
import type { Region, Settlement } from './region-writer';
import { StoryPeople } from './story-people';
import { Village } from './village';
import { DeepWrong } from './deep/deep-wrong';

// One who would come along: who they are, where they stand by their hours, and which part of the day is theirs.
export interface VillageHand { id: string; calling: string; name: string; place: string; at: string; hours: number;
  section: KyrSection; values: Record<string, string> }

// Those in the village who would come along (DR-510, OR-13291): each of the four basic callings three times over, one
// to each part of the day, so that whoever comes at another hour finds somebody else, and a calling looked for is
// always about somewhere. In one part of the day no two of them stand at one place, and two at least ask no more than
// a new life has. Otherwise they are elsewhere. Whoever keeps a place of the village says who is about.
export class VillageFolk {
  static readonly callings = ['warrior', 'cleric', 'thief', 'mage'] as const;
  // The hours each part of the day begins and ends at, the night's past midnight.
  static readonly hours: readonly (readonly [number, number])[] = [[5, 12], [12, 19], [19, 29]];
  // The coin a life of the plainest standing sets out with, less a torch's.
  static readonly purse = 6;
  static lines(region: Region, s: Settlement): string[] {
    const values = { t: s.id, unwronged: DeepWrong.unless(region, s.id) }, hands = this.of(region, s);
    return [...this.group('hours', values), ...this.group('who', values), ...hands.flatMap(x => this.hand(x)),
      ...['keepers', 'told', 'calls', 'full'].flatMap(g => this.group(g, values)),
      ...DeepWrong.calls(region, s)];
  }
  private static hand({ section, values }: VillageHand): string[] {
    return [...KyrTemplates.declared(section.lines, values, 'village folk'), ...this.group('for_hire', values)];
  }
  private static group(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(Village.template, group, values, 'village folk');
  }
  static of(region: Region, s: Settlement): VillageHand[] {
    const key = `${RegionKey.of(region)}:${s.id}:hires`, taken = StoryPeople.country(region), t = s.id;
    return this.parts(key).flatMap((sections, hours) => sections.map(section => {
      const calling = section.group, id = `${t}_hire_${calling}${hours ? `_${hours + 1}` : ''}`;
      const as = section.lines[0]!.includes('"{she}"') ? 'she' : 'he';
      const name = FamilyNames.incomer({ key: `${key}:${calling}${hours || ''}`, as, taken });
      taken.push(name);
      const place = section.when!, at = `${t}_${place === 'edge' ? 'wood_edge' : place}`, [comes, goes] = this.hours[hours]!;
      const values = { id, [as]: name, at, from: hours ? 'elsewhere' : at, t, merchant: s.merchant, comes: `${comes}`,
        goes: `${goes}` };
      return { id, calling, name, place, at, hours, section, values };
    }));
  }
  // Whether somebody will come on the day a life begins, and for no more than it has.
  static today({ lines }: KyrSection): boolean {
    const text = lines.join('\n');
    return text.includes('Initially Assert willing({id}, party)')
      && Number(/Set hire\(\{id\}\) to (\d+)/.exec(text)![1]) <= this.purse;
  }
  // Which of each calling's sections has which part of the day: the first drawn arrangement in which every part has its
  // four at four places, and two who will come today.
  private static parts(key: string): KyrSection[][] {
    let open: KyrSection[][][] = [[]];
    for (const c of this.callings) {
      const all = Village.template.sections.filter(x => x.group === c);
      const next = new Draw(`${key}:${c}:hours`).shuffle(this.orders(all));
      open = open.flatMap(chosen => next.map(o => [...chosen, o])).filter(x => this.apart(x));
    }
    const chosen = open.find(x => this.hours.every((_, h) => x.filter(o => this.today(o[h]!)).length >= 2));
    if (!chosen) { throw new Error(`village.kyrt: two for hire at one place, or none a new life can pay (${key})`); }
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
