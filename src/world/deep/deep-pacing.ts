import world from '../../../data/generation/scenes/orsino-world.json';
import { Draw } from '../land/draw';
import { Canon } from '../../canon/canon';
import { CreatureVariants } from '../../creature-variants';
import { Parties, type Living } from '../parties';
import { RegionMarvels, type Trap } from '../region-marvels';
import type { DungeonTables } from '../../registry/orsino-world';
import { DeepCountries } from './deep-country';
import type { DeepGroup, DeepPurpose } from './deep-purposes';
import type { DeepLayout, DeepLevel, DeepLink, DeepRoom } from './deep-layout';
import { Stones, type DeepStone } from './stones';
import { DeepPlacement } from './deep-placement';
import { DeepDanger } from './deep-danger';
import { DeepGates } from './deep-gates';
import { DeepSeconds } from './deep-seconds';
import { Challenge } from '../challenge';

// Who is met in a room: a group of a depth's dwellers, at a level, perhaps with an aspect; an elite is fewer and
// stronger.
export interface DeepDwellers { id: string; group: DeepGroup; level: number; aspect?: string; elite?: boolean;
  // A party's second kind, beside the first (see Parties); and a party beyond the room's danger.
  beside?: { id: string; group: DeepGroup; level: number }; overwhelming?: boolean;
  // The level's own leader, who holds its gate (DeepGates): the ways down nobody has by them.
  holds?: string[] }
// What a room holds, by its place in its level's run (Orsino's room guide: entrance, mob, trap, treasure, elite…).
export interface DeepContent {
  room: DeepRoom; guide: string; dwellers?: DeepDwellers; trap?: { way: DeepLink; trap: Trap; key: string };
  treasure?: { items: string[]; coin: number; stones?: DeepStone[] };
  riddle?: string; wonder?: string; special?: boolean;
}

// A room as its dwellers are dealt to it: the level's bands and leaders in their turn, how deep it is and how far along
// (i), whether a band that stands is on the level already, and the leader who holds its gate.
// met: the kinds the level has already, its holder's first (OR-11178). living: the canon's kinds of its habitats.
interface Dealt { purpose: DeepPurpose; key: string; room: DeepRoom; groups: DeepGroup[]; elites: DeepGroup[];
  depth: number; i: number; stood: boolean; holder?: DeepGroup; met: Set<string>; living: Living }

// How a deep site is paced, as Orsino paced a dungeon (roomSequences, roomOverlays): each level takes a run of room
// guides by its flavour (standard, dangerous, lucrative, balanced), given out along the level from where it is
// entered; each guide gives the odds of a fight, a trap, a riddle, a wonder and how much treasure. What is met rises
// with depth: Orsino's challenge (one at the top, one more for each level, more again a third of the way along each
// run), aspects rarer and stronger deeper, traps that do more harm the deeper they are set, treasure of a better
// tier. The deepest room is the keeper's.
export class DeepPacing {
  static readonly tables = (world as unknown as { dungeon: DungeonTables }).dungeon;
  static readonly flavors = ['standard', 'dangerous', 'lucrative', 'balanced'];
  // Kyrie's floor under Orsino's odds of a fight, by room guide (the owner, 26 November: "add 3x-10x more combat to the
  // game… better to overdo than fail to communicate the core pleasure of a system like this"). Orsino's dungeon had a
  // fight in about four rooms of ten (a mob or an elite always; a trap's, a treasure's or the entrance's one time in
  // five or ten); here most rooms below the mouth are someone's, and a hoard is seldom left unwatched.
  static readonly fights: Readonly<Record<string, number>> = { entrance: 0.35, trap: 0.6, treasure: 0.75,
    puzzle: 0.5, special: 0.5, empty: 0.6, wonder: 0.4 };
  // The most harm a trap may do on an average roll, by depth: a short fall at the top, a long one at the bottom.
  static readonly caps = [10.5, 17.5, 28, 45, 45, 60, 75];
  // Treasure tiers by depth: Orsino's draw (mostly negligible or minor) at the top, a tier better each level down.
  static readonly tiers = ['negligible', 'minor', 'major', 'grand', 'legendary'];
  // The least a room's coin comes to before its depth and its guide's generosity (OR-7354): a purse that pays a
  // first level's way. At one, a barrow's first level held some forty coin in seven rooms, and a company owing fifty
  // could pay it only by selling its own gear.
  static readonly purse = 4;
  // And what each level down adds to it: a level worth its danger, by what lies in its every room and not by the luck
  // of one thing in it. At three, pufopude's second level held 337 to its first's 202, and had passed for ten times as
  // much by one mail shirt a band carried (test/features/world/the-first-level-pays).
  static readonly deeper = 20;
  static plan(purpose: DeepPurpose, layout: DeepLayout, key: string): DeepContent[] {
    const living = Parties.eligible(purpose.dwellerHabitats ?? []);
    return layout.levels.flatMap(level =>
      this.level({ purpose, layout, level, key, living }, new Draw(`${key}:pace:${level.index}`)));
  }
  private static level(at: { purpose: DeepPurpose; layout: DeepLayout; level: DeepLevel; key: string; living: Living },
    draw: Draw): DeepContent[] {
    const { purpose, layout, level, key, living } = at, order = this.order(layout, level);
    const sequence = draw.pick(this.tables.sequences[draw.pick(this.flavors)]!);
    const groups = draw.shuffle(this.groups(purpose.dwellers, level.index));
    const held = DeepGates.of(purpose, layout, level, key);
    // The leader who holds the level's gate leads nowhere else on it (see dealt).
    const leaders = draw.shuffle(this.groups(purpose.elites ?? purpose.dwellers, level.index));
    const others = leaders.filter(g => g !== held?.dwellers.group), elites = others.length ? others : leaders;
    // The keeper's rooms are its own: nothing else lives where it does, or where it goes to ground; nor in a level's
    // warden's den (DeepBelow).
    const spec = purpose.levels[level.index];
    const kept = new Set(['heart', purpose.keeper.refuge, spec?.warden, spec?.safe]), laid = new Set<string>();
    // The first band a level holds, from where it is entered, is one that stands (the way in meets resistance: the
    // reference game's town sends a new life down into it, and a level of bats, beetles and robbers who all slink off
    // had given it none); the rest come in their drawn turn.
    let stood = false;
    const met = new Set(held ? [Parties.kind(held.dwellers.group)] : []);
    // The first level's entrance is no one's, and no way out of it is trapped: a secure entry, where a company comes
    // in, makes camp and comes back to (AGENTS.md's starting world). On s0 beetles had it, and a snare its only way on.
    const door = level.index === 0 ? order[0]?.room.id : undefined;
    const path = level.index === 0 ? this.way(layout, level, order[0]?.room.id) : new Set<string>();
    const feet = this.feet(layout, level);
    const hoards = new Set(Object.keys(purpose.roles).filter(r => purpose.roles[r]!.hoard));
    const drawn = order.map(({ room, way }, i) => {
      const guide = i === 0 ? 'entrance' : sequence[i % sequence.length]!, odds = this.tables.overlays[guide]!;
      const content: DeepContent = { room, guide }, led = !!odds.challenging;
      if (draw.next() < Math.max(odds.encounter, this.fights[guide] ?? 0) && groups.length && !kept.has(room.role)
        && room.id !== door) {
        // Drawn by the room (stable identity), so that a fight placed or not leaves the level's traps, riddles and
        // treasure as they were: more fights are not more coin.
        if (!stood && !led) { this.standing(groups); }
        content.dwellers = this.dealt({ purpose, key, room, groups, elites, depth: level.index, stood, met, living,
          i: feet.has(room.id) ? 0 : i, ...held ? { holder: held.dwellers.group } : {} }, led);
        stood ||= content.dwellers.group.temperament !== 'wary';
        for (const d of [content.dwellers, content.dwellers.beside]) { if (d) { met.add(Parties.kind(d.group)); } }
      }
      if (way && !way.between && draw.next() < odds.trap && way.a !== door && way.b !== door) {
        content.trap = this.trap(way, level.index, draw, laid);
      }
      if (draw.next() < odds.puzzle) { content.riddle = this.riddle(level.index, draw); }
      if (draw.next() < odds.wonder) { content.wonder = draw.pick(this.wonders(purpose)); }
      content.treasure = this.treasure({ purpose, depth: level.index, key: `${key}:${room.id}` }, odds.treasure, draw);
      if (guide === 'special') { content.special = true; }
      return content;
    });
    // Who lives where, settled, and the level's gate held; then what lies where; then a riddle and a trap, where the
    // level is sure of them.
    const lived = this.doored(this.secured(DeepPlacement.settled(drawn, layout, level), path), layout, kept);
    const guarded = held ? DeepGates.held(lived, held) : lived;
    const joined = DeepSeconds.joined(DeepPlacement.hoarded(guarded, hoards), level, { path, feet, key });
    return this.assured(spec, joined, { depth: level.index,
      draw: new Draw(`${key}:${level.id}:assured`), kept, order, laid });
  }
  // Whoever is dealt to a room: the deep's own, or on the first level under a country it was not written for the
  // country's band, by the room (DeepCountries); on the second, for a leader, the country's one time in two (OR-8901);
  // and below the first, a party of the canon's creatures in place of the deep's own (composed), but never one that
  // would slink off in place of the level's first that stands. A room dealt the leader who holds the level's gate
  // (DeepGates) has one of the level's bands instead: they are at their post.
  private static dealt(at: Dealt, led: boolean): DeepDwellers {
    const { purpose, key, room, depth } = at;
    const drawn = this.dwellers({ ...at, groups: led ? at.elites : at.groups }, led, new Draw(`${key}:${room.id}:dwellers`));
    const theirs = depth === 0 ? DeepCountries.band(drawn, purpose, key)
      : depth === 1 ? DeepCountries.leader(drawn, purpose, key) : drawn;
    const own = at.met.has(Parties.kind(theirs.group)) ? drawn : theirs;
    if (led && own.group === at.holder) { return this.dealt(at, false); }
    // The first level's own as written, until one of them would come twice.
    const kept = own !== drawn || (depth === 0 && !at.met.has(Parties.kind(own.group)));
    const party = kept ? own : this.composed(own, purpose, key, at);
    if (at.stood || party.group.temperament !== 'wary') { return party; }
    // Its own, unless the level has had them: then these stand.
    return at.met.has(Parties.kind(own.group)) ? { ...party, group: { ...party.group, temperament: 'defensive' } } : own;
  }
  // A level below the makers' works is sure of a riddle and a trap (the owner's play of 5 December: every floor with
  // its puzzle and its trap): where its run drew none, the first room past where it is entered that is no keeper's or
  // camp's holds the riddle, and the first way on that is no stair the trap. Drawn by the level's own key, so that a
  // level whose run drew both is as it was.
  private static assured(spec: { assured?: boolean } | undefined, contents: DeepContent[],
    at: { depth: number; draw: Draw; kept: Set<string | undefined>; order: { room: DeepRoom; way?: DeepLink }[];
      laid: Set<string> }): DeepContent[] {
    if (!spec?.assured) { return contents; }
    const open = contents.slice(1).filter(c => !at.kept.has(c.room.role));
    if (!contents.some(c => c.riddle) && open[0]) { open[0].riddle = this.riddle(at.depth, at.draw); }
    const ways = at.order.filter(o => o.way && !o.way.between);
    const room = ways[0] && contents.find(c => c.room.id === ways[0]!.room.id);
    if (!contents.some(c => c.trap) && room) { room.trap = this.trap(ways[0]!.way!, at.depth, at.draw, at.laid); }
    return contents;
  }
  // A secure entry (AGENTS.md's starting world: the first dungeon has gear to find near a secure entry, its serious
  // resistance deeper): on the first level, the way from where it is entered to its way down holds no band that falls
  // on whoever comes in (savage), and the first band met on it is within the top's challenge of one (Orsino's, as
  // Parties spends a budget). One drawn there otherwise changes rooms with a band off that way that is neither, the
  // furthest in of them, one that stands before one that slinks off, else the least of them (what falls on whoever
  // comes in and wanders goes deepest from the way in: iscoed's and a1's barrow dead to the recess, not beside the
  // passage, where their wandering was asked after more); nothing is weakened or taken away, and every other
  // room keeps what it drew (as DeepPlacement settles a level, whose rule stands here too: nothing that lies in wait
  // comes to the spine). On s7 the barrow's long passage, the first level's one
  // way on, had held three of the mound's dead, who felled a first-level warrior 24 fights in 84 beside her
  // companion: a company that would not risk her never went past (OR-7113). The wren adit's goblins keep their room.
  private static secured(contents: DeepContent[], path: Set<string>): DeepContent[] {
    const on = contents.filter(x => path.has(x.room.id) && x.dwellers && !x.dwellers.elite);
    for (const [i, c] of on.entries()) {
      const g = c.dwellers!.group;
      if (i === 0 ? this.fits(g) : g.temperament !== 'savage') { continue; }
      const off = contents.filter(t => !path.has(t.room.id) && t.dwellers && !t.dwellers.elite && !t.dwellers.beside
        && this.weight(t.dwellers.group) < this.weight(g)
        && !(c.room.y === 1 && t.dwellers.group.temperament === 'ambush'));
      const fit = off.filter(t => this.fits(t.dwellers!.group));
      const target = fit.findLast(t => t.dwellers!.group.temperament !== 'wary') ?? fit.at(-1)
        ?? off.sort((x, y) => this.weight(x.dwellers!.group) - this.weight(y.dwellers!.group))[0];
      if (target) { DeepPlacement.swap(c, target); }
    }
    return contents;
  }
  // Its other door from outside, a vent to the hillside, is as secure as the stair (OR-11107: a lone mage sent to
  // search the old air shaft had climbed down on to a great cave spider, on the fifth act of her life): a band there
  // that lies in wait, falls on whoever comes in or is beyond a company of one changes rooms with one off both ways in
  // that is none of these, the furthest in of them, else goes to an empty room; each where it may stand
  // (DeepPlacement).
  private static doored(contents: DeepContent[], layout: DeepLayout, kept: Set<string | undefined>): DeepContent[] {
    const door = contents.find(c => c.room.role === 'vent');
    if (!door || this.mild(door)) { return contents; }
    const off = contents.filter(t => !kept.has(t.room.role) && this.mild(t) && DeepPlacement.fits(layout, door, t));
    const target = off.findLast(t => !!t.dwellers) ?? off.at(-1);
    if (target) { DeepPlacement.swap(door, target); }
    return contents;
  }
  private static mild(c: DeepContent): boolean {
    const d = c.dwellers, how = d?.group.temperament;
    return !d || (!d.elite && !d.beside && how !== 'ambush' && (how === 'wary' || this.fits(d.group)));
  }
  private static fits(g: DeepGroup): boolean { return this.weight(g) <= 1; }
  // How much a band is, as Parties spends a budget (Challenge, by its kind and count); one that falls on whoever
  // comes in, more than any.
  private static weight(g: DeepGroup): number {
    return g.temperament === 'savage' ? Infinity : Challenge.of(g.species ?? g.ancestry ?? '') * g.count;
  }
  // The rooms of the first level on the way from where it is entered to its way down, in the order they are come to.
  static passed(layout: DeepLayout): string[] {
    const [level] = layout.levels;
    return level ? [...this.way(layout, level, this.order(layout, level)[0]?.room.id)].reverse() : [];
  }
  // The rooms of a level on the way from where it is entered to its way down (the nearest room a connector to a deeper
  // level leaves from), by the level's own ways.
  private static way(layout: DeepLayout, level: DeepLevel, arrival?: string): Set<string> {
    const ids = new Set(level.rooms.map(r => r.id));
    const down = new Set(layout.links.filter(l => l.between)
      .flatMap(l => l.oneWay ? [[l.a, l.b]] : [[l.a, l.b], [l.b, l.a]])
      .filter(([from, to]) => ids.has(from!) && layout.levels.some(v => v.index > level.index
        && v.rooms.some(r => r.id === to)))
      .map(([from]) => from!));
    if (!arrival || !down.size) { return new Set(); }
    const back = new Map<string, string | undefined>([[arrival, undefined]]);
    for (const queue = [arrival]; queue.length;) {
      const here = queue.shift()!;
      if (down.has(here)) {
        const out = new Set<string>();
        for (let at: string | undefined = here; at; at = back.get(at)) { out.add(at); }
        return out;
      }
      for (const l of layout.links.filter(x => !x.between && (x.a === here || x.b === here))) {
        const there = l.a === here ? l.b : l.a;
        if (ids.has(there) && !back.has(there)) { back.set(there, here); queue.push(there); }
      }
    }
    return new Set();
  }
  // The first of a level's groups that stands its ground, brought to the head of their turn.
  private static standing(groups: DeepGroup[]): void {
    const at = groups.findIndex(g => g.temperament !== 'wary');
    if (at > 0) { groups.unshift(...groups.splice(at, 1)); }
  }
  // The rooms the ways down from the level above come into, the main one and any other (a winze beside the stair): each
  // an entrance, whoever holds it of the level's own danger and no more. By its place in the run from the main one, a
  // second way's foot had held a party a level graver than the stair's, a bear and what lay in wait beside it, met by
  // a first-level company at the last rung (talirawe's haulage; OR-10700).
  static feet(layout: DeepLayout, level: DeepLevel): Set<string> {
    const ids = new Set(level.rooms.map(r => r.id));
    const above = new Set(layout.levels.filter(l => l.index < level.index).flatMap(l => l.rooms.map(r => r.id)));
    return new Set(layout.links.flatMap(l => l.between && ids.has(l.b) && above.has(l.a) ? [l.b] : []));
  }
  // The rooms of a level in the order they are reached from where it is entered (the first room a connector from
  // above arrives in, or the first of its spine), each with the way it is first reached by: by its own ways, never the
  // longer way round (DeepLayouts.round), by which no room is first come to in its run.
  static order(layout: DeepLayout, level: DeepLevel): { room: DeepRoom; way?: DeepLink }[] {
    const ids = new Set(level.rooms.map(r => r.id));
    const arrival = layout.links.find(l => l.between && ids.has(l.b) && !ids.has(l.a))?.b ?? level.rooms[0]!.id;
    const seen = new Map<string, DeepLink | undefined>([[arrival, undefined]]);
    for (const queue = [arrival]; queue.length;) {
      const here = queue.shift()!;
      for (const l of layout.links.filter(x => !x.between && !x.round
        && (x.a === here || (x.b === here && !x.oneWay)))) {
        const there = l.a === here ? l.b : l.a;
        if (!seen.has(there)) { seen.set(there, l); queue.push(there); }
      }
    }
    return [...seen].map(([id, way]) => ({ room: level.rooms.find(r => r.id === id)!, ...way ? { way } : {} }));
  }
  private static groups(table: { depth: number; groups: DeepGroup[] }[], depth: number): DeepGroup[] {
    const rows = [...table].sort((a, b) => Math.abs(a.depth - depth) - Math.abs(b.depth - depth));
    return [...rows[0]?.groups ?? []];
  }
  // Orsino's challenge for a room: the run's level, one more each level down (as each dungeon of Orsino's module is
  // one more than the last), more a third of the way along, or as its level's shape says (DeepShapes); an elite two
  // higher still, fewer, of a rarer aspect.
  private static dwellers(at: Pick<Dealt, 'room' | 'groups' | 'depth' | 'i' | 'met'>, elite: boolean,
    draw: Draw): DeepDwellers {
    const { room, groups, depth, i, met } = at;
    // The next in their turn whose kind the level has not had, while there is one.
    const [group] = groups.splice(Math.max(0, groups.findIndex(g => !met.has(Parties.kind(g)))), 1) as [DeepGroup];
    groups.push(group);
    const level = DeepDanger.least(depth) + (room.threat ?? Math.max(0, Math.round(i / 3) - 1)) + (elite ? 2 : 0);
    const tier = elite ? (depth > 1 ? 'epic' : 'rare') : depth === 0 ? 'common' : depth === 1 ? draw.pick(['common', 'uncommon'])
      : draw.pick(['uncommon', 'rare']);
    const aspected = elite || draw.next() < 0.3 + 0.2 * depth;
    const list = CreatureVariants.table.rarity[tier] ?? CreatureVariants.table.rarity.common!;
    // Orsino's wildtype is the kind as it is, with nothing to say of it: drawn like the rest, and not told.
    const aspect = aspected && group.species ? draw.pick(list) : undefined;
    return { id: `${room.id}_dwellers`, level, ...aspect && aspect !== 'wildtype' ? { aspect } : {},
      ...elite ? { elite: true } : {},
      group };
  }
  // Below its first level (the way in, its dwellers written for a company new to it), half the rooms of a site whose
  // purpose says where its dwellers may have come from hold a party of the canon's creatures of those habitats instead
  // of a group of creatures written for it, composed for the room's danger (its
  // level as Orsino's challenge): the bestiary met in the deep, not only what the purpose names.
  // Drawn by the room apart from the rest of its level, so what else the level holds is as it was.
  private static composed(d: DeepDwellers, purpose: DeepPurpose, key: string,
    { met, depth, living, i, groups }: Pick<Dealt, 'met' | 'depth' | 'living' | 'i' | 'groups'>): DeepDwellers {
    // The site's own people (its goblins, its tomb-robbers) are its faction, with their own words; only its creatures
    // give way to a party of the canon.
    const draw = new Draw(`${key}:${d.id}:party`);
    if (!purpose.dwellerHabitats?.length || d.group.ancestry) { return d; }
    // A kind the level has had already always gives way, to kinds it has not (OR-11178); the dead at the foot of the
    // first way down never, whom the town's blessing is sold against (TownReturn).
    const foot = i === 0 && depth === 1, own = foot ? this.footed(d) : d;
    const stays = !draw.chance(0.5) || (foot && this.dead(d.group));
    if (own && stays && !met.has(Parties.kind(d.group))) { return own; }
    // For a company of two below the first level, as the bands written there are (three ghouls on the second); for one
    // alone at the foot of a way down, two at most, and of a leader's, whose level is two higher already; between, on
    // the first.
    const company = i === 0 || d.elite ? 1 : depth === 0 ? 1.5 : 2;
    const party = Parties.compose({ habitats: purpose.dwellerHabitats, challenge: d.level, draw, company, living,
      least: DeepDanger.least(depth), without: [...met], written: groups.map(g => Parties.kind(g)), fair: depth === 0,
      ...d.elite ? { most: 3 } : i === 0 ? { most: 2 } : {} });
    if (!party) { return d; }
    const [first, second] = party.members.map(({ level, variations, ...m }) => ({ level,
      group: { species: m.species, count: m.count, label: m.label, role: m.role, temperament: m.temperament,
        ...variations ? { variations } : {} } }));
    const { aspect } = d;
    return { id: d.id, ...first!, ...aspect ? { aspect } : {}, ...d.elite ? { elite: true } : {},
      ...second ? { beside: { id: `${d.id}_beside`, ...second } } : {}, ...party.overwhelming ? { overwhelming: true } : {} };
  }
  // Whoever is written for the foot of the first way down is, like a party composed for it, for one alone: two at most,
  // each of the level its share allows and none under the floor's own (DeepDanger), or none of them (the restless dead
  // of s0's halls, two of the second level, felled a warrior and her friend come down unhurt; the dust at s1's is
  // five warriors' match).
  private static footed(d: DeepDwellers): DeepDwellers | undefined {
    for (let count = Math.min(2, d.group.count); count; count--) {
      const level = Challenge.level(Parties.kind(d.group), Parties.budget(d.level, 1) / count, d.level) ?? 0;
      if (level >= DeepDanger.least(1)) { return { ...d, level, group: { ...d.group, count } }; }
    }
    return undefined;
  }
  private static dead(g: DeepGroup): boolean { return !!g.species && Canon.creature(g.species).type === 'undead'; }
  // A level's traps are of as many mechanisms as it can have: not two pressure plates where one room's ways meet.
  private static trap(way: DeepLink, depth: number, draw: Draw, laid: Set<string>): DeepContent['trap'] {
    const floor = depth ? this.caps[depth - 1]! : 0, cap = this.caps[Math.min(depth, this.caps.length - 1)]!;
    const fitting = RegionMarvels.within(cap, floor * 0.6);
    const fresh = fitting.filter(([, t]) => !laid.has(t.mechanism));
    const [key, trap] = draw.pick(fresh.length ? fresh : fitting.length ? fitting : RegionMarvels.traps);
    laid.add(trap.mechanism);
    const tiers = ['easy', 'easy', 'medium', 'medium', 'hard', 'hard', 'deadly'] as const;
    const tier = tiers[Math.min(depth, tiers.length - 1)]!;
    const dc = world.dungeon.trapDc[tier]!;
    return { way, trap: { ...trap, dc }, key };
  }
  // Orsino's riddle difficulty, by depth: easy at the top, deadly at the bottom.
  private static riddle(depth: number, draw: Draw): string {
    return (['easy', 'medium', 'hard', 'deadly'] as const)[Math.min(3, depth + (draw.next() < 0.25 ? 1 : 0))]!;
  }
  // The wonders that would be in a place like it, of those Kyr can run; any of them, if its purpose does not say.
  private static wonders(purpose: DeepPurpose): string[] {
    const within = RegionMarvels.wonders.filter(([, w]) => w.where === 'within').map(([k]) => k);
    const fit = within.filter(k => purpose.wonders?.includes(k));
    return fit.length ? fit : within;
  }
  // Orsino's treasure for a room, at Orsino's odds for its guide (a treasure room is generous, an empty one is not)
  // and of the depth's tier (mostly the lesser of the depth's two); what it is, its purpose says: what its makers and
  // those after them would have left there; else, and one time in three beside it, Orsino's own loot of the tier,
  // whose better tier is reached deeper whatever the purpose has. A stone is a stone of its own (Stones). And coin, on
  // a village's scale: one ruin held 8.75 times every shop's stock, and paid off a fifty-coin debt before noon (the
  // play-structure investigation's PT-02).
  private static treasure(at: { purpose: DeepPurpose; depth: number; key: string }, generosity: number, draw: Draw):
    { items: string[]; coin: number; stones?: DeepStone[] } {
    const { purpose, depth } = at, low = this.tiers[Math.min(depth, 3)]!, better = this.tiers[Math.min(depth + 1, 4)]!;
    // No better than the purpose has: a mine of the Delvers has no Orsino legendary hoard at its bottom.
    const high = !purpose.finds || purpose.finds[better] ? better : low;
    const tier = draw.next() < 0.8 ? low : high;
    const most = Stones.dearest(depth);
    const list = (purpose.finds?.[tier] ?? Stones.tiers[tier] ?? []).filter(k => Stones.worth(k) <= most);
    const own = (purpose.valuables?.[tier] ?? []).map(v => v.id);
    const count = (draw.next() < 0.3 * generosity ? 1 : 0) + (draw.next() < 0.06 * generosity ? 1 : 0);
    // Most of what is worth carrying home is the makers' own; the rest is gear left lying, by those after them one
    // time in three Orsino's (drawn aside, so that the rest of the room is as it was).
    const aside = new Draw(`${at.key}:loot`), deep = aside.next() < 0.8 ? low : better;
    const drawn = Array.from({ length: Math.min(count, list.length) }, (_, n) => {
      if (own.length && draw.next() < 0.6) { return draw.pick(own); }
      const found = draw.pick(list);
      return purpose.finds && aside.next() < 1 / 3 ? Stones.within(`${at.key}:${n}`, most, k => Stones.loot(deep, k),
        k => Stones.worth(k)) ?? found : found;
    });
    // A stone besides, one time in four where there is anything, as Orsino's gemstone draws one: mostly common or
    // uncommon, now and then rare or better.
    const stones = [...drawn.filter(k => Stones.kinds.has(k)).map((k, n) => Stones.lying(`${at.key}:${n}`, depth, k)),
      ...count && aside.next() < 0.25 ? [Stones.lying(`${at.key}:besides`, depth)] : []].filter(s => !!s);
    const coin = Math.round((this.purse + draw.int(6) + this.deeper * depth) * generosity);
    return { items: drawn.filter(k => !Stones.kinds.has(k)), coin, ...stones.length ? { stones } : {} };
  }
}
