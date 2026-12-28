import { ModuleWriter } from 'kyr-lang';
import { Tiny } from './tiny';
import { PlayerView } from '../../src/presentation/player-view';
import { TownReturn } from '../../src/world/town-return';
import { RegionRoom } from '../../src/world/region-room';
import type { Settlement } from '../../src/world/region-writer';
import { TownTally, type TallyTown as Town } from '../../src/world/town-tally';
import type { DeepLayout } from '../../src/world/deep/deep-layout';

// The town's tally-board and its Company (data/generation/town/notice.kyrt's tally groups) in a fragment: a town of
// three (the
// keeper of the board, the shrine-keeper, the store's), a ledge and a deep of three levels of a few rooms, one band on
// each, and the board written for them as TownTally writes it for a drawn world, on the smallest horizon it reads: the
// bonds (rank and deeds), the store's services (a bed of one's own, a coin off) and belongings (chalk and oil).
const room = (id: string, level: number, x: number, name: string) => ({ id, level, role: id, x, y: 1, name, scene: '',
  lit: false });
export class TallyTown {
  static readonly horizon = ['conflict', 'bonds', 'station', 'services', 'belongings', 'needs', 'care', 'probing',
    'houses'];
  static readonly layout: DeepLayout = { site: 'oak_ud', links: [], levels: [
    { id: 'oak_ud_one', index: 0, name: 'the first level', flooded: false, rooms: [room('oak_ud_a', 0, 0, 'the mouth'),
      room('oak_ud_b', 0, 1, 'the passage'), room('oak_ud_c', 0, 2, 'the far room')] },
    { id: 'oak_ud_two', index: 1, name: 'the halls', flooded: false, rooms: [room('oak_ud_d', 1, 0, 'the stair foot'),
      room('oak_ud_e', 1, 1, 'the hall')] },
    { id: 'oak_ud_three', index: 2, name: 'under the halls', flooded: false, rooms: [room('oak_ud_f', 2, 0, 'the den')] }] };
  static readonly bands = [{ id: 'oak_rats', name: 'the rats', room: 'oak_ud_b', level: 0, rank: 12 },
    { id: 'oak_ghouls', name: 'the ghouls', room: 'oak_ud_e', level: 1, rank: 22 },
    { id: 'oak_shades', name: 'the shades', room: 'oak_ud_f', level: 2, rank: 32 },
    { id: 'oak_wyrm', name: 'the wyrm', room: 'oak_ud_f', level: 2, rank: 81 }];
  // The fragment's places by their names, for a way's row.
  static readonly names: Record<string, string> = { oak_green: 'the green', oak_taproom: 'Finnan\'s house',
    oak_shrine: 'the shrine', oak_room: 'the loft over Finnan\'s house',
    oak_ud: 'the stair under the fallen stones', ...Object.fromEntries(TallyTown.layout.levels.flatMap(l =>
      l.rooms.map(r => [r.id, r.name]))) };
  // Who comes in on the first level while the company is up (DeepTime's first newcomers), in the second expedition's
  // fragment: in the workings beyond, or come in (to the far room).
  static readonly comers = { id: 'oak_ud_one_newcomers', name: 'the gnolls', room: 'oak_ud_one_beyond', level: 0,
    rank: 12, beyond: true as const };
  static town(key: string, second = false, veteran = false, wooded = true): Town {
    return { t: 'oak', town: 'Oakhythe', key, site: 'the barrow', wooded, keeper: 'oak_innkeeper',
      keeperName: 'Finnan', house: 'oak_taproom', priest: 'oak_priest', priestName: 'Samwise', merchant: 'oak_merchant',
      merchantName: 'Levan', ledge: 'oak_ud', layout: second ? this.stairs : this.layout,
      bands: second ? [...this.bands, this.comers] : this.bands,
      lost: ['Gervase', 'Jennet'],
      // The second expedition's people (TownReturn), where it is asked for.
      ...second ? { overdue: { lost: 'Swein Pendle', hand: 'Juliana Pendle', folk: 'human', calling: 'warrior',
        // The Company's old hand, and with her the family's arcs (OR-7452), where asked.
        ...veteran ? { veteran: { name: 'Old Pendle', he: false } } : {} } } : {} };
  }
  // The deep with its ways between levels laid (the stair from the far room down to the stair foot, and on), as the
  // second expedition reads it (TownReturn.stair).
  static readonly stairs: DeepLayout = { ...TallyTown.layout, links: [
    { id: 'oak_stair2', a: 'oak_ud_c', b: 'oak_ud_d', kind: 'stair', name: 'the stair', minutes: 3, between: true },
    { id: 'oak_stair3', a: 'oak_ud_e', b: 'oak_ud_f', kind: 'stair', name: 'the stair', minutes: 3, between: true }] };
  // A key whose first three jobs are those a fragment can do without a fight (a lamp, a mark, a stick), found by
  // looking: the draw is the generator's, never set by hand.
  static readonly quiet = Array.from({ length: 60 }, (_, i) => `k${i}`)
    .find(k => !TownTally.jobs(TallyTown.town(k)).slice(0, 3).some(j => j.kind === 'slay'))!;
  // second: the second expedition's people, with its comers come in, or with the Company's old hand (veteran).
  static kyr(key = TallyTown.quiet, coin = 30, extra: string[] = [], second: boolean | 'comers' | 'veteran' = false):
    string {
    const places = this.layout.levels.flatMap(l => l.rooms.map(r =>
      `Place ${r.id} "${r.name}" is room within oak underground.\nInitially Assert deepLevelOf(${r.id}, ${l.id}).`));
    const ways = this.layout.levels.flatMap(l => l.rooms.slice(1).map((r, i) =>
      `Passage ${r.id}_way "the way on" is tunnel between ${l.rooms[i]!.id} and ${r.id}.`));
    return [
      'Place oak "Oakhythe" is settlement.',
      'Place oak_green "the green" is room within oak outdoors.',
      'Place oak_taproom "Finnan\'s house" is room within oak indoors.',
      'Passage oak_tap_door "Finnan\'s door" is door between oak_taproom and oak_green.',
      'Place oak_shrine "the shrine" is room within oak indoors.',
      'Passage oak_shrine_door "the shrine\'s doorway" is doorway between oak_shrine and oak_green.',
      'Place oak_ud "the stair under the fallen stones" is room within oak underground.',
      'Place oak_wood "the old woods" is site within oak.', 'Place oak_ud_site "the barrow" is site within oak.',
      'Initially Assert unlit(oak_ud).',
      'Passage oak_down "the steps down" is steps between oak_green and oak_ud.',
      ...this.layout.levels.map(l => `Place ${l.id} "${l.name}" is level within oak.`),
      'Relation deepLevelOf(place, place).',
      ...places, ...ways,
      'Passage oak_in "the way in" is tunnel between oak_ud and oak_ud_a.',
      'Passage oak_stair2 "the stair" is stair between oak_ud_c and oak_ud_d.',
      'Passage oak_stair3 "the stair" is stair between oak_ud_e and oak_ud_f.',
      // Each band out of the company's way, in its level's workings beyond (a band fought is CI's walk's:
      // test/features/world/the-tally-board).
      ...this.bands.map(b => `Place ${b.id}_den "the workings beyond" is room within ${this.layout.levels[b.level]!.id}.\n`
        + `Person ${b.id} "${b.name}" at ${b.id}_den { Role "${b.name}". Species rat. Numbers 2. Level 1. }`),
      'Person oak_innkeeper "Finnan" at oak_taproom { Role "herb-wife". Ancestry human. Peaceable. Pronouns she. }',
      'Person oak_priest "Samwise" at oak_shrine { Role "priestess". Ancestry human. Peaceable. Pronouns she. }',
      'Person oak_merchant "Levan" at oak_green { Role "keeper of the store". Ancestry human. Peaceable. Pronouns he. }',
      // What the matter is, asked of the keeper: where asking for work begins (OR-423), as TownMatters writes it.
      'Topic oak_innkeeper_matter with oak_innkeeper "Ask {oak_innkeeper} how things are in Oakhythe" when not '
        + 'toldMatter(oak_innkeeper, actor) once { Says "\'Rain on the thatch.\'". On discuss { Assert '
        + 'toldMatter(oak_innkeeper, actor). } }',
      ...second ? ['Place oak_ud_one_beyond "the workings beyond" is room within oak_ud_one.',
        `Person oak_ud_one_newcomers "the gnolls" at ${second === 'comers' ? 'oak_ud_c' : 'oak_ud_one_beyond'} { Role "a pack`
        + ' of gnolls". Species rat. Numbers 2. Level 1. }'] : [],
      // The loft the keeper lets, which the Company's own have for theirs (RegionRoom).
      ...RegionRoom.reference({ id: 'oak', name: 'Oakhythe', innkeeper: 'Finnan' } as Settlement, 'oak_taproom'),
      ...TownTally.lines(this.town(key, !!second, second === 'veteran')),
      ...extra, 'Company party "You" of 1 at oak_taproom.', `Initially Set quantity(party, gold) to ${coin}.`, 'Goal false.',
    ].join('\n');
  }
  // The town whose deep lies under it, its way down still to be found: the same board, chalked once that is.
  static sealed(): Promise<Tiny> {
    const [open, shut] = [true, false].map(wooded => TownTally.lines(this.town(this.quiet, false, false, wooded)).join('\n'));
    return Tiny.start(this.kyr().replace(open!, () => shut!), { horizon: this.horizon, seed: 'tally',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', gear: ['torch'] } as never] });
  }
  static async start(key?: string, coin?: number, extra?: string[], second: boolean | 'comers' = false):
    Promise<Tiny> {
    return Tiny.start(this.kyr(key, coin, extra, second), { horizon: second ? [...this.horizon, 'people'] : this.horizon,
      seed: 'tally', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', gear: ['torch'] } as never] });
  }
  // Told by the keeper, as it was met, who is not up; and below already, so that the Company's hand has come in (DR-510).
  static readonly unup = ['Initially Assert established(oak_unup).', 'Initially Assert knows(party, oak_unup).',
    'Initially Set oak_deepest(party) to 1.'];
  // The town with its second expedition (TownReturn): hailed already, where asked, as a first return leaves it.
  // comers: the first level's newcomers come in since the company came up (else in the workings beyond).
  static second(o: { hailed?: boolean; comers?: boolean } = {}): Promise<Tiny> {
    return this.start(TallyTown.quiet, 30, o.hailed ? ['Initially Assert oak_hail(party).',
      'Initially Assert oak_stake(party).', 'Initially Set oak_stake_by(party) to 432.',
      ...this.unup] : [], o.comers ? 'comers' : true);
  }
  // The second expedition with the Company's old hand and the Pendles' arcs (OR-7452): met already, with coin enough
  // for her price, and whatever the spec asserts of the world besides.
  static pendles(extra: string[] = []): Promise<Tiny> {
    return Tiny.start(this.kyr(TallyTown.quiet, TownReturn.fee, ['Initially Assert oak_hail(party).',
      'Initially Assert oak_stake(party).', 'Initially Set oak_stake_by(party) to 4320.',
      ...this.unup, ...extra], 'veteran'),
    { horizon: [...this.horizon, 'people'], seed: 'tally',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', gear: ['torch'] } as never] });
  }
  static n(t: Tiny, name: string, ...args: string[]): number {
    return t.world.number(ModuleWriter.call(name, ...args));
  }
  static holds(t: Tiny, name: string, ...args: string[]): boolean {
    return t.world.test(ModuleWriter.call(name, ...args));
  }
  static rank(t: Tiny): number { return this.n(t, 'rankIn', 'party', 't__oak_co'); }
  // The aims held, as the page's Notes say them.
  static aims(t: Tiny): string[] { return (PlayerView.observe(t.campaign).objectives ?? []).map(o => o.text); }
  static labels(t: Tiny): string[] { return t.journey.choices().map(c => c.label); }
  static told(t: Tiny): string { return t.journey.taken.at(-1)?.told ?? ''; }
}
