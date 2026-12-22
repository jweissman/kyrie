import { describe, expect, it } from 'bun:test';
import { World } from '../src/world';
import { Delta, type Changed } from '../src/world-delta';
import type { Call, Change, Entity, Predicate, Signature, WorldDefinition } from '../src/world-definition';

// A world built, asked and changed with no source in the language (OR-10482): a small keep of three storeys made as
// plain values, its rooms joined by openings and stairs, and a vault walled up under it. World is imported by its own
// file, not by the package's entry, so that no parser is loaded here at all (what World's files import is held by
// test/language-alone).
type Built = World<WorldDefinition>;
class Keep {
  static call(name: string, ...args: string[]): Call { return { kind: 'call', name, args }; }
  static place(id: string, kind: 'building' | 'level' | 'room', parent?: string): Entity {
    return { id, type: 'place', name: `the ${id}`, space: { kind, ...parent ? { parent } : {} } };
  }
  private static relation(name: string, ...types: string[]): Signature { return { name, types, exclusive: false }; }
  // Each way in the building, by the two rooms it joins.
  static readonly ways: Record<string, [string, string]> = { arch: ['hall', 'kitchen'], hatch: ['kitchen', 'larder'],
    stair: ['hall', 'gallery'], jib: ['gallery', 'closet'], steps: ['kitchen', 'cellar'] };
  static readonly storeys = { ground: 0, upper: 1, under: -1 };
  static readonly rooms = { ground: ['hall', 'kitchen', 'larder'], upper: ['gallery', 'closet'],
    under: ['cellar', 'vault'] };
  static definition(): WorldDefinition {
    const levels = Object.entries(this.rooms), open: Predicate = { kind: 'and', left: this.call('joins', '?way', 'a', 'b'),
      right: { kind: 'not', value: this.call('barred', '?way') } };
    return {
      entities: [this.place('keep', 'building'), ...levels.flatMap(([level, rooms]) => [this.place(level, 'level', 'keep'),
        ...rooms.map(r => this.place(r, 'room', level))]),
      ...[...Object.keys(this.ways), 'breach'].map(id => ({ id, type: 'passage', name: `the ${id}` })),
      ...['cook', 'heir'].map(id => ({ id, type: 'person', name: `the ${id}` }))],
      relations: [this.relation('joins', 'passage', 'place', 'place'), this.relation('barred', 'passage'),
        this.relation('knows', 'person', 'passage'), this.relation('within', 'entity', 'place'),
        this.relation('sees', 'person', 'entity'), { ...this.relation('at', 'person', 'place'), exclusive: true }],
      measures: [this.relation('storey', 'place')],
      queries: [
        { name: 'open', parameters: [{ name: 'a', type: 'place' }, { name: 'b', type: 'place' }], body: open },
        { name: 'unbarred', parameters: [{ name: 'w', type: 'passage' }],
          body: { kind: 'not', value: this.call('barred', 'w') } }],
      // The jib door is seen by whoever knows of it.
      seen: { jib: this.call('knows', '?viewer', 'jib') } };
  }
  static joined(way: string, a: string, b: string): Change[] {
    return [[a, b], [b, a]].map(([x, y]) => ({ kind: 'assert', call: this.call('joins', way, x!, y!) }));
  }
  static built(): Built {
    const joined = Object.entries(this.ways).flatMap(([way, [a, b]]) => this.joined(way, a, b));
    return new World(this.definition()).apply([...joined,
      ...Object.entries(this.storeys).map(([level, value]): Change =>
        ({ kind: 'set', call: this.call('storey', level), value: { kind: 'number', value } })),
      { kind: 'assert', call: this.call('at', 'cook', 'kitchen') },
      { kind: 'assert', call: this.call('knows', 'heir', 'jib') }]);
  }
  // A delta's changes, to be made again (of a measure, its value come, or nothing).
  static made(changes: readonly Changed[]): Change[] {
    return changes.map(({ sign, name, args, value }): Change => {
      const call = this.call(name, ...args);
      if (value === undefined) { return { kind: sign === '+' ? 'assert' : 'retract', call }; }
      return { kind: 'set', call, value: { kind: 'number', value: sign === '+' ? value : 0 } };
    });
  }
  // Why a world will not take these in, or nothing.
  static refused(world: Built, entities: Entity[], changes: Change[] = []): string | undefined {
    try { world.introduce(entities, changes); return undefined; } catch (error) { return (error as Error).message; }
  }
  static answers(world: Built, p: Predicate, v: string): string[] {
    return [...new Set([...world.solve(p, {})].map(b => b[v]!))].sort();
  }
  // Every room come to from one, by the ways that are open.
  static reached(world: Built, from: string): string[] {
    const come = new Set([from]);
    for (const at of come) { for (const to of this.answers(world, this.call('open', at, '?to'), '?to')) { come.add(to); } }
    return [...come].sort();
  }
}
describe('a world of plain values', () => {
  const keep = Keep.built(), all = Object.values(Keep.rooms).flat().sort();
  it('is asked what can be come to through its openings, and what a barred one shuts off', () => {
    expect(Keep.reached(keep, 'hall')).toEqual(all.filter(r => r !== 'vault'));
    const barred = keep.apply([{ kind: 'assert', call: Keep.call('barred', 'stair') }]);
    expect(Keep.reached(barred, 'hall')).toEqual(['cellar', 'hall', 'kitchen', 'larder']);
    expect(Keep.reached(keep, 'hall')).toContain('gallery');
  });
  it('answers by who and what is declared: what lies within what, each of a kind, and who sees what', () => {
    expect([['cook', 'ground'], ['cook', 'keep'], ['cook', 'upper'], ['closet', 'upper']].map(([a, b]) =>
      keep.test(Keep.call('within', a!, b!)))).toEqual([true, true, false, true]);
    const barred = keep.apply([{ kind: 'assert', call: Keep.call('barred', 'stair') }]);
    expect(Keep.answers(barred, Keep.call('unbarred', '?w'), '?w')).toEqual(['arch', 'breach', 'hatch', 'jib', 'steps']);
    expect(['cook', 'heir'].map(who => keep.test(Keep.call('sees', who, 'jib')))).toEqual([false, true]);
    expect(keep.number(Keep.call('storey', 'upper')) - keep.number(Keep.call('storey', 'under'))).toBe(2);
  });
  it('is changed by an ordinary change, which its delta says, the world before it as it was', () => {
    const broken = keep.apply(Keep.joined('breach', 'cellar', 'vault')), delta = broken.delta(keep);
    expect(Keep.reached(broken, 'hall')).toEqual(all);
    expect(delta.changes).toEqual([['breach', 'cellar', 'vault'], ['breach', 'vault', 'cellar']].map(args =>
      ({ sign: '+', name: 'joins', args })));
    expect([[...delta.relations], [...delta.entities].sort(), [...delta.measures]]).toEqual([['joins'],
      ['breach', 'cellar', 'vault'], []]);
    expect(Keep.reached(keep, 'hall')).not.toContain('vault');
    // What it did not write, it shares with the one before.
    expect(broken.held('at')[0]).toBe(keep.held('at')[0]!);
    expect(broken.module).toBe(keep.module);
  });
  it('is no campaign\'s, nor any Kyr module\'s: whoever needs the rest of a module cannot be given it', () => {
    // @ts-expect-error A world of plain values has no acts.
    expect(keep.module.actions).toBeUndefined();
    // @ts-expect-error A World unsaid is of a Kyr module.
    const kyr: World = keep;
    expect(kyr).toBe(keep as unknown as World);
  });
});
describe('who and what comes into a world of plain values', () => {
  const keep = Keep.built(), all = Object.values(Keep.rooms).flat();
  // A cistern under the cellar, and a trap down to it: a room and a passage, by one delta (OR-10482, its fourth step).
  const cistern = Keep.place('cistern', 'room', 'under'), trap: Entity = { id: 'trap', type: 'passage', name: 'the trap' };
  const down = [...Keep.joined('trap', 'cellar', 'cistern'), ...Keep.joined('breach', 'cistern', 'vault')];
  it('takes in a room and a passage by one delta, which made again of the world before gives the world after', () => {
    const dug = keep.introduce([cistern, trap], down), delta = dug.delta(keep);
    expect(Keep.reached(dug, 'hall')).toEqual([...all, 'cistern'].sort());
    expect([dug.test(Keep.call('within', 'cistern', 'keep')), dug.test(Keep.call('open', 'cellar', 'cistern'))])
      .toEqual([true, true]);
    expect([delta.introduced, delta.changes.length]).toEqual([[cistern, trap], 4]);
    expect(['cistern', 'trap', 'cellar'].every(id => delta.entities.has(id))).toBe(true);
    // The world before, and what it is of, as they were.
    expect([Keep.reached(keep, 'hall').includes('vault'), keep.module.entities.some(e => e.id === 'cistern')])
      .toEqual([false, false]);
    expect(keep.delta(dug).introduced).toBeUndefined();
    // Given as text and read back, the delta alone makes the one of the other.
    const kept = JSON.parse(JSON.stringify([delta.introduced, delta.changes])) as [Entity[], Changed[]];
    const again = keep.introduce(kept[0], Keep.made(kept[1]));
    expect([again.sameAs(dug), again.module.entities]).toEqual([true, dug.module.entities]);
    expect(Keep.reached(again, 'hall')).toEqual(Keep.reached(dug, 'hall'));
    // And of a world of another line, whatever it does not declare.
    expect(dug.delta(Keep.built()).introduced).toEqual([cistern, trap]);
  });
  it('says each time only who and what came since, and joins two deltas as one', () => {
    const dug = keep.introduce([cistern], []), hung = dug.introduce([trap], down);
    const [first, second] = [dug.delta(keep), hung.delta(dug)];
    expect([first.introduced, first.changes, second.introduced]).toEqual([[cistern], [], [trap]]);
    expect(Delta.joined(first, second).introduced).toEqual([cistern, trap]);
    // What another definition brings (an installation) is its own to say, not each entity.
    const whole = keep.module, wider = keep.withModule({ ...whole, entities: [...whole.entities, trap] });
    expect(wider.delta(keep).introduced).toBeUndefined();
  });
  it('refuses, with nothing of it made, what could not be asked after', () => {
    expect(Keep.refused(keep, [Keep.place('cellar', 'room', 'under')])).toBe('cellar is already in the world');
    expect(Keep.refused(keep, [cistern, cistern])).toBe('Introduced twice: cistern, cistern');
    expect(Keep.refused(keep, [{ ...trap, type: 'dragon' }])).toBe('trap is a dragon, and there is no such kind');
    expect(Keep.refused(keep, [Keep.place('cistern', 'room', 'moat')])).toBe('cistern is of moat, which is no place');
    expect(Keep.refused(keep, [Keep.place('a', 'room', 'b'), Keep.place('b', 'room', 'a')])).toBe('a is within itself');
    expect(Keep.refused(keep, [cistern], Keep.joined('trap', 'cellar', 'cistern')))
      .toBe('joins(trap, cellar, cistern) names trap, which is not in the world');
    expect(Keep.refused(keep, [cistern, trap], down)).toBeUndefined();
    // A definition that lists its kinds has those and no others.
    const listed = new World<WorldDefinition>({ ...keep.module, kinds: ['place'] });
    expect(() => listed.introduce([trap])).toThrow('there is no such kind');
  });
});
