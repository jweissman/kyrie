import type { DeepLayout, DeepRoom, MeantLevel } from './deep-layout';
import type { DeepPurpose } from './deep-purposes';
import { DeepBelow } from './deep-below';
import { DeepDanger } from './deep-danger';
import { DeepPacing, type DeepContent, type DeepDwellers } from './deep-pacing';
import { DeepRooms } from './deep-rooms';
import { DeepTime } from './deep-time';

// Who lives in a deep site, as the plan has them: by name, the room they are in and its level, their own level and how
// many they are, and what kind of creature, where they are one the canon knows. beyond: waiting in the workings beyond
// their level, to come in where another is gone (DeepTime). keeps: the keeper of the heart, or a level's warden; or the
// leader who holds a level's gate (DeepGates).
export interface DeepBand { id: string; name: string; room: string; level: number; rank: number; count: number;
  species?: string; beyond?: true; keeps?: true }
// A deep site before a line of it is written (DR-403, OR-11186): its levels, each with what it was for, its landmark
// and its gate; what each room holds; and everyone who lives in it, those the rooms were given, the newcomers and those
// after them, the keeper of what the makers died for and the wardens of the old dark. The town reads it (its board,
// TownTally; its priest, WoodsCounsel), and the site is written from the same records, so that the two cannot differ:
// they had read the lines already written, by patterns, and a line worded otherwise would have lost a band unsaid.
export interface DeepPlan { purpose: DeepPurpose; layout: DeepLayout<MeantLevel>; key: string; content: DeepContent[];
  bands: DeepBand[] }
export class DeepPlans {
  // waves: how many bands come in on each level, one after another.
  static of(laid: Pick<DeepPlan, 'purpose' | 'layout' | 'key'>, at: { waves: number; below: boolean }): DeepPlan {
    const { purpose, layout, key } = laid, content = DeepPacing.plan(purpose, layout, key);
    const { id, heart } = this.kept(layout), k = purpose.keeper;
    return { ...laid, content, bands: [...content.flatMap(c => this.dwelling(c)),
      ...layout.levels.flatMap(level => DeepTime.coming(purpose, level, content, { key, waves: at.waves })
        .flatMap(w => w.second ? [w, w.second] : [w]).map(w => ({
          id: w.id, name: w.group.label, room: DeepTime.beyond(level), level: level.index, rank: w.rank,
          count: w.group.count, ...this.kind(w.group), beyond: true as const }))),
      { id, name: k.label, room: heart.id, level: heart.level, rank: DeepDanger.keeper(heart.level), count: 1,
        ...this.kind(k), keeps: true },
      ...(at.below ? DeepBelow.wardens(purpose, layout, key) : []).map(({ warden, ...w }) => ({ id: w.id,
        name: warden.label, room: w.den.id, level: w.level.index, rank: w.rank, count: warden.count,
        ...this.kind(warden), keeps: true as const }))] };
  }
  // The keeper of a site's heart, and the room it is in.
  static kept(layout: DeepLayout): { id: string; heart: DeepRoom; bottom: DeepRoom[] } {
    const hearts = layout.levels.flatMap(l => l.rooms).filter(r => r.role === 'heart');
    const bottom = layout.levels[hearts[0]?.level ?? layout.levels.length - 1]!.rooms;
    return { id: `${layout.site}_keeper`, heart: bottom.find(r => r.role === 'heart') ?? bottom.at(-1)!, bottom };
  }
  // A room on the first floor's way down, past the one a company comes in at: one nobody lives in, where there is one.
  static niche({ layout, bands }: Pick<DeepPlan, 'layout' | 'bands'>): string | undefined {
    const passed = DeepPacing.passed(layout).slice(1);
    return passed.find(room => !bands.some(b => b.room === room)) ?? passed[0];
  }
  private static dwelling(c: DeepContent): DeepBand[] {
    const d = c.dwellers, at = { room: c.room.id, level: c.room.level };
    return d ? [{ ...at, id: d.id, name: DeepRooms.label(d), ...this.reckoned(d), ...d.holds ? { keeps: true } : {} },
      ...d.beside ? [{ ...at, id: d.beside.id, name: d.beside.group.label, ...this.reckoned(d.beside) }] : []] : [];
  }
  private static reckoned(d: Pick<DeepDwellers, 'group' | 'level'>): Pick<DeepBand, 'rank' | 'count' | 'species'> {
    return { rank: d.level, count: d.group.count, ...this.kind(d.group) };
  }
  private static kind(g: { species?: string }): Pick<DeepBand, 'species'> { return g.species ? { species: g.species } : {}; }
}
