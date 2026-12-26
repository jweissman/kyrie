import { describe, expect, it } from 'bun:test';
import { VirtueBorne } from '../../scripts/balance/virtue-borne';
import { Content } from '../../src/content';

// One virtue on real characters (OR-11941's first instance; asks/2026-12-26-virtue-tournament.md, DR-438): the same
// three conditions, knowing no calling, borne by a warrior and by a mage against their own twins, and the same fights
// read without them. The figures over levels and hundreds of fights are the script's (scripts/balance/virtue-borne.ts).
const read = (classId: string, borne: boolean) => VirtueBorne.read(classId, 1, borne, 12);
const readings = ['warrior', 'mage'].map(id => ({ id, plain: read(id, false), red: read(id, true) }));
describe('a red virtue borne by one of two twins', () => {
  it('is the only thing changed: without it neither has the better of the other', () => {
    for (const { id, plain } of readings) {
      expect([id, plain.won, plain.given - plain.taken, plain.loosed, plain.parries]).toEqual([id, 0.5, 0, 0, 0]);
    }
  });
  it('is let go in a warrior\'s blows and in a mage\'s spells alike, and leaves its bearer the less hurt', () => {
    for (const { id, plain, red } of readings) {
      expect([id, red.loosed > 0.5, red.given > plain.given, red.taken < plain.taken, red.won > plain.won])
        .toEqual([id, true, true, true, true]);
    }
    const spells = Object.keys(readings[1]!.red.acts).filter(id => Content.ability(id)?.spell);
    expect(spells.length).toBeGreaterThan(0);
  });
  it('turns blows for a warrior, whose twin has nothing else to strike with', () => {
    const { red } = readings[0]!;
    expect(red.parries).toBeGreaterThan(0.5);
    expect(red.parried).toBeLessThanOrEqual(VirtueBorne.parry * red.parries);
  });
});
