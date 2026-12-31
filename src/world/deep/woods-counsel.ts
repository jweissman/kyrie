import text from '../../../data/generation/deep/counsel.kyrt' with { type: 'text' };
import { KyrTemplates } from '../kyr-template';
import type { DeepBand, DeepPlan } from './deep-plan';

// What the shrine-keeper of the reference town can say of each level below the first of the deep place under the old
// woods, once the company has been down to the level above it (the owner, 25 November: "the early levels teach
// combat, light, provisions, traps, equipment, retreat and recovery; deeper levels expose resistant and unusual
// creatures, … strategic preparation"; register OR-646). Read from the deep place's plan (DeepPlan), never
// declared: bones that turn an edge want something blunt (a reduction unless bludgeoning), the wrapped dead that
// shrug off iron burn (a resistance to physical harm, a weakness to fire), and words written on the ways (an arcane
// glyph, a magical rune) want a long pole or a companion who can read the old letters. Each depth so gives a
// different reason to prepare in the town before going down, and the keeper says only what is so of that depth.
interface Depth { id: string; name: string; wants: Set<Want> }
type Want = 'blunt' | 'fire' | 'pole';
export interface Defense { kind: string; unless?: string[]; to?: string[]; amount?: number }
export class WoodsCounsel {
  static readonly template = KyrTemplates.parse(text);
  static readonly said: Record<Want, string> = {
    blunt: 'Bones turn a blade down there. Take a club or a mace to break them.',
    fire: 'The wrapped dead hardly feel iron. They burn, though. Take fire.',
    pole: 'The ways down there are written on. A word on a wall is read by whoever passes it. Carry a long pole, or take a companion who can read the old letters.',
  };
  // defenses: a kind of creature's defenses, as the catalog has them (DeepSites.defenses).
  static lines(at: { t: string; w: string; priest: string }, plan: DeepPlan,
    defenses: (species: string) => Defense[]): string[] {
    const depths = this.depths(plan, defenses);
    return depths.slice(1).flatMap((d, i) => {
      const above = depths[i]!, wants = [...d.wants];
      if (!wants.length) { return []; }
      const id = `${at.w}_counsel_${i + 2}`;
      return KyrTemplates.group(this.template, 'counsel', { id, priest: at.priest, above: this.placed(above.name), level: above.id,
        wants: wants.map(w => this.said[w]).join(' ') }, 'deep woods');
    });
  }
  // A level as it is said after "past": one called by where it is ("under the halls") is the rooms there (OR-2506: the
  // keeper had said "Past under the halls it is worse").
  static placed(name: string): string { return /^(under|below|beneath) /.test(name) ? `the rooms ${name}` : name; }
  // The deep place's levels in order, each with what its dwellers and the ways between its rooms want, in the order its
  // rooms are come to; its keeper and its warden after them. Not those still in the workings beyond.
  static depths(plan: DeepPlan, defenses: (species: string) => Defense[]): Depth[] {
    return plan.layout.levels.map(({ id, name, index }) => {
      const here = plan.bands.filter(b => b.level === index && !b.beyond), kept = here.filter(b => b.keeps);
      const rooms = plan.content.filter(c => c.room.level === index).flatMap(c => [
        ...this.fought(here.filter(b => b.room === c.room.id && !b.keeps), defenses),
        ...c.trap && this.written.has(c.trap.trap.mechanism) ? ['pole' as const] : []]);
      return { id, name, wants: new Set([...rooms, ...this.fought(kept, defenses)]) };
    });
  }
  private static fought(bands: DeepBand[], defenses: (species: string) => Defense[]): Want[] {
    return bands.flatMap(b => b.species ? this.wanted(defenses(b.species)) : []);
  }
  // The traps that are words written on a way.
  private static readonly written: ReadonlySet<string> = new Set(['arcane glyph', 'magical rune']);
  // What a kind of creature's defenses want of whoever fights it, by the catalog's own defenses.
  static wanted(defenses: Defense[]): Want[] {
    return [
      ...defenses.some(d => d.kind === 'reduction' && d.unless?.includes('bludgeoning')) ? ['blunt' as const] : [],
      ...defenses.some(d => d.kind === 'resistance' && d.to?.includes('fire') && (d.amount ?? 0) < 0) ? ['fire' as const] : [],
    ];
  }
}
