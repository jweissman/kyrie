import { describe, expect, it } from 'bun:test';
import { HarmProbe } from '../support/harm-probe';

// What a thing is made of says what breaks it (the owner, 25 December: every kind of harm a critical use, by what a
// creature is). Three traits of Kyr's own, each one line for a family a player could guess: metal all through and
// lightning runs it (the automaton, the clockwork soldier, a golem of iron, bronze, silver, gold or platinum); glass or
// crystal and a loud sound cracks it (a golem of either, an elemental of crystal or jewel); wood and it burns (a golem
// of it, an elemental of it, the dryad). Beside each stands a like body of another stuff, which takes the same harm
// as it comes.
describe('what a thing is made of, and the harm that breaks it', () => {
  const each = (kinds: string[], type: string) => kinds.map(kind => [kind, HarmProbe.struck(kind, type)]);
  it('metal takes half again of lightning; clay and stone take it as it comes', () => {
    const metal = ['automaton', 'clockwork_soldier', 'golem/iron', 'golem/bronze', 'golem/silver', 'golem/gold'];
    expect(each(metal, 'lightning')).toEqual(metal.map(kind => [kind, 15]));
    expect(each(metal, 'electric')).toEqual(metal.map(kind => [kind, 15]));
    expect(each(['golem/clay', 'golem/stone', 'golem/glass'], 'lightning'))
      .toEqual([['golem/clay', 10], ['golem/stone', 10], ['golem/glass', 10]]);
  });
  it('glass and crystal take twice of a sound; iron and earth do not', () => {
    expect(each(['golem/glass', 'golem/crystal', 'golem/iron'], 'sonic'))
      .toEqual([['golem/glass', 20], ['golem/crystal', 20], ['golem/iron', 10]]);
    // An elemental sheds a tenth of any sound; one of crystal or jewel is still twice the worse for it.
    expect(each(['elemental/crystal_element', 'elemental/jewel_element', 'elemental/earth_element'], 'thunder'))
      .toEqual([['elemental/crystal_element', 19], ['elemental/jewel_element', 19], ['elemental/earth_element', 9]]);
  });
  it('wood takes half again of fire; clay and a nymph take it as it comes', () => {
    expect(each(['golem/wood', 'elemental/wood_element', 'dryad', 'golem/clay', 'nymph'], 'fire')).toEqual([
      ['golem/wood', 15], ['elemental/wood_element', 15], ['dryad', 15], ['golem/clay', 10], ['nymph', 10]]);
  });
  it('the dryad is living wood, and blight withers her; dead wood and a nymph take it as it comes', () => {
    expect(each(['dryad', 'golem/wood', 'nymph'], 'necrotic')).toEqual([['dryad', 15], ['golem/wood', 10], ['nymph', 10]]);
  });
  it('a first-level mage\'s Shocking Grasp does more to an automaton than their staff or fist, and than to clay', () => {
    const metal = HarmProbe.compared('shocking_grasp', 'automaton'), clay = HarmProbe.compared('shocking_grasp', 'golem/clay');
    expect(metal.spell).toBeGreaterThan(metal.weapon * 3);
    expect(metal.spell).toBeGreaterThan(metal.fist * 3);
    expect(metal.spell).toBeGreaterThan(clay.spell * 1.25);
  });
  it('and their Thunderclap does more to a crystal elemental than to one of earth, where the staff does little', () => {
    const crystal = HarmProbe.compared('thunderclap', 'elemental/crystal_element');
    expect(crystal.spell).toBeGreaterThan(HarmProbe.compared('thunderclap', 'elemental/earth_element').spell * 1.75);
    expect(crystal.spell).toBeGreaterThan(Math.max(crystal.weapon, crystal.fist) * 3);
  });
});
