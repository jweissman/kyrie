import { describe, expect, it } from 'bun:test';
import { PlaceFiles } from '../src/cli/place-file';
import { PlaceTool } from '../src/cli/place-tool';
import type { GraphPlace } from '../src/topology/place-graph';
import { PlaceCensus } from '../src/topology/place-census';
import { PlaceRealms } from '../src/topology/place-realms';
import { PlaceTemplates, type PlaceDrawn } from '../src/topology/place-templates';
import { PlaceTraditions } from '../src/topology/place-traditions';

// The great places an author reads (OR-13990, DR-670 to DR-672; data/generation/great-places.json), each drawn by
// two hundred keys: every one at its first asking, none wrong by the engine's own checks, and a hundred different
// plans or more of each kind. A few keys of each are the push's (test/small/place-words).
const at = 'doc/authoring/examples', patterns = PlaceFiles.read('data/generation/great-places.json');
const traditions = new PlaceTraditions(patterns.making.traditions);
const places = new PlaceTemplates(patterns.tables, patterns.templates, { ...patterns.making, laid: false });
class Great {
  static readonly drawn = new Map<string, PlaceDrawn[]>();
  static of(kind: string): PlaceDrawn[] {
    const kept = this.drawn.get(kind);
    if (kept) { return kept; }
    const { drawn, fell, again, why } = PlaceCensus.of(places, kind);
    expect([kind, drawn.length, fell, again, why]).toEqual([kind, PlaceCensus.keys, [], 0, []]);
    this.drawn.set(kind, drawn);
    return drawn;
  }
  static plan({ graph }: PlaceDrawn): string {
    return [...graph.places.map(p => `${p.id} ${p.role}`), ...graph.ways.map(w => `${w.id} ${w.opens}`)].join();
  }
  static access(place: GraphPlace): string { return PlaceRealms.access[PlaceRealms.of(place)]!; }
  // Who may be in the rooms of a role, over every draw of a kind.
  static who(kind: string, role: string): string[] {
    return [...new Set(this.of(kind).flatMap(d => d.graph.places).filter(p => p.role === role)
      .map(p => this.access(p)))].sort();
  }
}

describe('great places written from patterns', () => {
  it('draw each kind by two hundred keys, in a hundred plans or more', () => {
    for (const kind of ['castle', 'abbey', 'abbey_in_ruin', 'academy', 'town', 'deep']) {
      expect(new Set(Great.of(kind).map(d => Great.plan(d))).size).toBeGreaterThanOrEqual(100);
    }
  }, 60_000);
  it('say who may be at a bridge, a ditch and a cache, and nobody goes through more to come to less', () => {
    expect(Great.who('castle', 'bridge')).toEqual(['guarded', 'household']);
    expect(Great.who('abbey', 'cache')).toEqual(['secret']);
    expect(Great.who('deep', 'cache')).toEqual(['secret']);
    expect(Great.who('deep', 'singular')).toEqual(['secret']);
  }, 20_000);
  it('are read, when something has befallen them, by what their tradition says is not there', () => {
    let read = 0;
    for (const { graph } of Great.of('abbey_in_ruin')) {
      const lost = graph.places.filter(p => p.now === 'lost');
      for (const want of traditions.missing({ ...graph, places: graph.places.filter(p => !lost.includes(p)) })) {
        read++;
        // A room is gone; or, of what ought to be passed, there is a way in that whoever built it did not make.
        const gone = lost.some(p => traditions.gives(p.tradition, p.was ?? p.role).includes(want.what));
        const round = want.past && graph.ways.some(w => w.past && w.opens !== 'made');
        expect([want, gone || round]).toEqual([want, true]);
      }
    }
    expect(read).toBeGreaterThan(50);
  }, 20_000);
});
describe('two traditions of one set of rooms', () => {
  it('are told apart by the plan alone, in a shrine, a hall and a library of each', () => {
    const { tables, templates, making } = PlaceFiles.read(`${at}/two-traditions.json`), both = ['old_rite', 'march_lords'];
    const drawer = new PlaceTemplates(tables, templates, { ...making, laid: false });
    for (const kind of ['a_shrine', 'a_hall', 'a_library']) {
      const roles = both.map(tradition => {
        const { drawn, fell, why } = PlaceCensus.of(drawer, kind, { given: { tradition } });
        expect([kind, tradition, fell, why]).toEqual([kind, tradition, [], []]);
        expect(new Set(drawn.map(d => Great.plan(d))).size).toBeGreaterThanOrEqual(40);
        const could = drawn.map(d => traditions.could(d.graph).filter(t => both.includes(t)).join());
        expect([kind, ...new Set(could)]).toEqual([kind, tradition]);
        return [...new Set(drawn.flatMap(d => d.graph.places).map(p => p.role))].sort();
      });
      expect(roles[0]).toEqual(roles[1]!);
    }
  }, 20_000);
  it('are kept to by the castle and the abbey', () => {
    for (const [kind, tradition, other] of [['castle', 'march_lords', 'old_rite'], ['abbey', 'old_rite', 'march_lords']] as const) {
      const could = Great.of(kind).map(d => traditions.could(d.graph));
      expect([kind, could.every(c => c.includes(tradition) && !c.includes(other))]).toEqual([kind, true]);
    }
  }, 20_000);
});
describe('the king\'s grave, an example of a floor', () => {
  it('is drawn by every key at the first asking, of 6 to 9 rooms beside its cache', () => {
    const said = PlaceTool.lines(['doc/authoring/examples/kings-grave.json', '--keys', 'a,b'], 120);
    expect(said[2]).toMatch(/^a: rooms 9, ways round 1, dead ends 2 +b: rooms 7, ways round 0, dead ends 3$/);
    expect(said.slice(-4, -2)).toEqual(['200 keys: 200 drawn at the first asking, 0 after more, 0 never',
      '  rooms: 7 in 70, 9 in 130']);
  });
});
