import { afterEach, beforeAll, describe, expect, it, mock, spyOn } from 'bun:test';
import { World, type Change, type Operator } from 'kyr-lang';
import { SchemaFamilies } from '../../src/campaign/schema-families';
import { Owed } from '../../src/narrative/owed';
import { TalkWeight } from '../../src/presentation/talk-weight';
import { Processes } from '../../src/process';
import { Tiny } from '../support/tiny';

// What an act and its page ask is read of what the act touched, never of everything there is (OR-13572 to OR-13575):
// counted here by what is gone through, never by the milliseconds. A boy waits for word of his dog, and there are
// a dozen aims that the company does not hold.
type Rows = Parameters<(typeof TalkWeight)['aiming']>[1];
const world = `Place yard "the yard" is room outdoors. Place barn "the barn" is room.
  Passage gate "the gate" is path between yard and barn.
  Relation found(group). Relation told(group). ${Array.from({ length: 12 }, (_, i) =>
    `Relation lost${i}(group). Objective o${i} when lost${i}(party) "Look for it.".`).join('\n')}
  Person boy "the boy" at yard { Role "a boy". Ancestry human. Peaceable. }
  Topic word with boy "Tell him of his dog" when found(party) once {
    Says "He runs home.". On discuss { Assert told(boy). Increase quantity(actor, gold) by 5. } }
  Objective dog when not told(boy) "Find the dog.".
  Company party "You" of 1 at yard. Goal false.`;
// A list, and how many of its lines have been read since it was counted from nothing.
const counted = <T extends object>(list: readonly T[]) => {
  const at = { reads: 0 };
  return { at, list: new Proxy(list as T[], { get(of, key, on): unknown {
    if (typeof key === 'string' && /^\d+$/.test(key)) { at.reads++; }
    return Reflect.get(of, key, on);
  } }) };
};

describe('what an act and its page ask', () => {
  let t: Tiny;
  beforeAll(async () => { t = await Tiny.start(world, { horizon: [] }); });
  afterEach(() => { mock.restore(); });
  it('reads what an aim promises, and who names a thing, once of all the acts there are', () => {
    const { module } = t.campaign, acts = counted<Operator>(module.actions);
    const held = Processes.aims(t.campaign), counting = Object.assign(Object.create(module) as typeof module,
      { actions: acts.list });
    const promised = Owed.debts(counting, held), once = acts.at.reads;
    expect(promised).toEqual([{ who: 't__boy', coin: 5 }]);
    expect([Owed.debts(counting, held), acts.at.reads]).toEqual([promised, once]);
    const families = new SchemaFamilies(counting), from = acts.at.reads;
    families.ready();
    const typed = acts.at.reads - from, ids = ['t__boy', 't__yard', 't__barn', 't__gate'];
    families.ready(ids);
    expect(acts.at.reads - from - typed).toBe(module.actions.length);
    for (const id of ids) {
      const naming = module.actions.filter(a => a.speaker === id || a.success.some(c => c.call?.args.includes(id)));
      expect(naming.map(a => a.id).filter(a => !families.on(t.campaign, [id]).has(a))).toEqual([]);
    }
  });
  it('tries no aim for a question that changes nothing, and for another only as far as the aim it gives', () => {
    const when = new Set((t.campaign.module.objectives ?? []).map(o => o.when)), tried = spyOn(World.prototype, 'test');
    const row = (success: Change[]) => [{ choice: { id: 'asked' }, action: { success } }] as unknown as Rows;
    const given = (rows: Rows) => TalkWeight['aiming'](t.campaign, rows).length;
    const tries = () => tried.mock.calls.filter(([p]) => when.has(p)).length;
    expect([given(row([])), tries()]).toEqual([0, 0]);
    const lost = (t.campaign.module.objectives ?? []).find(o => o.id.endsWith('o3'))!.when as Change['call'];
    expect(given(row([{ kind: 'assert', call: lost } as Change]))).toBe(1);
    expect(tries()).toBeLessThan(6);
  });
  it('goes through no creature written to when none was since the copy was taken', () => {
    const creatures = t.campaign['creatures'], copy = creatures.held(), asked = spyOn(Map.prototype, 'get');
    const moved = creatures.moved(copy), gone = asked.mock.calls.length;
    asked.mockRestore();
    expect([moved, gone]).toEqual([[], 0]);
    const [hurt] = copy.snapshot, lease = copy.acquire([hurt!.id]);
    copy.commit(lease, [{ ...hurt!, state: { ...hurt!.state, hp: hurt!.state.hp - 1 } }]);
    expect(copy.moved(creatures)).toEqual([hurt!.id]);
  });
});
