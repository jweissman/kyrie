import { DeepLoosed } from '../../src/world/deep/deep-loosed';
import { DeepMechanisms } from '../../src/world/deep/deep-mechanisms';
import { DeepPurposes, type DeepPurpose } from '../../src/world/deep/deep-purposes';
import { DeepWrong } from '../../src/world/deep/deep-wrong';
import type { DeepLayout } from '../../src/world/deep/deep-layout';
import type { Settlement } from '../../src/world/region-writer';
import { ModuleSource } from '../../src/world/kyr-values';
import { ModuleWriter, type Change } from 'kyr-lang';
import { TinyCrypt } from './tiny-crypt';
import type { Tiny } from './tiny';

// A deep place as few rooms large as its wrong is made, mended and paid for in: its art, its rooms by level, what lies
// between them, and what stands in it besides ({kyr}); and a world whose first deep is of that art (FirstDeep.of).
interface Small { art: string; world: string; rooms: Record<string, string[]>; between: [string, string, string?][];
  kyr: string[] }
const link = (a: string, b: string, more: object = {}) => ({ id: `deep_${a}__deep_${b}`, name: `the way to ${b}`, kind: 'path',
  a: `deep_${a}`, b: `deep_${b}`, minutes: 1, ...more });

// TinyCrypt's village with the wrong of what lies under it (data/generation/deep/mechanisms.kyrt, filled from the deep
// place's own file).
export class TinyWrong {
  static readonly town = { id: 'v', name: 'Ley' } as Settlement;
  static readonly cisterns: Small = { art: 'water', world: 's5',
    rooms: { top: ['race_head', 'stair_head'], low: ['stair_foot', 'pump', 'deep_gate'], cistern: ['landing', 'archive'],
      still: ['heart', 'source'] },
    between: [['stair_head', 'stair_foot', 'winch'], ['deep_gate', 'landing', 'seal']],
    kyr: ['Place deep_cistern "the deep cistern" is room underground 3 down.',
      'Passage deep_down "the steps in the wall" is path between deep_archive and deep_heart taking 1 minutes.',
      'Measure deepWater(place). Measure deepPumped(place).'] };
  static readonly barrow: Small = { art: 'bone', world: 's0',
    rooms: { barrow: ['chamber', 'back_stone'], halls: ['stair_foot', 'embalmers', 'kings_door'], grave: ['guard_room', 'heart'] },
    between: [['back_stone', 'stair_foot', 'winch'], ['kings_door', 'guard_room', 'seal']],
    kyr: ['Person deep_men "the king\'s men" at deep_guard_room { Role "the king\'s own". Species rat. Numbers 1. Level 1. Temperament wary. }',
      'Item deep_jar "a jar of noonlight" is noonlight at deep_embalmers.',
      'Entity deep_bane: fact "The king cannot abide the day.".',
      'Relation v_found(group). Initially Assert v_found(party).',
      'Person v_overdue "Herward" at deep_stair_foot { Role "a delver". Peaceable. Pronouns he. }',
      'Relation deepLevelOf(place, place). Measure deepMoved(group). Initially Assert deepLevelOf(deep_kings_door, deep_halls).',
      'Place deep_halls "the halls" is room underground 2 down.'] };
  static readonly mine: Small = { art: 'deep', world: 's6',
    rooms: { adit: ['crossing', 'shaft_head'], haulage: ['shaft_bottom', 'hall', 'seal'],
      drowned: ['stair_foot', 'strongroom', 'heart'] },
    between: [['shaft_head', 'shaft_bottom', 'winch'], ['seal', 'stair_foot', 'seal']],
    kyr: ['Item deep_jar "a jar of noonlight" is noonlight at deep_strongroom.',
      'Entity deep_bane: fact "What was walled in cannot bear the noon.".',
      'Relation v_found(group). Initially Assert v_found(party).',
      'Person v_overdue "Herward" at deep_shaft_bottom { Role "a delver". Peaceable. Pronouns he. }'] };
  static purpose(of: Small): DeepPurpose { return DeepWrong.dress(DeepPurposes.of(of.art)!, 'Ley'); }
  static layout(of: Small): DeepLayout {
    const rooms = Object.entries(of.rooms);
    return { site: 'deep', levels: rooms.map(([id, roles]) => ({ id: `deep_${id}`, flooded: id === 'cistern',
      rooms: roles.map(role => ({ id: `deep_${role}`, role })) })),
    links: [...rooms.flatMap(([, roles]) => roles.slice(1).map((role, i) => link(roles[i]!, role))),
      ...of.between.map(([a, b, mechanism]) => link(a, b, { mechanism, between: true }))] } as unknown as DeepLayout;
  }
  static kyr(of: Small): string {
    const layout = this.layout(of), purpose = this.purpose(of), rooms = layout.levels.flatMap(l => l.rooms);
    const plain = layout.links.filter(l => !l.between && l.a !== 'deep_landing'), region = this.region(of);
    const loosed = [{ room: layout.levels.at(-1)!.rooms[0]!, dwellers: { id: 'deep_men' } }] as never;
    return [...rooms.map(r => `Place ${r.id} "the ${r.role.replace('_', ' ')}" is room underground 2 down.`),
      ...plain.map(l => `Passage ${l.id} "${l.name}" is path between ${l.a} and ${l.b} taking 1 minutes.`),
      `Passage deep_in "the way in" is path between deep and ${rooms[0]!.id} taking 1 minutes.`, ...of.kyr,
      'Person deep_keeper "the keeper" at deep_heart { Role "what is kept". Species rat. Numbers 1. Level 1. Temperament wary. }',
      'Place v_taproom "the healer\'s house" is room within v.',
      'Passage v_inn_door "the healer\'s door" is door between v_green and v_taproom taking 1 minutes.',
      'Person v_innkeeper "Elara" at v_taproom { Role "a healer". Peaceable. Pronouns she. }',
      'Relation v_stands(group, place). Initially Assert v_stands(hob, v_green).', TinyCrypt.hob,
      ...ModuleSource.text([...DeepWrong.lines(this.town, { w: 'deep', site: 'the old place', wild: DeepWrong.wild(region),
        purpose, layout, last: rooms.at(-1)!.id }), ...DeepWrong.seen(region, this.town),
      ...DeepWrong.calls(region, this.town),
      ...DeepMechanisms.lines(layout, { fate: 'they went.', oldup: 'AQUA' }, purpose.mechanisms),
      ...DeepLoosed.lines(layout, loosed, purpose.mechanisms.seal)])].join('\n  ');
  }
  // A country whose first deep is of its art, as far as the wrong asks of one (FirstDeep.of).
  static region({ world }: Small): never {
    return { world, key: world, terrain: 'forest', sites: [], history: {}, settlements: [this.town] } as never;
  }
  static start(of = this.cisterns, callings = ['warrior']): Promise<Tiny> {
    return TinyCrypt.start({ foe: 'rat' }, callings, this.kyr(of),
      { unwronged: ' and not v_wronged()', beyond: ['roles'] });
  }
  // Home to the green from the church, and the page it is told on.
  static async home(t: Tiny): Promise<string> {
    await this.put(t, 'v_shrine').play('To the green');
    return t.journey.latest;
  }
  // Which way a village is told to be: its sign as it is seen, and the healer's word for it.
  static told(of: Small, page: string): { seen: string[]; said: string[] } {
    const { signs, home } = DeepPurposes.of(of.art)!.wrong!, wild = DeepWrong.wild(this.region(of));
    const line = (x: string) => x.replaceAll('{town}', 'Ley').replaceAll('{wild}', wild);
    return { seen: Object.entries(signs).filter(([, x]) => page.includes(line(x))).map(([k]) => k),
      said: Object.entries(home).filter(([, x]) => page.includes(x.split(' says')[0]!)).map(([k]) => k) };
  }
  // The world moved on without the play between, by calls as Kyr has them (`at(party, deep)`).
  static set(t: Tiny, change: { off?: string[]; on?: string[] }): Tiny {
    const c = t.campaign as unknown as { world: { apply(x: Change[]): unknown }; commit(w: unknown): void };
    const calls = (kind: 'assert' | 'retract', all: string[] = []) => all.map(x => {
      const [, name, args] = /^(\w+)\((.*)\)$/.exec(x)!, own = new Set(t.campaign.module.entities.map(e => e.id));
      return { kind, call: ModuleWriter.call(name!, ...args!.split(', ').map(y => own.has(`t__${y}`) ? `t__${y}` : y)) };
    });
    c.commit(c.world.apply([...calls('retract', change.off), ...calls('assert', change.on)] as Change[]));
    return t.look();
  }
  static put(t: Tiny, place: string): Tiny {
    return this.set(t, { off: [`at(party, ${t.where()!.replace('t__', '')})`], on: [`at(party, ${place})`] });
  }
}
