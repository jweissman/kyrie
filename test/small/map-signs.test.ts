import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import { AuthoredLand } from '../../src/world/authored-land';
import { Histories } from '../../src/world/history/histories';
import { LandModel } from '../../src/presentation/land-model';
import type { RegionChart } from '../../src/presentation/screen-types';
import { HexLand } from '../../web/reader/hex-land';
import { BoardField } from '../../web/reader/board-field';
import wilds from '../../data/generation/scenes/wilds.json';

type Mark = NonNullable<RegionChart['land']>['marks'][number];
// The map's signs are the world's, never read from a place's name (OR-5201): what each place is on the land, said by
// the world (a site's landform, a landmark's kind, an edge of wild country as a way in, a province's gate) and how a
// site of shapes stands (a square tower). Words in a name had made "the Warden's gate" a cave (the den in Warden),
// every edge of a wood called Oakhurst a grove, and a tower square only while its name was its look.
class Signs {
  static mark(m: Partial<Mark>): Mark {
    return { id: 'p', name: 'p', cell: 0, kind: 'landmark', visited: true, here: false, state: 'visited', ...m };
  }
  // A Kyr fragment, the least that sets places on an author's grid: two sites, one a gate, one a stretch of river.
  static readonly fragment = `Module m "M" {
  Kind landkind. Relation landform(place, landkind).
  Entity land_gate: landkind "gate". Entity land_river: landkind "river".
  Place land "the land" is region.
  Place gate_site "the Warden's gate" is site within land at 0, 0.
  Place bridge "Oakhurst Tower" is site within land at 1, 0.
  Place keep "the old keep" is site within land at 0, 1.
  Initially Assert landform(gate_site, land_gate). Initially Assert landform(bridge, land_river).
  Goal false.
}`;
}

describe('the map\'s signs', () => {
  it('read what the world says a place is, never its name', () => {
    expect(HexLand.sign(Signs.mark({ name: 'the edge of Oakhurst by Riverview', sign: 'way' }))).toBe('way');
    expect(HexLand.sign(Signs.mark({ name: 'the Warden\'s gate', kind: 'site', sign: 'gate' }))).toBe('gate');
    // Nothing said: what it is (a site's broken walls, a standing stone), whatever its name.
    expect(HexLand.sign(Signs.mark({ name: 'the tower of the spring', kind: 'site' }))).toBe('ruin');
    expect(HexLand.sign(Signs.mark({ name: 'the great oak' }))).toBe('stone');
    // Only heard of, a place and no more; its kind where the world made one (a cave), as before.
    expect(HexLand.sign(Signs.mark({ state: 'heard', sign: 'grove' }))).toBe('place');
    expect(HexLand.sign(Signs.mark({ state: 'heard', kind: 'cave', name: 'the tower' }))).toBe('cave');
  });
  it('are set by an author on the grid by landform, a site on a river its crossing, down to the board', () => {
    const module = ModuleParser.parse(Signs.fragment), chart = AuthoredLand.chart(module, 'land')!;
    expect(chart.signs).toEqual({ gate_site: 'gate', bridge: 'ford' });
    const entities = new Map(module.entities.map(e => [e.id, e]));
    const land = new LandModel(chart, entities).land({ visited: new Set(['gate_site', 'bridge', 'keep']), told: [] },
      [], []);
    const signs = Object.fromEntries(land.marks.map(m => [m.id, HexLand.sign(m)]));
    expect(signs).toEqual({ gate_site: 'gate', bridge: 'ford', keep: 'ruin' });
    // The board's way in: a province's gate, as an edge of wild country.
    expect(BoardField.kind(land.marks.find(m => m.id === 'gate_site')!)).toBe('way');
  });
  it('have a sign for every landmark the wild country\'s author gave one, and a form for every tower\'s shape', () => {
    const drawn = new Set([...HexLand.kinds, 'ford', 'stone']);
    const given = Object.values(wilds).flatMap(t => typeof t === 'object'
      ? [...(t as { landmarks: { sign?: string }[] }).landmarks, ...(t as { water: { sign?: string }[] }).water] : [])
      .flatMap(l => l.sign ? [l.sign] : []);
    expect(given.length).toBeGreaterThan(10);
    expect(given.filter(s => !drawn.has(s))).toEqual([]);
    const tower = Histories.plan('watchtower');
    expect(tower.forms).toEqual(['round', 'square', 'fallen']);
    expect(tower.forms!.length).toBe(tower.looks!.length);
  });
});
