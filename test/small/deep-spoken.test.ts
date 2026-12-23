import { describe, expect, it } from 'bun:test';
import { Canon } from '../../src/canon/canon';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepSites } from '../../src/world/deep/deep-sites';
import { ModuleSource } from '../../src/world/kyr-values';
import type { Region, Site } from '../../src/world/region-writer';

// Every band of the deep that has speech, and a temper that hears words, can be spoken with and names its price
// (OR-10690): one of a people was, and one written by its kind (the singing halls' cantors, the king's men) had no
// words said to it at all. Over eighty sites of each purpose; a beast, a mindless thing, and whatever keeps the
// bottom of the place are not bought or talked round.
const hears = ['territorial', 'defensive', 'wary', 'proud'];
const site: Site = { id: 'w', kind: 'deep', name: 'the old place', hours: 0 };
const values = Object.fromEntries(['w', 'name', 'old', 'oldup', 'land', 'kingdom', 'kingdomup', 'kingdomkind',
  'fallen', 'fate', 'town', 'townname', 'keeper', 'priest', 'merchant', 'holy', 'where', 'keeperat']
  .map(k => [k, 't']));
const speech = (who: string) => /Ancestry /.test(who)
  || !!(Canon.creature(who.match(/Species ([\w/]+)/)?.[1] ?? '') as { tongues?: string[] }).tongues;

describe('a band of the deep that has speech', () => {
  it('can be spoken with, and names a price; a beast cannot, nor whatever keeps the bottom', () => {
    const wrong: string[] = [], met = { speaking: 0, mute: 0 };
    for (const art of DeepPurposes.order) {
      for (let n = 0; n < 80; n++) {
        const region = { name: `home${n}`, key: `home${n}`, sites: [] } as unknown as Region;
        const text = ModuleSource.text(DeepSites.lines(region, site, { purpose: DeepPurposes.of(art)!, rivals: false,
          values: { ...values, x: '1', y: '8' } })).join('\n');
        for (const [line, id] of text.matchAll(/^ *Person (\w+_(?:dwellers|newcomers\d*|keeper)) .*/gm)) {
          const temper = line.match(/Temperament (\w+)/)![1]!, keeper = id!.endsWith('_keeper');
          const speaks = !keeper && hears.includes(temper) && speech(line);
          const price = Number(text.match(new RegExp(`tribute\\(${id}\\) to (\\d+)`))?.[1] ?? 0);
          const said = /Ancestry /.test(line) || text.includes(`talks(${id})`);
          met[speaks ? 'speaking' : 'mute']++;
          if (speaks ? !said || price < 5 : price > 0 || text.includes(`talks(${id})`)) { wrong.push(`${art} ${n}: ${id}`); }
        }
      }
    }
    expect(wrong).toEqual([]);
    expect(met.speaking).toBeGreaterThan(300);
    expect(met.mute).toBeGreaterThan(1000);
  }, 30000);
});
