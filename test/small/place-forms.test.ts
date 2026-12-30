import { describe, expect, it } from 'bun:test';
import { PlaceChecks } from '../../src/topology/place-checks';
import { PlaceForms, type PlaceForm } from '../../src/topology/place-forms';
import { PlaceTemplates } from '../../src/topology/place-templates';

// The shape of a place as a value a template computes (OR-13782; DR-627; the owner, 30 December: "compose multiple
// graphs from children naturally"): the forms, each with a way in and a way on so that any may stand where one place
// could; the graph there is, made of them; and what must hold of every one drawn. Graphs alone, and no world.
const F = PlaceForms;
type Form = PlaceForm | null | undefined;
class Said {
  static place(role: string) { return F.place(role); }
  static graph(form: Form, depth = 0) { return PlaceTemplates.graph(form!, { depth }); }
  static ways(form: Form) {
    return this.graph(form).ways.map(w => [w.id, w.minutes, w.oneWay && 'down', w.opens, w.key && `by ${w.key}`,
      w.openedAt && `at ${w.openedAt}`].filter(x => !!x).join(' '));
  }
  static wrong(form: Form) { return PlaceChecks.wrong(this.graph(form), PlaceTemplates.promised(form!)); }
  // A floor with a way round, and a cache behind its leader whose key is on the way round.
  static floor() {
    const wing = F.split(place('court'), [place('cell'), F.path(place('chapel'), place('vestry'))], place('hall'));
    return F.path(place('stair'), F.at('wing', wing), F.behind('locked', place('leader'), place('cache'), 'vestry'));
  }
}
const place = Said.place.bind(Said), graph = Said.graph.bind(Said);
const ways = Said.ways.bind(Said), wrong = Said.wrong.bind(Said);

describe('a form of a place', () => {
  it('is one place after another, parted and met again, or gone out to and come back from', () => {
    expect(ways(F.path(place('stair'), place('hall'), place('den')))).toEqual(['stair__hall 2', 'hall__den 2']);
    expect(ways(F.split(place('court'), [null, F.by('long', place('crypt'))], place('hall'))))
      .toEqual(['court__hall 2', 'court__right 6', 'right__hall 6']);
    expect(ways(F.hub(place('cloister'), place('cell'), F.at('well', place('garden')))))
      .toEqual(['cloister__arm1 2', 'cloister__well 2']);
  });
  it('stands where one place could, and calls each of its places by where it stands in the whole', () => {
    const { entry, places } = graph(F.down('stairs', Said.floor(), Said.floor()), 1);
    expect(entry).toBe('floor1');
    expect(places.map(p => p.id).slice(8)).toEqual(['floor2', 'floor2.wing', 'floor2.wing.left', 'floor2.wing.right',
      'floor2.wing.right.vestry', 'floor2.wing.hall', 'floor2.leader', 'floor2.leader.cache']);
    expect(places.map(p => p.depth)).toEqual([...Array(8).fill(1), ...Array(8).fill(2)]);
    expect(places.find(p => p.id === 'floor2.wing.left')!.role).toBe('cell');
  });
  it('has its doors: hidden, barred, or locked, the key had at the nearest place of the role said', () => {
    expect(ways(F.behind('hidden', place('cell'), place('chapel')))).toEqual(['cell__chapel 2 found']);
    expect(ways(F.behind('barred', place('cell'), place('chapel')))).toEqual(['cell__chapel 2 made']);
    expect(ways(F.down('stairs', Said.floor(), Said.floor())).filter(w => / by /.test(w))).toEqual([
      'floor1.leader__floor1.leader.cache 2 unlocked by floor1.wing.right.vestry',
      'floor2.leader__floor2.leader.cache 2 unlocked by floor2.wing.right.vestry']);
    expect(() => F.behind('locked', place('a'), place('b'))).toThrow('wants the role of the place its key is at');
  });
  it('goes back from its end to its beginning, one way or by what is opened from its end alone', () => {
    const run = () => F.path(place('stair'), place('den'));
    expect(ways(F.back('chute', run()))).toEqual(['stair__den 2', 'den__stair 1 down']);
    expect(ways(F.back('rope', run()))).toEqual(['stair__den 2', 'den__stair 5 made at den']);
    expect(() => F.back('chute', place('den'))).toThrow('back() wants a beginning and an end, and den is both');
  });
  it('is gone on from by a gate of its own, which shuts nothing aside from it', () => {
    const hall = F.gate('shaft', F.hub(place('hall'), place('cell')), 'barred');
    expect(ways(F.down('stairs', hall, place('foot'), place('deep')))).toEqual(
      ['floor1__floor2 5 made', 'floor2__floor3 5', 'floor1__floor1.arm1 2']);
    expect(ways(F.path(F.gate('walk', place('stair'), 'locked', 'outside'), place('hall'))))
      .toEqual(['stair__hall 2 unlocked']);
  });
  it('has one more way between two of its places, by what they are or where they stand', () => {
    const two = F.down('stairs', F.path(place('stair'), place('stope'), place('hall')), place('foot'));
    expect(ways(F.way('drop', 'stope', 'floor2', two)).at(-1)).toBe('floor1.stope__floor2 1 down');
    expect(ways(F.way('long', 'floor1', 'hall', two, 'hidden')).at(-1)).toBe('floor1__floor1.hall 6 found');
    expect(() => F.way('drop', 'well', 'floor2', two))
      .toThrow('way() finds no well in floor1, floor1.stope, floor1.hall, floor2');
    expect(() => F.way('drop', 'cell', 'hall', F.hub(place('hall'), place('cell'), place('cell'))))
      .toThrow('way() has 2 places it may mean by cell: arm1, arm2');
  });
  it('keeps every other place\'s name when what is drawn in one part of it is another thing', () => {
    const floor = (wing: PlaceForm) => graph(F.path(place('stair'), F.at('west', wing), F.at('east', place('cell')),
      place('den'))).places.map(p => p.id);
    expect(floor(place('cell'))).toEqual(['stair', 'west', 'east', 'den']);
    expect(floor(F.hub(place('cloister'), place('cell')))).toEqual(['stair', 'west', 'west.arm1', 'east', 'den']);
  });
  it('is refused where two of its places have one name', () => {
    expect(() => F.path(place('stair'), place('cell'), place('cell'))).toThrow('path() has two places called cell');
  });
});
describe('what must hold of a place', () => {
  it('is that all of it can be come to and come home from', () => {
    expect(wrong(Said.floor())).toEqual([]);
    const fall = () => F.down('drop', F.path(place('stair'), place('edge')), F.path(place('foot'), place('den')));
    expect(wrong(fall())).toEqual([
      'Nobody can come back from floor2 to floor1: it is fallen to from floor1.edge, and no back leads up from there',
      'Nobody can come back from floor2.den to floor1']);
    // A way back of the lower floor's own climbs no higher than that floor; one of the two together does.
    expect(wrong(F.down('drop', place('stair'), F.back('rope', F.path(place('foot'), place('den')))))).toHaveLength(2);
    expect(wrong(F.back('rope', fall()))).toEqual([]);
    const places = [{ id: 'stair', depth: 0 }, { id: 'moon', depth: 0 }];
    expect(PlaceChecks.wrong({ entry: 'stair', places, ways: [] }))
      .toEqual(['Nobody can come to moon from stair']);
  });
  it('is that no key is behind its own door, by itself or by way of another', () => {
    expect(wrong(F.behind('locked', place('hall'), F.path(place('crypt'), place('altar')), 'altar')))
      .toEqual(['The locked way from hall to crypt has its key at crypt.altar, which is behind it']);
    const crossed = F.hub(place('hall'), F.behind('locked', place('a'), place('x'), 'y'),
      F.behind('locked', place('b'), place('y'), 'x'));
    expect(wrong(crossed)).toHaveLength(2);
    expect(wrong(F.behind('locked', place('hall'), place('crypt'), 'altar')))
      .toEqual(['The locked way from hall to crypt has its key at no place there is']);
  });
  it('is that nobody falls to where only a key they may not have had lets them out', () => {
    const pit = F.path(F.hub(place('stair'), F.at('study', place('study'))), F.by('drop', place('pit')));
    expect(wrong(F.way('walk', 'pit', 'stair', pit, 'locked', 'study'))).toEqual([
      'Nobody can come back from pit to stair without having been to study:'
        + ' it is fallen to from stair, and no back leads up from there']);
    expect(wrong(F.way('walk', 'pit', 'stair', pit, 'locked', 'outside'))).toEqual([]);
  });
  it('is that whoever must be passed is on every way on but one hidden or gone one way', () => {
    const held = () => F.path(place('stair'), place('stope'), place('leader'));
    const run = () => F.down('stairs', F.past('leader', held()), place('foot'));
    expect(wrong(run())).toEqual([]);
    expect(wrong(F.way('ladder', 'stope', 'floor2', run())))
      .toEqual(['floor1.leader can be walked round: floor2 is come to by another way']);
    expect(wrong(F.way('ladder', 'stope', 'floor2', run(), 'barred'))).toHaveLength(1);
    expect(wrong(F.way('ladder', 'stope', 'floor2', run(), 'hidden'))).toEqual([]);
    expect(wrong(F.way('drop', 'stope', 'floor2', run()))).toEqual([]);
    expect(wrong(F.back('rope', run()))).toEqual([]);
    expect(wrong(F.past('leader', F.split(place('stair'), [place('leader'), place('sewer')], place('door')))))
      .toEqual(['left can be walked round: door is come to by another way']);
    expect(wrong(F.past('leader', place('stair')))).toEqual(['There is no leader to be passed in stair']);
  });
  it('is that what is kept there is come to without going further down, nor past whoever it is not behind', () => {
    expect(wrong(F.kept('cache', Said.floor()))).toEqual([]);
    expect(wrong(F.kept('cache', place('stair')))).toEqual(['There is no cache in stair']);
    expect(wrong(F.kept('cache', Said.floor(), 'leader'))).toEqual(['leader.cache is come to only past leader']);
    const shut = F.path(F.behind('locked', place('stair'), place('cache'), 'wheel'), place('hall'));
    expect(wrong(F.down('stairs', F.kept('cache', shut), place('wheel'))))
      .toEqual(['floor1.cache is come to only from further down']);
  });
  it('is that it has as many places as are asked for', () => {
    expect(wrong(F.rooms(3, 5, F.path(place('stair'), place('den')))))
      .toEqual(['stair has 2 places, and wants 3 to 5']);
    expect(wrong(F.rooms(3, 5, Said.floor(), 'cache')))
      .toEqual(['stair has 7 places beside its cache, and wants 3 to 5']);
  });
});
