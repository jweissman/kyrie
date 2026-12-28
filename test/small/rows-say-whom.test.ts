import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';

// What the authored words of a row and a place owe whoever reads them pages after they were told of (eight lives read
// page by page, 27 December).
const scenes = [...new Glob('data/situations/*/situation.scene').scanSync('.')].sort();
class Rows {
  // The acts a companion's matter offers, which stand at the place for hours after the asking.
  static favours(): string[] {
    return scenes.flatMap(f => {
      const text = readFileSync(f, 'utf8');
      return /^ {2}asker: somebody who goes with you/m.test(text)
        ? [...text.matchAll(/^\* (?:\[[^\]]*\] )*([^[\n]+)/gm)].map(m => m[1]!.trim()) : [];
    });
  }
  // Somebody spoken of as him, her or them with nobody named before it.
  static nobodys(row: string): boolean {
    const at = row.search(/\b(he|him|his|she|her|they|them|their)\b/i);
    return at >= 0 && !/\{|\bthe\b/.test(row.slice(0, at));
  }
}
describe('what a companion asks', () => {
  // "Have Sarra Godsell set the egg down for her", "Walk faster", "Draw it yourself" (OR-12912).
  it('is answered by rows that each name somebody or something, and never only him, her or them', () => {
    const rows = Rows.favours();
    expect(rows.length).toBeGreaterThan(15);
    expect(rows.filter(r => Rows.nobodys(r) || !/\{|\b(the|a|an)\b/i.test(r))).toEqual([]);
    expect(rows.filter(r => /\b(for her|face him|to their faces)$/.test(r))).toEqual([]);
  });
});
describe('a place', () => {
  // "By the market street and The Walkers' camp, to The Station": a name is said inside a sentence (OR-12918).
  it('is written with a small article, for a sentence to say it in', () => {
    // Not a module's sockets, which the country's own places fill and which are within nothing.
    const files = [...new Glob('data/{situations,goings-on,generation}/**/*.{kyr,kyrt}').scanSync('.')].sort();
    const places = files.flatMap(f => [...readFileSync(f, 'utf8').matchAll(/Place \S+ "([^"]+)" is \w+ within/g)]
      .map(m => m[1]!));
    expect(places.length).toBeGreaterThan(50);
    expect(places.filter(p => /^(The|A|An) /.test(p))).toEqual([]);
  });
});
describe('the old ways under a town', () => {
  const kyr = readFileSync('data/generation/town/undertown.kyrt', 'utf8');
  const said = (id: string) => new RegExp(`^ *(?:Objective|Observe|Action) \\{t\\}_u_${id}\\b[^\\n]*`, 'm').exec(kyr)![0];
  // An aim had named three rooms nobody had been to and a fourth below, and said nothing to do (OR-12913).
  it('are an aim of the one way seen, and what to do', () => {
    const ways = { onward_sought: 'warren', onward_sought_yard: 'ossuary', onward_sought_pit: 'gallery' };
    for (const [aim, room] of Object.entries(ways)) {
      const words = said(aim).split('"')[1]!;
      expect([aim, [...words.matchAll(/\{\{t\}_u_(\w+)\}/g)].map(m => m[1]), words.split(' {town}')[0]])
        .toEqual([aim, [room], 'Find where the old ways under']);
    }
  });
  // "a ring of letters nobody here can read", over a mage's row to read it; "as the ring below has them", of one above.
  it('say of the flag\'s letters only what every company finds so', () => {
    expect(said('undercroft_flag')).not.toMatch(/nobody|cannot/);
    expect(said('flag_pressed')).not.toMatch(/below|above/);
    // Nor of the girl's bed what she takes away with her.
    expect(said('warren_scene')).not.toContain('doll');
  });
});
