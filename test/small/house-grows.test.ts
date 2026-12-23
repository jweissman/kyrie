import { describe, expect, it } from 'bun:test';
import { EntityIndex, ModuleWriter } from 'kyr-lang';
import { EventDelta } from '../../src/campaign/event-delta';
import { PlaySession } from '../../src/session/play-session';
import type { Ledger } from '../../src/world/compose/ledger';
import { Planner } from '../../src/world/compose/planner';
import { Trace } from '../../src/world/compose/trace';
import { HouseKit } from '../../src/world/house-kit';
import { ModuleSource } from '../../src/world/kyr-values';
import { Tiny } from '../support/tiny';

// A house drawn by its kit gains a room in play (OR-10641): the planner binds what each room is built against as the
// country is written (HouseKit), and the act that builds one more (raise_room) asks the same of the same facts. What is
// built is in the world by the act's own delta: gone into, kept, undone and replayed; and it decides what comes next.
class Finnans {
  static readonly drawn = HouseKit.draw('house', { made: 'hall', room: 'hearth_room' }, [{ made: 'loft', room: 'loft_room' }]);
  static readonly kyr = `
  Place town "Oakhythe" is settlement at 0, 0.
  Place hall "Finnan's house" is room within town at 1, 0 indoors.
  Place loft "the loft" is room within town at 0, 0 indoors.
  Passage ladder "the ladder" is steps between ${this.drawn.hosts.loft} and loft.
  Entity house: homestead "Finnan's house".
  Person finnan "Finnan" at hall { Role "herb-wife". Ancestry human. Peaceable. }
  ${ModuleSource.text(this.drawn.lines).join('\n  ')}
  Initially Assert ownsHome(party, house). Initially Assert keepsHome(finnan, house).
  Initially Assert homeStands(house, town).
  Company party "You" of 1 at hall.
  Initially Set quantity(party, gold) to 100.
  Goal false.`;
  static start(): Promise<Tiny> { return Tiny.start(this.kyr, { horizon: ['houses'] }); }
  static offered(s: PlaySession): string[] {
    return s.campaign.offered().filter(a => a.schema === 'raise_room').map(a => `${a.bindings!.newroom} ${a.bindings!.standing_room}`).sort();
  }
  // What the kit says of the world as it stands in play: where each room could go, and the one it would choose.
  static planned(s: PlaySession): { may: string[]; first: (string | undefined)[] } {
    const world = s.campaign.world, known = { test: world.test.bind(world),
      solve: (...a: Parameters<typeof world.solve>) => [...world.solve(...a)] } as unknown as Ledger;
    const kinds = ['still_room', 'cellar_room'].filter(k => !world.test(ModuleWriter.call('homeHas', 't__house', k)));
    const plan = (room: string, fix: Record<string, string> = {}) => new Planner(known, new Trace(), 'play')
      .plan(HouseKit.kit, { step: room, fix, given: { house: 't__house', made: 'new', room } })?.bindings.host;
    const rooms = world.related('roomOf').map(r => r.args[0]!);
    return { may: kinds.flatMap(k => rooms.filter(r => plan(k, { host: r })).map(r => `${k} ${r}`)).sort(),
      first: kinds.map(k => plan(k)) };
  }
  static has(s: PlaySession, name: string): boolean {
    return s.campaign.module.entities.some(e => e.type === 'place' && e.name === name);
  }
}
describe('a house its kit drew', () => {
  it('has its loft over the room with rafters, and takes no second', () => {
    expect(Finnans.drawn.hosts).toEqual({ loft: 'hall' });
    expect(() => HouseKit.draw('house', { made: 'hall', room: 'hearth_room' }, [{ made: 'loft', room: 'loft_room' },
      { made: 'other', room: 'loft_room' }])).toThrow(/house takes no loft_room: .*every candidate fails a requirement/);
  });
  it('gains a room in play where the same kit would put it, and what is built decides what may be next', async () => {
    const t = await Finnans.start(), s = t.session;
    const agrees = () => {
      const kit = Finnans.planned(s);
      expect(Finnans.offered(s)).toEqual(kit.may);
      return kit.first;
    };
    expect(agrees()).toEqual(['t__hall', 't__hall']);
    await t.play('^Talk to Finnan', '^Have a still-room built on to Finnan\'s house, 40 coin');
    const { introduced } = EventDelta.of(s.campaign.history.at(-1)!);
    expect(introduced?.map(e => [e.type, e.name])).toEqual([['place', 'the {still_room}'], ['passage', 'the door to the {still_room}']]);
    // The cellar may go under the new room as well as the old.
    expect(Finnans.offered(s)).toHaveLength(2);
    expect(agrees()).toEqual(['t__hall']);
    await t.play('^Have a cellar dug under the still-room, 25 coin');
    expect([agrees(), t.world.number(ModuleWriter.call('quantity', 'party', 'gold'))]).toEqual([[], 35]);
  });
  it('is gone into, with what each room has ready that week, and no more until the next', async () => {
    const t = await Finnans.start(), told = () => t.journey.taken.at(-1)?.told ?? '';
    await t.play('^Talk to Finnan', '^Have a still-room', '^Have a cellar dug under Finnan\'s house', '?^Take your leave');
    await t.play('^To the still-room');
    expect(told()).toMatch(/There is a Minor Potion of Healing ready for you on the shelf/);
    const before = t.world.number(ModuleWriter.call('quantity', 'party', 'rations'));
    await t.play('^To Finnan\'s house', '^To the cellar');
    expect(told()).toMatch(/food put by for you, enough for six days/);
    expect(t.world.number(ModuleWriter.call('quantity', 'party', 'rations'))).toBe(before + 6);
    await t.play('^To Finnan\'s house', '^To the still-room');
    expect(told()).not.toMatch(/ready for you/);
  });
  it('is kept in a save, gone when it is undone, and the same when it is replayed', async () => {
    const s = (await Finnans.start()).session, before = s.canonical(), mark = s.mark();
    const act = s.campaign.offered().find(a => a.schema === 'raise_room' && a.bindings!.newroom === 'still_room')!;
    await s.command({ key: act.id, quiet: true, unsealed: true });
    const after = s.canonical(), { steps } = s.transcript;
    const again = PlaySession.resume(JSON.parse(JSON.stringify(s.checkpoint())));
    expect([again.canonical() === after, Finnans.has(again, 'the {still_room}')]).toEqual([true, true]);
    s.retract(mark, act.id);
    expect([s.canonical() === before, Finnans.has(s, 'the {still_room}')]).toEqual([true, false]);
    const other = (await Finnans.start()).session;
    await other.replay(steps);
    expect(other.canonical()).toBe(after);
    expect(EntityIndex.of(other.campaign.module.entities).typed('homestead')).toHaveLength(1);
  });
});
