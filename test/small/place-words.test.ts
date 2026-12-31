import { describe, expect, it } from 'bun:test';
import { PlaceFiles } from '../../src/cli/place-file';
import { PlaceChecks } from '../../src/topology/place-checks';
import { PlaceForms, type Maybe, type PlaceForm } from '../../src/topology/place-forms';
import type { Access } from '../../src/topology/place-graph';
import { PlaceTemplates } from '../../src/topology/place-templates';
import { PlaceTraditions } from '../../src/topology/place-traditions';
import { PlaceWords } from '../../src/topology/place-words';

// The words by which great places are written from lesser ones (OR-13990; DR-670 to DR-672): who may be where, joins by
// ports, storeys above, what each room wants by its tradition, and what befalls a place. Forms alone, and no world.
const F = PlaceForms, traditions = new PlaceTraditions({
  gives: { all: { well: ['water'], kitchen: ['food'], founder: ['founder'] }, plain_folk: { hearth: ['water'] } },
  wants: { all: { kitchen: { water: 1 } }, plain_folk: { heart: { founder: { past: true } } },
    old_rite: { shrine: { founder: { within: 1, lies: 'below' } } } },
  wood: ['cell', 'dorter'], open: ['garden', 'approach'] });
const W = new PlaceWords(traditions);
class Said {
  static place(role: string) { return F.place(role); }
  static graph(form: Maybe) { return PlaceTemplates.graph(form!); }
  static wrong(form: Maybe) { return PlaceChecks.wrong(this.graph(form), PlaceTemplates.promised(form!)); }
  static ways(form: Maybe) {
    return this.graph(form).ways.map(w => [w.id, w.kind, w.opens, w.past].filter(x => !!x).join(' '));
  }
  static rooms(form: Maybe) {
    return this.graph(form).places.map(p => [p.id, p.was && `was ${p.was}`, p.now, ...p.since ?? []]
      .filter(x => !!x).join(' '));
  }
  // An abbey of a few rooms: a gate, a walk with a dorter and a kitchen on it, and a shrine over its founder.
  static abbey(): PlaceForm {
    const dorter = F.hub(place('dorter'), place('cell'), place('cell'));
    const shrine = F.down('stairs', place('shrine'), F.behind('hidden', place('founder'),
      W.realm('hoard', 'secret', place('cache'))));
    return W.built('old_rite', F.path(place('approach'), W.realm('gate', 'public', place('gate')),
      W.realm('house', 'household', F.hub(place('walk'), place('garden'), F.at('dorter', dorter),
        F.path(place('kitchen'), place('well')))), W.realm('sanctuary', 'guarded', shrine)))!;
  }
}
const place = Said.place.bind(Said), ways = Said.ways.bind(Said), wrong = Said.wrong.bind(Said);

describe('a realm', () => {
  it('is called by where it stands, and kept by each of its places whatever is made of them', () => {
    const keep = () => W.realm('keep', 'guarded', F.path(place('gate'), W.realm('vault', 'secret', place('cache'))));
    const { places } = Said.graph(F.back('rope', F.path(place('approach'), F.at('works', F.path(keep(), place('leads'))))));
    expect(places.map(p => `${p.id}: ${(p.realms ?? []).map(r => `${r.id} ${r.access}`).join(', ')}`)).toEqual([
      'approach: ', 'works: works_keep guarded', 'works_keep_vault: works_keep guarded, works_keep_vault secret',
      'works_leads: ']);
  });
  it('is never come to through one more shut, nor by a hidden way alone unless it is secret', () => {
    expect(wrong(Said.abbey())).toEqual([]);
    const keep = (bridge: Maybe) => F.path(place('gate'), W.realm('bailey', 'household', place('ward')), bridge,
      W.realm('keep', 'guarded', place('hall')));
    expect(wrong(keep(place('bridge')))).toEqual(
      ['bridge is public, and is come to only through bailey, which is household']);
    expect(wrong(keep(W.realm('ditch', 'household', place('bridge'))))).toEqual([]);
    expect(wrong(W.realm('shrine', 'guarded', F.behind('hidden', place('founder'), place('cache'))))).toEqual(
      ['cache is guarded, and is come to only by a hidden way: say that it is secret']);
    expect(() => W.realm('keep', 'guarded', W.realm('hall', 'guest', place('hall')))).toThrow(
      'keep is guarded, and has hall in it, which is guest');
    expect(() => W.realm('keep', 'gaurded' as Access, place('hall'))).toThrow(
      'realm() knows no access gaurded: public, guest, household, guarded, secret');
  });
});
describe('a port', () => {
  const board = () => F.split(place('door'), [F.at('hall', W.port('serve', 'buttery', F.hub(place('hall'),
    place('buttery')))), F.at('kitchen', W.port('dish', 'kitchen', F.path(place('yard'), place('kitchen'))))],
  place('dais'));
  it('is joined by its part\'s name, whatever is in the part', () => {
    expect(ways(W.join('walk', 'hall.serve', 'kitchen.dish', board())).at(-1)).toBe('hall_arm1__kitchen_kitchen tunnel');
    expect(ways(W.join('long', 'hall.serve', 'kitchen.dish', board(), 'hidden')).at(-1))
      .toBe('hall_arm1__kitchen_kitchen crawl found');
  });
  it('is refused where there is none, or more than one, with those there are', () => {
    expect(() => W.join('walk', 'hall.serve', 'kitchen.dsh', board())).toThrow(
      'join() finds no kitchen.dsh: the ports there are, by the parts they are in, are hall arm1.serve, kitchen.dish');
    expect(() => W.join('walk', 'hall', 'kitchen.dish', board())).toThrow('a part and its port, \'hall.serve\', not hall');
    const two = F.hub(place('ward'), F.at('one', board()), F.at('two', board()));
    expect(() => W.join('walk', 'hall.serve', 'one.dish', two)).toThrow('join() has 2 ports it may mean by hall.serve');
    expect(() => W.port('serve', 'larder', board())).toThrow('port() finds no larder in door, hall, hall_arm1');
  });
});
describe('floors that rise', () => {
  it('are each a floor above the last, beside those that go down', () => {
    const tower = F.up('stairs', F.hub(place('guard'), F.down('stairs', place('stair'), place('pit'))), place('hall'),
      place('leads'));
    expect(Said.graph(tower).places.map(p => `${p.role} ${p.depth}`)).toEqual(
      ['guard 0', 'stair 0', 'pit 1', 'hall -1', 'leads -2']);
    expect(wrong(tower)).toEqual([]);
  });
});
describe('a tradition', () => {
  it('refuses a place where one of its rooms goes without, and no room of another\'s', () => {
    const bare = () => F.path(place('hall'), place('kitchen'));
    expect(() => W.built('plain_folk', bare())).toThrow('kitchen (kitchen) wants water within 1');
    expect(() => W.built('old_rite', F.path(place('shrine'), place('walk'), place('founder'))))
      .toThrow('shrine (shrine) wants founder below, within 1');
    const old = W.after('fallen', Said.abbey(), { at: 'founder' });
    const both = W.built('plain_folk', F.path(F.at('house', place('hall')), F.at('abbey', old)));
    expect(new Set(both!.places.map(p => p.tradition))).toEqual(new Set(['plain_folk', 'old_rite']));
  });
  it('is refused where there is none so called, or it wants what no room gives', () => {
    expect(() => W.built('old_rites', place('hall'))).toThrow('knows no tradition old_rites: plain_folk, old_rite');
    expect(() => new PlaceTraditions({ gives: { all: { well: ['water'] } }, wants: { all: { kitchen: { fire: 1 } } } }))
      .toThrow('all: a kitchen wants fire, which no room gives: water');
    const odd = (wish: object) => () => new PlaceTraditions({ gives: { all: { well: ['water'] } },
      wants: { all: { kitchen: { water: wish as { past: true } } } } });
    expect(odd({ near: 1 })).toThrow('all: a kitchen wants water by near, and it is said by within, lies, past and round');
    expect(odd({ lies: 'under' })).toThrow('wants water to lie under: below, level, above');
    expect(odd({})).toThrow('wants water, and does not say how');
  });
  it('says of a place that has been fallen in on what it goes without, and which room', () => {
    const ruin = Said.graph(W.after('fallen', Said.abbey(), { at: 'founder' }));
    expect(traditions.missing({ ...ruin, places: ruin.places.filter(p => p.now !== 'lost') })).toEqual(
      [{ by: 'sanctuary', role: 'shrine', what: 'founder', within: 1, lies: 'below' }]);
  });
  it('holds the room a place is for to its own wants, whatever that room is, and passed by whoever comes', () => {
    const house = (...dead: Maybe[]) => F.path(place('gate'), F.hub(place('ward'), ...dead), place('hall'));
    expect(() => W.built('plain_folk', house(place('founder')), 'hall'))
      .toThrow('hall (hall) wants founder passed on the way to it');
    expect(W.built('plain_folk', house(place('founder')))!.places.some(p => p.heart)).toBeFalse();
    const passed = W.built('plain_folk', F.path(place('gate'), place('founder'), place('hall')), 'hall');
    expect(passed!.places.filter(p => p.heart).map(p => p.role)).toEqual(['hall']);
    expect(() => W.built('plain_folk', F.hub(place('ward'), place('hall'), place('hall')), 'hall')).toThrow('hall may be any of');
    // What one people's hearth gives is no gift of it to another.
    const cook = () => F.path(place('hearth'), place('kitchen'));
    expect(W.built('plain_folk', cook())).toBeTruthy();
    expect(() => W.built('old_rite', cook())).toThrow('kitchen (kitchen) wants water within 1');
  });
  it('has a thing on a way round, or on none', () => {
    const table = (round: boolean) => new PlaceTraditions({ gives: { all: { well: ['water'] } },
      wants: { all: { hall: { water: { past: true, round } } } } });
    const line = F.path(place('gate'), place('well'), place('hall'));
    const ring = F.split(place('gate'), [null, place('guard')], F.path(place('well'), place('hall')));
    const goes = (round: boolean, form: PlaceForm) => table(round).missing({ ...Said.graph(form),
      places: Said.graph(form).places.map(p => ({ ...p, tradition: 'any' })) }).length;
    expect([goes(true, line), goes(false, line), goes(true, ring), goes(false, ring)]).toEqual([1, 0, 0, 1]);
  });
  it('is told from a plan by whoever is not told, as each that it could be of', () => {
    expect(traditions.could(Said.graph(Said.abbey()))).toEqual(['plain_folk', 'old_rite']);
    expect(traditions.could(Said.graph(F.path(place('founder'), place('shrine'))))).toEqual(['plain_folk']);
  });
});
describe('what befalls a place', () => {
  const after = (event: string, said = {}) => W.after(event, Said.abbey(), said);
  const changed = (form: Maybe) => ways(form).filter(w => !ways(Said.abbey()).includes(w));
  it('loses rooms by fire, water and a fall, each kept behind a way that must be made', () => {
    expect(Said.rooms(after('burned', { at: 'dorter', reach: 1 })).filter(r => r.includes(' '))).toEqual(
      ['house burned', 'house_dorter lost burned', 'house_dorter_arm1 lost burned', 'house_dorter_arm2 lost burned']);
    expect(changed(after('fallen', { at: 'founder' }))).toEqual(
      ['sanctuary__sanctuary_floor2 stair made fallen', 'sanctuary_floor2__sanctuary_floor2_hoard tunnel made fallen']);
    expect(Said.rooms(after('drowned', { at: 'shrine' })).filter(r => r.includes(' '))).toEqual(
      ['house wet drowned', 'sanctuary wet drowned', 'sanctuary_floor2 wet drowned',
        'sanctuary_floor2_hoard lost drowned']);
    expect(changed(after('drowned', { at: 'shrine' }))[0]).toBe('house__sanctuary ferry drowned');
    for (const event of ['burned', 'drowned', 'fallen']) { expect(wrong(after(event, { at: 'walk' }))).toEqual([]); }
  });
  it('opens a crack between two rooms beside a fall', () => {
    expect(changed(after('fallen', { at: 'walk' })).at(-1)).toBe('gate__sanctuary crawl fallen');
  });
  it('puts rooms to another use, which are still known for what they were', () => {
    const twice = W.after('turned', after('turned', { from: 'dorter', to: 'granary' }), { from: 'granary', to: 'sty' });
    expect(Said.rooms(twice).filter(r => r.includes('was'))).toEqual(['house_dorter was dorter turned turned']);
  });
  it('walls all the ways into a part but one, and they are dug open again', () => {
    const ring = () => F.way('walk', 'approach', 'yard', F.path(place('approach'), place('gate'),
      W.realm('house', 'household', F.path(place('hall'), place('yard')))));
    const held = () => W.after('held', ring(), { at: 'house' });
    expect(ways(held())).toEqual(['approach__gate tunnel', 'gate__house tunnel held', 'house__house_yard tunnel',
      'approach__house_yard tunnel made held']);
    expect(ways(W.after('dug', held(), { at: 'yard' })).at(-1)).toBe('approach__house_yard tunnel dug');
  });
  it('is dug out, and the ways to it are as they were', () => {
    const dug = W.after('dug', after('fallen', { at: 'founder' }), { at: 'shrine', reach: 1 });
    expect(ways(dug)).toEqual(ways(Said.abbey()));
    expect(Said.rooms(dug).at(-2)).toBe('sanctuary_floor2 fallen dug');
    expect(() => after('dug', { at: 'shrine' })).toThrow('Nothing is lost within 2 of shrine');
  });
  it('is added to on the floor and in the realm it is joined at, and a room is parted', () => {
    const more = Said.graph(after('added', { at: 'founder', part: F.path(place('tunnel'), place('cell')) })).places.slice(-2);
    expect(more.map(p => [p.id, p.depth, p.realms?.[0]?.id, ...p.since ?? []].join(' '))).toEqual(
      ['tunnel 1 sanctuary added', 'tunnel_cell 1 sanctuary added']);
    const parted = after('parted', { at: 'dorter' });
    expect(changed(parted)).toEqual(['house_dorter_other__house_dorter_arm2 tunnel',
      'house_dorter__house_dorter_other tunnel made parted']);
    expect(wrong(parted)).toEqual([]);
  });
  it('is left to the wood, its gate shut and other ways in open', () => {
    const wood = after('overgrown', { ways: 1 });
    expect(changed(wood)).toEqual(['approach__gate tunnel made overgrown', 'approach__house_arm1 crawl overgrown']);
    expect(wrong(wood)).toEqual([]);
    const shut = W.after('abandoned', F.behind('locked', place('hall'), place('vault'), 'outside'));
    expect(ways(shut)).toEqual(['hall__vault tunnel abandoned']);
  });
  it('is refused where it is nothing that can befall one, or nowhere, with what there is', () => {
    expect(() => after('burnt')).toThrow('after() knows no event burnt: abandoned, burned, drowned, fallen, turned');
    expect(() => after('burned', { near: 'dorter' })).toThrow('burned takes no near: at, reach');
    expect(() => after('burned')).toThrow('burned wants at said');
    expect(() => after('burned', { at: 'dormitory' })).toThrow('Nothing in approach is called dormitory: approach, gate');
    expect(() => after('fallen', { at: 'approach' })).toThrow('fallen at approach would lose the way in');
    expect(() => W.after('fallen', after('fallen', { at: 'well' }), { at: 'well' })).toThrow('Every well is lost already');
  });
});
describe('the patterns an author reads', () => {
  const { tables, templates, making } = PlaceFiles.read('doc/authoring/examples/patterns.json');
  const kinds = new PlaceTemplates(tables, templates, { ...making, laid: false });
  it('draw a castle and an abbey in ruin at the first asking', () => {
    for (const [key, kind] of [['a', 'castle'], ['b', 'abbey_in_ruin']] as const) {
      const { graph, refused } = kinds.strict(key, kind);
      expect([kind, refused, graph.places.length > 25]).toEqual([kind, [], true]);
    }
  });
  it('refuse a word there is none of, with those there are', () => {
    const odd = new PlaceTemplates({}, { hall: { __no_id: true, shape: '=relm(\'a\', \'guest\', place(\'hall\'))' } });
    expect(() => odd.strict('k', 'hall')).toThrow(/no word relm: those of a place are place, path, .*, up, .*, after in/);
  });
});
