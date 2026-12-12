import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// Tethys painted as the high age it is from its first frame (the owner, 15 December: "we should start in a high scifi
// setting. That's partly why I added the `moon` terrain type … we need to establish setting very quickly"): every
// place its episode declares is bound to a painting of the moon terrain (data/paintings/scenery.json's places), never
// left to be matched by its words to a painting of Westernesse.
describe('Tethys\'s places', () => {
  // Read as the door reaches it: the campaign that installs Tethys's module (halcyon), that module, and its sources.
  const campaign = readdirSync('data/campaigns').filter(f => f.endsWith('.json'))
    .map(f => JSON.parse(readFileSync(join('data/campaigns', f), 'utf8')) as
      { modules?: { id: string; bundle: string }[] })
    .find(c => c.modules?.some(m => m.id === 'halcyon'))!;
  const places = campaign.modules!.flatMap(m => {
    const bundle = join('data/campaigns', m.bundle), dir = dirname(bundle);
    const sources = (JSON.parse(readFileSync(bundle, 'utf8')) as { source: string[] }).source;
    return sources.flatMap(f => [...readFileSync(join(dir, f), 'utf8').matchAll(/^\s*Place (\w+) "/gm)]
      .map(x => `${m.id}__${x[1]}`));
  });
  const bound = (JSON.parse(readFileSync('data/paintings/scenery.json', 'utf8')) as { places: Record<string, string> })
    .places;
  it('are each painted from the moon terrain', () => {
    expect(places.length).toBeGreaterThan(5);
    expect(places.filter(p => !bound[p]?.startsWith('scene-moon-'))).toEqual([]);
  });
});
