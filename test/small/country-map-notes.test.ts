import { describe, expect, it } from 'bun:test';
import { PlayMaps, type Drawn } from '../../src/cli/service/play-maps';

// The country handed over by a link (OR-14007): two towns on a row of land, the far one only told of; a fen past
// what is known, with a barrow in it nobody has made out.
const country = { areas: [{ id: 'hythe', name: 'Hythe', kind: 'settlement', x: 1, y: 1, visited: true, here: true },
  { id: 'calder', name: 'Calder', kind: 'settlement', x: 7, y: 1, visited: false, here: false }], edges: [], within: {},
land: { width: 9, height: 3, cover: '~~..w,,,,~~.ww,,,,~~..w,,,,', rivers: [], roads: { salt: [10, 11, 12, 13, 14, 15, 16] },
  known: [0, 1, 2, 9, 10, 11, 18, 19, 20], here: 10, towns: { hythe: 'visited', calder: 'heard' }, zones: [], glosses: {},
  marks: [{ id: 'oak', name: 'the great oak', cell: 2, kind: 'landmark', visited: false, here: false, state: 'seen' },
    { id: 'unmade:12', name: 'a barrow, not yet made out', cell: 12, kind: 'barrow', visited: false, here: false,
      state: 'unknown' }] } };
const drawn = { country, screen: { path: [{ id: 'shire', name: 'the Reedlands', kind: 'region' }],
  place: { id: 'green', name: 'the green' } } } as unknown as Drawn;

// A country of a town and thirty ways into others, told of and no more, along a row of it from the town out.
class Ways {
  static readonly told = Array.from({ length: 30 }, (_, i) => ({ id: `gate${i}`, name: `the way into G${i}.`,
    cell: 60 * (1 + i % 3 * 4) + 4 + Math.floor(i / 3) * 5, kind: 'place', sign: 'gate', visited: false, here: false, state: 'heard' }));
  static readonly drawn = { ...drawn, country: { ...country, areas: [{ ...country.areas[0]! }], land: { ...country.land,
    width: 60, height: 12, cover: ','.repeat(720), roads: {}, known: [60, 61, 62], here: 60, towns: { hythe: 'visited' },
    marks: this.told } } } as unknown as Drawn;
  // The ways a page has signs of, and those it names, at a desk or on a phone.
  static of(html: string, at: 'wide' | 'narrow'): { signs: number; named: string[] } {
    const layer = html.split(`<g class="${at}">`)[1]!.split('<g class="narrow">')[0]!;
    const named = [...layer.matchAll(/<text class="told".*?<\/text>/g)].map(t => /G\d+/.exec(t[0])![0]);
    return { signs: layer.match(/<title>the way into G\d+|<title>way into G\d+/g)!.length, named };
  }
}

describe('the ways into other countries, only told of', () => {
  it('all have their signs, and only those with a note and the few nearest are named, fewer on a phone', async () => {
    const plain = await PlayMaps.html(Ways.drawn, []), desk = Ways.of(plain, 'wide'), phone = Ways.of(plain, 'narrow');
    expect([desk.signs, phone.signs]).toEqual([30, 30]);
    expect([desk.named.length, phone.named.length]).toEqual([8, 4]);
    expect(desk.named.map(n => Number(n.slice(1))).filter(n => n > 12)).toEqual([]);
    const noted = Ways.of(await PlayMaps.html(Ways.drawn, [{ placeId: 'gate29', text: 'She went by here.' }]), 'wide');
    expect(noted.named).toHaveLength(8);
    expect(noted.named).toContain('G29');
  });
});

describe('a note on the country handed over', () => {
  it('is refused of a place not made out, and of one not on the map, with the places that are', async () => {
    for (const placeId of ['unmade:12', 'the_vault']) {
      const said = await PlayMaps.html(drawn, [{ placeId, text: 'a trap' }]).catch((e: unknown) => String(e));
      expect(said).toBe(`Error: No place ${placeId} on this map. On it: hythe (Hythe), calder (Calder), oak (the great oak)`);
    }
  });
  it('stands by its number on the map and is told beneath it, in a page that calls for nothing', async () => {
    const html = await PlayMaps.html(drawn, [{ placeId: 'oak', text: 'Its <heart> is hollow.' }]);
    expect(html).toContain('<h1>The Reedlands</h1>');
    expect(html).toContain('<b>The great oak</b> Its &lt;heart&gt; is hollow.');
    // Named for a desk and for a phone.
    expect(html.match(/<g class="note">/g)).toHaveLength(2);
    expect(html).not.toMatch(/(?:src|href)="?http|<script/);
  });
});
