import country from '../../../data/generation/deep/country.json';
import { Draw } from '../land/draw';
import { Challenge } from '../challenge';
import type { DeepGroup, DeepPurpose } from './deep-purposes';
import type { DeepDwellers } from './deep-pacing';

// The first dungeon's own country (data/generation/deep/country.json): who has come in out of the country round it to
// live in its first level, and who leads them there, by the country's terrain; and the habitats whose creatures may
// have come down into the levels below (Parties, DeepPacing.composed). Each deep of the repertoire was written for the
// woods; under a fen, the fells or the snow its first level held the woods' dwellers and the deep's one leader in
// every start (the hundred starts' census: the first level's boss of four kinds, one for each kind of deep). The
// forest has no row: the woods' deep is the woods' as written, and the world gate's reference lives with it.
// And who keeps the way down from its second level (leaders, OR-8901): the census's second levels had been led by the
// deep's own two leaders of that depth, or a party of its creatures, in every start.
export interface DeepCountry { terrain: string; dwellers: DeepGroup[]; elites: DeepGroup[]; leaders: DeepGroup[] }
export class DeepCountries {
  static readonly table = country as { habitats: Record<string, string[]>; dwellers: Record<string, DeepGroup[]>;
    elites: Record<string, DeepGroup[]>; leaders: Record<string, DeepGroup[]> };
  // A band one time in three, the level's leader one time in two.
  static readonly odds = { band: 1 / 3, elite: 1 / 2 };
  // The deep as it lies under a country of this terrain: its country's bands for its first level, and the country's
  // habitats beside its own for the levels below.
  static dress(purpose: DeepPurpose, terrain: string): DeepPurpose {
    const t = this.table, dwellers = t.dwellers[terrain] ?? [], elites = t.elites[terrain] ?? [];
    const habitats = t.habitats[terrain] ?? [], leaders = t.leaders[terrain] ?? [];
    if (!dwellers.length && !elites.length && !habitats.length && !leaders.length) { return purpose; }
    return { ...purpose, country: { terrain, dwellers, elites, leaders },
      ...purpose.dwellerHabitats?.length ? { dwellerHabitats: [...new Set([...purpose.dwellerHabitats, ...habitats])] }
        : {} };
  }
  // A room of the first level holding the country's band in place of the deep's own, drawn by the room apart from
  // the level's run (so that the level's traps, riddles and treasure are as they were): of the same bearing, one that
  // slinks off for one that slinks off and one that stands for one that stands, so that the way in still meets the
  // resistance it did (DeepPacing.standing, secured). Its aspect kept only for a creature.
  static band(d: DeepDwellers, purpose: DeepPurpose, key: string): DeepDwellers {
    const c = purpose.country;
    if (!c) { return d; }
    const wary = d.group.temperament === 'wary';
    const list = (d.elite ? c.elites : c.dwellers).filter(g => (g.temperament === 'wary') === wary);
    // By the world's key and the room: a room has the same id in every world, and by the id alone the same rooms had
    // held the country's band in all of them, and most rooms in none (the snow's tiger in one start of fourteen).
    // Whether, and which, each by a key of its own: one draw's first two numbers had never picked the first of two.
    if (!list.length || !new Draw(`${key}:${d.id}:country`).chance(d.elite ? this.odds.elite : this.odds.band)) { return d; }
    const group = new Draw(`${key}:${d.id}:country:which`).pick(list), { aspect, ...rest } = d;
    return { ...rest, group, ...aspect && group.species ? { aspect } : {} };
  }
  // A leader of the second level standing for the country's (OR-8901): a room held by one of the deep's own leaders,
  // as drawn for it (before any party of the canon's creatures is composed in its place: DeepPacing.composed), holds
  // one of the country's instead one time in two, drawn by the room under keys of its own, so that the level's traps,
  // riddles and treasure are as they were. Of the same bearing, at the leader's level, and no heavier than the one it
  // stands for (Challenge, by kind and count): who keeps the way down differs from start to start, never more of it.
  static leader(d: DeepDwellers, purpose: DeepPurpose, key: string): DeepDwellers {
    const c = purpose.country;
    if (!c?.leaders.length || !d.elite) { return d; }
    const wary = d.group.temperament === 'wary', most = this.weight(d.group);
    const list = c.leaders.filter(g => (g.temperament === 'wary') === wary && this.weight(g) <= most);
    if (!list.length || !new Draw(`${key}:${d.id}:country`).chance(this.odds.elite)) { return d; }
    const group = new Draw(`${key}:${d.id}:country:which`).pick(list);
    return { id: d.id, level: d.level, group, elite: true, ...d.aspect ? { aspect: d.aspect } : {} };
  }
  // How much a band is, as Parties spends a budget (Challenge, by its kind and count).
  static weight(g: DeepGroup): number { return Challenge.of(g.species ?? g.ancestry ?? '') * g.count; }
}
