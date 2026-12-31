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
