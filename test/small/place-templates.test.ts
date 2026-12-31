import { describe, expect, it } from 'bun:test';
import { PlaceInheriting } from '../../src/topology/place-inheriting';
import { PlaceTemplates } from '../../src/topology/place-templates';
import { ShapeReading } from '../../src/topology/shape-reading';

// Places drawn by Deem's templates (OR-13782), a wing within a wing: the same for the same key; each floor as large as
// it is asked to be; what is a template's own mistake refused in words, by its name, before anything is drawn or as
// soon as it is met.
const T = { __no_id: true };
const tables = { wings: { groups: { deep: ['cell', 'chapel', 'court', 'cloister'], last: ['cell', 'chapel'] } } };
const templates = {
  cell: { ...T, shape: '=place(\'recess\')' },
  chapel: { ...T, shape: '=behind(\'hidden\', place(\'recess\'), place(\'chapel\'))' },
  wing: { ...T, '>_kind': '=lookup(wings, #left > 0 ? \'deep\' : \'last\')', '>_one': '=gen(#_kind, {left: #left - 1})',
    '>shape': '=#_one.shape' },
  court: { ...T, '>_sides': '=mapGenList(wing, [#left, #left], \'left\')',
    '>shape': '=split(place(\'court\'), [#_sides[0].shape, #_sides[1].shape], place(\'hall\'))' },
  cloister: { ...T, '>_sides': '=mapGenList(wing, [#left, #left], \'left\')',
    '>shape': '=hub(place(\'cloister\'), #_sides[0].shape, #_sides[1].shape)' },
  floor: { ...T, met: '=oneOf(\'heard\', \'seen\')', _wing: '=gen(wing, {left: 2})',
    shape: '=rooms(4, 9, kept(\'cache\', past(\'leader\', path(place(\'stair\'), at(\'wing\', #_wing.shape),'
      + ' behind(\'hidden\', place(\'leader\'), place(\'cache\'))))))' },
  deep: { ...T, _floors: '=genList(floor, 5)', shape: '=down(\'stairs\', #_floors[0].shape, #_floors[1].shape)' },
};
const drawn = new PlaceTemplates(tables, templates);

describe('a place drawn by templates', () => {
  it('is a wing within a wing, the same for one key, and as large as it is asked to be', () => {
    const floors = Array.from({ length: 12 }, (_, n) => drawn.strict(`floor:${n}`, 'floor', { depth: 1 }));
    expect(drawn.strict('floor:7', 'floor', { depth: 1 })).toEqual(floors[7]!);
    expect(floors.every(({ graph }) => graph.places.length >= 4 && graph.places.length <= 9)).toBeTrue();
    expect(floors.some(({ graph }) => graph.places.some(p => p.id.startsWith('wing_left_')))).toBeTrue();
    expect(floors.some(({ graph }) => ShapeReading.of(graph).loops > 0)).toBeTrue();
    expect(['heard', 'seen']).toContain(String(floors[0]!.told.met));
  });
  it('is refused where no draw of it will do, and drawn again where one will not', () => {
    const odd = (shape: string) => new PlaceTemplates({}, { hall: { ...T, shape } });
    expect(() => odd('=rooms(4, 5, place(\'hall\'))').strict('k', 'hall'))
      .toThrow('hall, drawn by k 24 times over: hall has 1 places, and wants 4 to 5');
    const some = odd('=kept(\'cache\', path(place(\'hall\'), place(oneOf(\'cache\', \'cell\'))))');
    const draws = Array.from({ length: 12 }, (_, n) => some.strict(`k:${n}`, 'hall'));
    expect(draws.every(d => d.graph.places.some(p => p.role === 'cache'))).toBeTrue();
    expect(new Set(draws.flatMap(d => d.refused))).toEqual(new Set(['There is no cache in hall']));
    expect(() => odd('=path(place(\'hall\'), by(\'barge\', place(\'isle\')))').strict('k', 'hall'))
      .toThrow('No way goes "barge"');
    expect(() => new PlaceTemplates({}, { cell: templates.cell, hall: { ...T, _c: '=gen(cell)',
      shape: '=path(place(\'hall\'), #_c.shape)' } }).strict('k', 'hall'))
      .toThrow('path() has a part another template drew (recess, this time)');
  });
  it('gives a life its plain shape where every draw is refused, and says so', () => {
    const T_ = { ...T, met: '=oneOf(\'heard\', \'seen\')', plain: '=path(place(\'stair\'), place(\'leader\'))' };
    const never = new PlaceTemplates({}, { hall: { ...T_, shape: '=rooms(4, 5, place(\'hall\'))' } });
    const { graph, cells, told, refused, plain } = never.draw('k', 'hall', { depth: 3 });
    expect([graph.places.map(p => `${p.id} ${p.depth}`), [...cells], plain]).toEqual(
      [['stair 3', 'leader 3'], [['stair', [0, 1]], ['leader', [1, 1]]], true]);
    expect(refused).toEqual(Array(24).fill('hall has 1 places, and wants 4 to 5'));
    expect(['heard', 'seen']).toContain(String(told.met));
    const broken = new PlaceTemplates({}, { hall: { ...T_, shape: '=path(nihil)' } }).draw('k', 'hall');
    expect([broken.plain, broken.refused[0]]).toEqual([true, expect.stringContaining('no places at all')]);
    const sound = new PlaceTemplates({}, { hall: { ...T_, shape: '=place(\'hall\')' } }).draw('k', 'hall');
    expect([sound.plain, sound.refused]).toEqual([undefined, []]);
  });
  it('has its plain shape proved as it is read, and none is drawn for a life without one', () => {
    const hall = (plain?: string) => new PlaceTemplates({}, {
      hall: { ...T, shape: '=place(\'hall\')', ...plain ? { plain } : {} } });
    expect(() => hall('=past(\'leader\', place(\'hall\'))'))
      .toThrow('hall.plain: There is no leader to be passed in hall');
    expect(() => hall('=gen(cell).shape')).toThrow();
    expect(() => hall().draw('k', 'hall')).toThrow('hall has no plain shape');
  });
  it('is laid a floor at a time, and is drawn again where it cannot be', () => {
    const deep = new PlaceTemplates(tables, templates).strict('k', 'deep');
    for (const depth of [0, 1]) {
      const on = deep.graph.places.filter(p => p.depth === depth).map(p => deep.cells.get(p.id)!.join());
      expect(new Set(on).size).toBe(on.length);
    }
    // Two chutes, there and back, and no way that says where the den lies.
    const laid = 'behind(\'barred\', place(\'hall\'), place(\'den\'))';
    const unlaid = 'back(\'chute\', path(place(\'hall\'), by(\'chute\', place(\'den\'))))';
    const hall = new PlaceTemplates({}, { hall: { ...T, shape: `=oneOf(${laid}, ${unlaid})` } });
    const drawn = Array.from({ length: 8 }, (_, n) => hall.strict(`k${n}`, 'hall'));
    expect(drawn.every(d => d.cells.size === 2)).toBeTrue();
    expect(drawn.flatMap(d => d.refused)[0]).toBe('No drawing of the shape from hall: no way joins den');
  });
  it('has a room as large as its author says, on cells of its own, and is refused a size there is none of', () => {
    const hall = (size: string) => new PlaceTemplates({}, { hall: { ...T,
      shape: `=hub(place('hall', '${size}'), place('cell'), place('chapel'), place('store'))` } });
    const { graph, cells, spans } = hall('vast').strict('k', 'hall'), [w, h] = spans.get('hall')!, [x, y] = cells.get('hall')!;
    expect([graph.places[0]!.size, w * h, spans.size]).toEqual(['vast', 6, 1]);
    expect(['arm1', 'arm2', 'arm3'].map(id => cells.get(id)!).every(([a, b]) =>
      a < x || a >= x + w || b < y || b >= y + h)).toBeTrue();
    expect(() => hall('huge').strict('k', 'hall')).toThrow('place() knows no size huge: closet, room, great, vast');
  });
  it('is refused by name where a template goes into itself without end', () => {
    const endless = new PlaceTemplates({}, { maze: { ...T, '>_in': '=gen(maze)', '>shape': '=place(\'hall\')' } });
    expect(() => endless.strict('k', 'maze')).toThrow('maze goes into itself without end (maze, in it maze)');
  });
  it('is refused before it is drawn where a template would take what the one it stands in has worked out', () => {
    const { '>_kind': kind, ...wing } = templates.wing;
    expect(() => new PlaceTemplates(tables, { ...templates, wing: { ...T, _kind: kind, ...wing } }))
      .toThrow('wing: "_kind" keeps what the wing it stands inside made of it, and is worked out anew only as');
    // A theme handed down is what the keeping is for; a key of its own working is never handed down.
    const [theme, wall] = ['theme', '_wall'].map(key => PlaceInheriting.wrong({}, {
      house: { ...T, [key]: '=oneOf(1, 2)', shape: '=gen(room).shape' },
      room: { ...T, [key]: '=oneOf(3, 4)', shape: '=place(\'room\')' } }));
    expect(theme).toEqual([]);
    expect(wall!.join()).toContain('room: "_wall" keeps what the template it is drawn in made of it');
  });
});
