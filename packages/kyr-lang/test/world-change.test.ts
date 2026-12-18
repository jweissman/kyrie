import { describe, expect, it } from 'bun:test';
import { WorldChange } from '../src/world-change';
import { Delta, ModuleParser, ModuleWriter, World } from 'kyr-lang';

// A world's change lines read as what they are (OR-5201): the sign, the relation, its arguments, a measure's value;
// no reader parses them with a pattern of its own.
describe('a world change read', () => {
  it('reads a fact and a measure come or gone', () => {
    expect(WorldChange.read('+ knows(party, adit__seam__wonder)'))
      .toEqual({ sign: '+', name: 'knows', args: ['party', 'adit__seam__wonder'] });
    expect(WorldChange.read('- carried(region__member_party_1) = 12'))
      .toEqual({ sign: '-', name: 'carried', args: ['region__member_party_1'], value: '12' });
    expect(WorldChange.read('+ adit__said_dai_help()')).toEqual({ sign: '+', name: 'adit__said_dai_help', args: [] });
    expect(WorldChange.read('the brother kneels')).toBeUndefined();
  });
  it('gives one relation\'s facts come or gone, by their arguments, and not another\'s that begins with its name', () => {
    const lines = ['+ at(party, yard)', '- at(dai, yard)', '+ atlas(party)', '+ knows(party, f)', '+ at(dai, gate)'];
    expect(WorldChange.of(lines, 'at')).toEqual([['party', 'yard'], ['dai', 'gate']]);
    expect(WorldChange.of(lines, 'at', '-')).toEqual([['dai', 'yard']]);
    expect(WorldChange.of(lines, 'knows')).toEqual([['party', 'f']]);
  });
});

// A world's change made as values (OR-9505): its words are its lines, and read back where a history is restored they
// are the same values; of worlds of one line (written since) and of two (compared whole).
describe('a world delta', () => {
  const m = ModuleParser.parse(`Module w "W" { Kind thing. Kind place. Relation at(thing, place) exclusive.
    Relation lit(thing). Measure count(thing). Entity a: thing "a". Entity b: thing "b". Entity yard: place "yard".
    Entity gate: place "gate". }`);
  const call = ModuleWriter.call.bind(ModuleWriter);
  const before = new World(m).apply([{ kind: 'assert', call: call('at', 'a', 'yard') },
    { kind: 'set', call: call('count', 'a'), value: ModuleWriter.number(12) }]);
  const after = before.apply([{ kind: 'assert', call: call('at', 'a', 'gate') },
    { kind: 'assert', call: call('lit', 'b') }, { kind: 'set', call: call('count', 'a'), value: ModuleWriter.number(13) }]);
  it('is the change as values, its lines its words', () => {
    const delta = after.delta(before);
    expect(delta.changes).toEqual([{ sign: '-', name: 'at', args: ['a', 'yard'] },
      { sign: '-', name: 'count', args: ['a'], value: 12 }, { sign: '+', name: 'at', args: ['a', 'gate'] },
      { sign: '+', name: 'count', args: ['a'], value: 13 }, { sign: '+', name: 'lit', args: ['b'] }]);
    expect(Delta.lines(delta)).toEqual(after.changes(before));
    expect([...delta.relations].sort()).toEqual(['at', 'lit']);
    expect([...delta.measures]).toEqual(['count']);
    expect([...delta.entities].sort()).toEqual(['a', 'b', 'gate', 'yard']);
    expect(Delta.facts(delta, 'at', '-')).toEqual([['a', 'yard']]);
    expect(Delta.has(delta, '+', 'lit', ['b'])).toBe(true);
    expect(Delta.has(delta, '+', 'lit', ['a'])).toBe(false);
  });
  it('reads back from its lines as the same values, of one line or of two', () => {
    const apart = new World(m).apply([{ kind: 'assert', call: call('lit', 'a') }]);
    for (const [to, from] of [[after, before], [before, after], [apart, after], [after, apart]] as const) {
      const delta = to.delta(from);
      expect(WorldChange.delta(Delta.lines(delta))).toEqual(delta);
      expect(Delta.lines(delta)).toEqual(to.changes(from));
    }
  });
});

// A measure gone to nothing is a change too (OR-10067): the last coin spent had gone untold, the purse's count missing
// from what an act did, as the measures set were read only of the world after.
describe('the changes since an earlier world', () => {
  it('set a measure gone to nothing to nothing', () => {
    const m = ModuleParser.parse(`Module w "W" { Kind thing. Measure count(thing). Entity a: thing "a". }`);
    const count = ModuleWriter.call('count', 'a');
    const before = new World(m).apply([{ kind: 'set', call: count, value: ModuleWriter.number(1) }]);
    const after = before.apply([{ kind: 'set', call: count, value: ModuleWriter.number(0) }]);
    expect(after.number(count)).toBe(0);
    expect(after.changesSince(before)).toEqual([{ kind: 'set', call: count, value: { kind: 'number', value: 0 } }]);
  });
});
