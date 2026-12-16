import { describe, expect, it } from 'bun:test';
import { WorldChange } from '../src/world-change';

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
