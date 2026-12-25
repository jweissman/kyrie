import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Canon } from '../../src/canon/canon';
import { Families, type FamilyMap } from '../../scripts/census/families';

// The families' map held to the catalog (the owner, 23 December, OR-9691: "the families' map over the catalogue (each
// spell's family or none, said)"; data/sources/families.json, read by scripts/census/families.ts with no world): every
// spell a rung names is a playable spell of that level, in one family; an empty rung gives its reason; levels rise
// to the summit; a family's other things are in the catalog. And a fault put into the map is seen.
const map = Families.read();
const broken = (change: (m: FamilyMap) => void): string[] => {
  const copy = structuredClone(map);
  change(copy);
  return Families.problems(copy);
};
describe('the families of spells', () => {
  it('name only playable spells, each at its level and in one family, their empty rungs said', () => {
    expect(Families.problems(map)).toEqual([]);
    expect(Object.keys(map)).toEqual(expect.arrayContaining(['lights', 'sound', 'oneiromancy']));
  });
  it('say each playable spell\'s family or none, and most stand in none', () => {
    const of = Families.of(map), counts = Families.counts(map);
    expect([of.get('sunsphere'), of.get('sleep'), of.get('magic_missile')]).toEqual(['lights', 'oneiromancy', undefined]);
    expect(counts.mapped + counts.none).toBe(counts.playable);
    expect(counts.none).toBeGreaterThan(counts.mapped);
  });
  it('read a ladder from its cantrip to its summit, a hole with its reason', () => {
    const lines = Families.ladder('sound', map.sound!);
    expect(lines[0]).toStartWith('Sound (sound): summit Wail of the Banshee; ');
    expect(lines.some(l => l.startsWith('  0  GAP The SRD\'s Ghost Sound') && l.endsWith('(spell:ghost-sound)'))).toBe(true);
    expect(lines).toEqual(expect.arrayContaining(['  4  Shout', '  8  Greater Shout']));
    expect(Families.ladder('oneiromancy', map.oneiromancy!)[0]).toContain('summit not written');
  });
  // Oneiromancy written down as the lights were (OR-9691: "its ladder from cantrip to Wish"): the page's table is the
  // map's ladder, a row a rung, in order, each at its level with its step and its spell's name; and it ends on Wish.
  it('hold oneiromancy\'s written ladder to the map, a row a rung from its cantrip to Wish', () => {
    const page = readFileSync('doc/design/oneiromancy-2026-12-25.md', 'utf8');
    const rows = page.split('\n').filter(l => /^\| \d \|/.test(l)).map(l => l.split('|').map(c => c.trim()));
    const rungs = map.oneiromancy!.rungs;
    expect(rows.map(r => [Number(r[1]), r[3]])).toEqual(rungs.map(r => [r.level, r.step!]));
    rungs.forEach((r, i) => { if (r.spell) { expect(rows[i]![2]).toContain(Canon.abilities[r.spell]!.name); } });
    expect([rows[0]![1], rows.at(-1)![1], rows.at(-1)![2]]).toEqual(['0', '9', 'Wish (the SRD\'s)']);
  });
  it('see a fault put in: a spell there is not, a wrong level, a spell twice, a hole unexplained, a ladder that falls', () => {
    expect(broken(m => { m.lights!.rungs[0]!.spell = 'no_such_light'; })).toEqual(['lights: no_such_light is no playable spell of the catalog']);
    expect(broken(m => { m.sound!.rungs[2]!.level = 0; })).toEqual(['sound: thunderclap is of level 1, not 0']);
    expect(broken(m => { m.dominion!.rungs[0] = { level: 0, spell: 'daze' }; })).toEqual(['dominion: daze stands in oneiromancy too']);
    expect(broken(m => { delete m.fire!.rungs[5]!.gap; })).toEqual(['fire: an empty rung at level 4 gives no reason']);
    expect(broken(m => { m.cures!.rungs.reverse(); }).some(p => p.includes('does not rise'))).toBe(true);
    expect(broken(m => { m.cures!.summit = 'cure'; })).toEqual(['cures: its last rung is not its summit']);
    expect(broken(m => { m.sound!.rungs[0]!.srd35 = 'spell:bellow'; })).toEqual(['sound: spell:bellow is not in the SRD\'s spells']);
    expect(broken(m => { m.oneiromancy!.also!.push({ kind: 'perk', id: 'no_such_perk' }); })).toEqual(['oneiromancy: no perk no_such_perk']);
    // A spell Kyr cannot run is no rung: Mind Reading, which the foresight ladder leaves a gap for.
    expect(broken(m => { m.foresight!.rungs[4] = { level: 3, spell: 'mind_reading' }; }))
      .toEqual(['foresight: mind_reading is no playable spell of the catalog']);
  });
});
