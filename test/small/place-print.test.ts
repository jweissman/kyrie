import { describe, expect, it } from 'bun:test';
import shapes from '../../data/generation/deep/shapes.json';
import { PlacePrint } from '../../src/cli/place-print';
import { PlaceTool } from '../../src/cli/place-tool';
import type { Tables, Templates } from '../../src/topology/place-inheriting';
import { PlaceTemplates } from '../../src/topology/place-templates';
import { DeepShapes } from '../../src/world/deep/deep-shapes';

// A drawn place printed for its author (OR-13782; bin/kyrie deem place): its rooms in their cells, its ways by how they
// go, what no line is drawn for written under it, and what 200 keys come to.
const T = { __no_id: true };
describe('a place printed', () => {
  it('has its rooms by role where they stand, and each way as it goes', () => {
    const { tables, templates } = shapes as unknown as { tables: Tables; templates: Templates };
    expect(PlacePrint.drawn('a', new PlaceTemplates(tables, templates).strict('a', 'gauntlet'))).toEqual(['a: rooms 6, ways round 2, dead ends 0', '',
      '               [ aside  ]~~~~~[  side  ]', '                   |              ~',
      '[*arrival]-----[ first  ]-----[ second ]-----[ worst  ]', 'worst to arrival: crawl, 1 min, one way']);
  });
  it('has a floor under a floor, its doors by their kinds, and its keys where they are had', () => {
    const shape = '=down(\'stairs\', gate(\'stairs\', behind(\'locked\', path(place(\'stair\'), place(\'hall\')), '
      + 'place(\'vault\'), \'stair\'), \'barred\'), behind(\'hidden\', place(\'foot\'), place(\'cell\')))';
    const places = new PlaceTemplates({}, { deep: { ...T, shape, plain: '=place(\'stair\')' } });
    expect(PlacePrint.drawn('k', places.draw('k', 'deep'))).toEqual(['k: rooms 5, ways round 0, dead ends 2', '',
      'Floor 1', '[*stair]-----[ hall ]--%--[vault ]', 'hall to foot: stair, 5 min, barred',
      'hall to vault: its key at stair', '', 'Floor 2', '[foot]--?--[cell]']);
  });
  it('stands beside others as far as there is room, and says where a life has the plain one', () => {
    expect(PlacePrint.beside([['a: one', 'x'], ['b: two', 'yy']], 30)).toEqual(['a: one    b: two', 'x         yy']);
    expect(PlacePrint.beside([['a: one', 'x'], ['b: two', 'yy']], 15)).toEqual(['a: one', 'x', '', 'b: two', 'yy']);
    const never = new PlaceTemplates({}, { hall: { ...T,
      shape: '=rooms(2, 3, place(\'hall\'))', plain: '=place(\'hall\')' } });
    expect(PlacePrint.drawn('k', never.draw('k', 'hall'))[1]).toBe(
      'every draw refused: its plain shape (hall has 1 places, and wants 2 to 3)');
    expect(PlacePrint.counted(never, 'hall')[0]).toContain('6 never');
  });
});
describe('the king\'s grave, an example of a floor', () => {
  it('is drawn by every key at the first asking, of 6 to 9 rooms beside its cache', () => {
    const said = PlaceTool.lines(['doc/authoring/examples/kings-grave.json', '--keys', 'a,b'], 120);
    expect(said[2]).toMatch(/^a: rooms 9, ways round 1, dead ends 2 +b: rooms 7, ways round 0, dead ends 3$/);
    expect(said.slice(-4, -2)).toEqual(['200 keys: 200 drawn at the first asking, 0 after more, 0 never',
      '  rooms: 7 in 70, 9 in 130']);
  });
});
describe('the shapes of a floor below the makers\' works', () => {
  it('have the ways they had before they were said in words, in their order', () => {
    const by = new Map(Array.from({ length: 12 }, (_, n) => DeepShapes.drawn(`k${n}`)).map(s => [s.name, s]));
    const said = (name: string) => by.get(name)!.ways.map(w => `${w.a} ${w.b} ${w.minutes}${w.oneWay ? ' down' : ''}`);
    expect(said('ring')).toEqual(['arrival first 2', 'first second 2', 'second worst 2', 'arrival aside 6',
      'aside side 6', 'side worst 6']);
    expect(said('gauntlet')).toEqual(['arrival first 2', 'first second 2', 'second worst 2', 'first aside 2',
      'aside side 6', 'side second 6', 'worst arrival 1 down']);
    expect(DeepShapes.drawn('k', 'ring').name).toBe('gauntlet');
  });
});
