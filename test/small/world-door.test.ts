import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { WorldDoor } from '../../src/cli/world-door';

// The door before any world's console (OR-8598): the site's front page, each world a square-cut scene, its name, its
// line and the way into its console; this game's first, then each world of its own (web/scenarios.ts); dark, one
// label under the plates (the owner, 15 December), no stylesheet of the console's; each world into its own client (the
// owner, 17 December: Tethys "in Spec, not Mono", OR-8691).
describe('the door before the worlds', () => {
  // As web/scenarios.ts gives them (read there, it would load the corpus, as a spec that starts a world does).
  const worlds = [{ id: 'tethys', name: 'Tethys', line: 'A retro-space serial.',
    picture: 'scene-moon-harbor', client: 'spec' }];
  const doors = WorldDoor.doors(worlds), html = WorldDoor.html(doors);
  it('offers this game\'s console and each world of its own, each by a painting of a scene in it', () => {
    expect(doors.map(d => [d.name, d.href])).toEqual([['Westernesse', 'mono.html'],
      ['Tethys', 'mono.html?campaign=tethys&client=spec']]);
    for (const d of doors) { expect(existsSync(`web/reader/paintings/large/${d.picture}.webp`), d.picture).toBe(true); }
    expect(html.match(/<a class="world" href=/g)).toHaveLength(doors.length);
    // One label, under the plates, said for the first world and changed by the hand and the keys.
    expect(html.match(/class="label"/g)).toHaveLength(1);
    expect(html).toContain('<span class="name">Westernesse</span>');
  });
  it('wears no stylesheet of the console\'s and no colour of its own but grey, the paintings its only colour', () => {
    expect(html).not.toMatch(/\.css"/);
    // A grey: its channels within a few steps of one another (a warm or cool grey, never a hue).
    const hues = [...WorldDoor.style.matchAll(/#([0-9a-f]{6})/gi)].map(m => m[1]!).filter(hex => {
      const c = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
      return Math.max(...c) - Math.min(...c) > 16;
    });
    expect(hues).toEqual([]);
  });
});
