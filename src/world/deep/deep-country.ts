import country from '../../../data/generation/deep/country.json';
import { Draw } from '../land/draw';
import type { DeepGroup, DeepPurpose } from './deep-purposes';
import type { DeepDwellers } from './deep-pacing';

// The first dungeon's own country (data/generation/deep/country.json): who has come in out of the country round it to
// live in its first level, and who leads them there, by the country's terrain; and the habitats whose creatures may
// have come down into the levels below (Parties, DeepPacing.composed). Each deep of the repertoire was written for the
// woods; under a fen, the fells or the snow its first level held the woods' dwellers and the deep's one leader in
// every start (the hundred starts' census: the first level's boss of four kinds, one for each kind of deep). The
// forest has no row: the woods' deep is the woods' as written, and the world gate's reference lives with it.
export interface DeepCountry { terrain: string; dwellers: DeepGroup[]; elites: DeepGroup[] }
export class DeepCountries {
  static readonly table = country as { habitats: Record<string, string[]>; dwellers: Record<string, DeepGroup[]>;
    elites: Record<string, DeepGroup[]> };
  // A band one time in three, the level's leader one time in two.
  static readonly odds = { band: 1 / 3, elite: 1 / 2 };
  // The deep as it lies under a country of this terrain: its country's bands for its first level, and the country's
  // habitats beside its own for the levels below.
  static dress(purpose: DeepPurpose, terrain: string): DeepPurpose {
    const t = this.table, dwellers = t.dwellers[terrain] ?? [], elites = t.elites[terrain] ?? [];
    const habitats = t.habitats[terrain] ?? [];
    if (!dwellers.length && !elites.length && !habitats.length) { return purpose; }
    return { ...purpose, country: { terrain, dwellers, elites },
      ...purpose.dwellerHabitats?.length ? { dwellerHabitats: [...new Set([...purpose.dwellerHabitats, ...habitats])] }
        : {} };
  }
  // A room of the first level holding the country's band in place of the deep's own, drawn by the room apart from
  // the level's run (so that the level's traps, riddles and treasure are as they were): of the same bearing, one that
  // slinks off for one that slinks off and one that stands for one that stands, so that the way in still meets the
  // resistance it did (DeepPacing.standing, secured). Its aspect kept only for a creature.
  static band(d: DeepDwellers, purpose: DeepPurpose): DeepDwellers {
    const c = purpose.country;
    if (!c) { return d; }
    const wary = d.group.temperament === 'wary';
    const list = (d.elite ? c.elites : c.dwellers).filter(g => (g.temperament === 'wary') === wary);
    // Whether, and which, each by a key of its own: one draw's first two numbers had never picked the first of two.
    if (!list.length || !new Draw(`${d.id}:country`).chance(d.elite ? this.odds.elite : this.odds.band)) { return d; }
    const group = new Draw(`${d.id}:country:which`).pick(list), { aspect, ...rest } = d;
    return { ...rest, group, ...aspect && group.species ? { aspect } : {} };
  }
}
