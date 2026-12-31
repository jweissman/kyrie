import { describe, expect, it } from 'bun:test';
import { BuildingRecords, DeclaredLines, ModuleParser } from 'kyr-lang';

// A building's record read as the places and ways it says (DR-665): the module's Kyr, and nothing of the drawing's.
describe('a building\'s record', () => {
  const room = (id: string, more = {}) => ({ id, name: `the ${id}`, was: 'plain', outline: [], ...more });
  const kyr = (record: object) => DeclaredLines.text(BuildingRecords.kyr(JSON.stringify(
    { id: 'lodge', kind: 'lodge', land: 'forest', ...record })));
  it('has its rooms as places in the house, and a way with one room as a way out', () => {
    const said = kyr({ rooms: [room('hall'), room('court', { was: 'garden' })], ways: [
      { id: 'gate', name: 'the gate', a: 'court', kind: 'gate' }, { id: 'arch', name: 'the arch', a: 'hall', b: 'court', kind: 'arch' }] });
    expect(said).toContain('Place hall "the hall" is room within house indoors.');
    expect(said).toContain('Place court "the court" is room within house outdoors.');
    expect(said).toContain('Passage gate "the gate" is gate between court and outside.');
    expect(said).toContain('Passage arch "the arch" is arch between hall and court.');
    expect(said).not.toContain('is level');
  });
  it('has the floors of it as levels where it has more than one, those under the ground underground', () => {
    const said = kyr({ rooms: [room('hall'), room('attic', { floor: 1 }), room('vault', { floor: -1 })], ways: [] });
    expect(said.match(/Place \w+ ".*?" is level/g)).toEqual(['Place floor_1 "the first floor" is level',
      'Place floor_0 "the ground floor" is level', 'Place under_1 "the cellars" is level']);
    expect(said).toContain('Place vault "the vault" is room within under_1 underground.');
  });
  it('is handed on as the values its lines are parsed to', () => {
    const text = BuildingRecords.kyr(JSON.stringify({ id: 'lodge', kind: 'lodge', land: 'forest',
      rooms: [room('hall'), room('yard', { was: 'garden' }), room('vault', { floor: -1 })], ways: ['locked', 'fallen', 'hidden', undefined]
        .map((state, i) => ({ id: `way${i}`, name: `the way {${i}}`, a: 'hall', ...i ? { b: 'yard' } : {}, kind: 'door', state })) }));
    const plain = (kyr: string) => {
      const { entities, relations, initial, actions, observations, rules } = ModuleParser.parse(kyr);
      return { entities, relations, initial, actions, observations, rules };
    };
    expect(DeclaredLines.holds(text)).toBe(true);
    expect(plain(text)).toEqual(plain(DeclaredLines.text(text)));
  });
  it('has a shut way\'s state on the way, a lock picked or forced, and a hidden one found by searching', () => {
    const way = (id: string, state: string) => ({ id, name: `the ${id}`, a: 'hall', b: 'yard', kind: 'door', state });
    const said = kyr({ rooms: [room('hall'), room('yard')], ways: [way('strong', 'locked'), way('bridge', 'fallen'), way('panel', 'hidden')] });
    expect(said).toContain('State locked blocking "The strong is locked.".');
    expect(said).toMatch(/Change strong_pick .* from locked to open needing lockwork\./);
    expect(said).toContain('State fallen blocking "The bridge has fallen in.".');
    expect(said).not.toContain('bridge_pick');
    expect(said).toContain('Passage panel "the panel" is door between hall and yard hidden until panel_found.');
    expect(said).toContain('Discovery panel_found "A hidden way goes between the hall and the yard." {\n    Found by searching hall');
  });
});
