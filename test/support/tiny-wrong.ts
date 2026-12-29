import { DeepMechanisms } from '../../src/world/deep/deep-mechanisms';
import { DeepPurposes, type DeepPurpose } from '../../src/world/deep/deep-purposes';
import { DeepWrong } from '../../src/world/deep/deep-wrong';
import type { DeepLayout } from '../../src/world/deep/deep-layout';
import type { Settlement } from '../../src/world/region-writer';
import { ModuleSource } from '../../src/world/kyr-values';
import { ModuleWriter, type Change } from 'kyr-lang';
import { TinyCrypt } from './tiny-crypt';
import type { Tiny } from './tiny';

// TinyCrypt's village with the wrong of what lies under it (data/generation/deep/mechanisms.kyrt, filled from the
// waterworks' own file), and as few of the deep's rooms as the wrong is made, mended and paid for in.
export class TinyWrong {
  static readonly town = { id: 'v', name: 'Ley' } as Settlement;
  static readonly purpose: DeepPurpose = DeepWrong.dress(DeepPurposes.of('water')!, 'Ley');
  private static readonly rooms = { top: ['race_head', 'stair_head'], low: ['stair_foot', 'pump', 'deep_gate'],
    cistern: ['landing', 'archive'], still: ['heart', 'source'] };
  private static link(a: string, b: string, more: object = {}) {
    return { id: `deep_${a}__deep_${b}`, name: `the way to ${b}`, kind: 'path', a: `deep_${a}`, b: `deep_${b}`, minutes: 1,
      ...more };
  }
  static readonly layout = { site: 'deep', levels: Object.entries(this.rooms).map(([id, roles]) => ({ id: `deep_${id}`,
    flooded: id === 'cistern', rooms: roles.map(role => ({ id: `deep_${role}`, role })) })),
  links: [this.link('race_head', 'stair_head'), this.link('stair_foot', 'pump'), this.link('pump', 'deep_gate'),
    this.link('landing', 'archive'), this.link('heart', 'source'),
    this.link('stair_head', 'stair_foot', { mechanism: 'winch', between: true }),
    this.link('deep_gate', 'landing', { mechanism: 'seal', between: true })] } as unknown as DeepLayout;
  static kyr(): string {
    const { layout, purpose } = this, rooms = layout.levels.flatMap(l => l.rooms);
    const plain = layout.links.filter(l => !l.between && l.a !== 'deep_landing');
    return ['Place deep_cistern "the deep cistern" is room underground 3 down.', ...rooms.map(r => `Place ${r.id} "the ${r.role.replace('_', ' ')}" is room underground 2 down.`),
      ...plain.map(l => `Passage ${l.id} "${l.name}" is path between ${l.a} and ${l.b} taking 1 minutes.`),
      'Passage deep_in "the way in" is path between deep and deep_race_head taking 1 minutes.',
      'Passage deep_down "the steps in the wall" is path between deep_archive and deep_heart taking 1 minutes.',
      'Person deep_keeper "the still water" at deep_heart { Role "what reads back". Species rat. Numbers 1. Level 1. Temperament wary. }',
      'Measure deepWater(place). Measure deepPumped(place).',
      'Place v_taproom "the healer\'s house" is room within v.',
      'Passage v_inn_door "the healer\'s door" is door between v_green and v_taproom taking 1 minutes.',
      'Person v_innkeeper "Elara" at v_taproom { Role "a healer". Peaceable. Pronouns she. }',
      'Relation v_stands(group, place). Initially Assert v_stands(hob, v_green).', TinyCrypt.hob,
      ...ModuleSource.text([...DeepWrong.lines(this.town, { w: 'deep', site: 'the old cisterns', purpose, layout,
        last: 'deep_source' }), ...DeepWrong.of(this.region) ? [...DeepWrong.seen(this.region, this.town),
        ...DeepWrong.calls(this.region, this.town)] : [],
      ...DeepMechanisms.lines(layout, { fate: 'they went.', oldup: 'AQUA' }, purpose.mechanisms)])].join('\n  ');
  }
  // A country whose first deep is the cisterns, as far as the wrong asks of one (FirstDeep.of).
  static readonly region = { world: 's5', key: 's5', sites: [], history: {}, settlements: [this.town] } as never;
  static start(): Promise<Tiny> {
    return TinyCrypt.start({ foe: 'rat' }, ['warrior'], this.kyr(),
      { unwronged: ' and not v_wronged()', beyond: ['roles'] });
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
