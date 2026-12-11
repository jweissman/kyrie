import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { WorldDoor } from '../../src/cli/world-door';

// The door before any world's console (OR-8598): the site's front page, each world a square-cut scene, its name, its
// line and the way into its console; this game's first, then each world of its own (web/scenarios.ts), in the
// untheme, no setting's stylesheet (OR-8599).
describe('the door before the worlds', () => {
  // As web/scenarios.ts gives them (read there, it would load the corpus, as a spec that starts a world does).
  const worlds = [{ id: 'tethys', name: 'Tethys', line: 'A retro-space serial.',
    picture: 'scene-moon-harbor' }];
  const doors = WorldDoor.doors(worlds), html = WorldDoor.html(doors);
  it('offers this game\'s console and each world of its own, each by a painting of a scene in it', () => {
    expect(doors.map(d => [d.name, d.href])).toEqual([['Westernesse', 'mono.html'],
      ['Tethys', 'mono.html?campaign=tethys']]);
    for (const d of doors) { expect(existsSync(`web/reader/paintings/large/${d.picture}.webp`), d.picture).toBe(true); }
    expect(html.match(/<li><a href=/g)).toHaveLength(doors.length);
  });
  it('wears no setting\'s look: none of the console\'s stylesheets, no colour of its own but grey', () => {
    expect(html).not.toMatch(/\.css"/);
    expect([...WorldDoor.style.matchAll(/#([0-9a-f]{6})/gi)].map(m => m[1]!)
      .filter(hex => new Set([hex.slice(0, 2), hex.slice(2, 4), hex.slice(4, 6)]).size > 2)).toEqual([]);
  });
});
