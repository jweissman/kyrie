import { describe, expect, it } from 'bun:test';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { WeaknessCensus } from '../../scripts/census/weakness';

// Every kind of harm has a critical use (the owner, 25 December; scripts/census/weakness.ts): the kinds of harm no
// placed kind is the worse for, those no first dungeon holds a weak kind for, and the spells that out-damage their
// caster's plain weapon against no placed kind weak to them, each held where it stands or below (ratchets.json's
// weakness.bare, weakness.far, weakness.idle), and the census reads the bestiary as a fight would.
describe('the kinds of harm, each with a kind the worse for it', () => {
  const harm = WeaknessCensus.harm(), of = (type: string) => harm.find(h => h.type === type)!;
  const ids = (type: string) => of(type).weak.map(k => k.id);
  it('holds each count at what is kept or below', () => {
    const kept = Ratchets.group('weakness'), count = WeaknessCensus.count();
    for (const key of ['bare', 'far', 'idle'] as const) { expect([key, count[key] <= kept[key]!]).toEqual([key, true]); }
  });
  it('reads a kind as placed where a country dens it or a table names it, under its own id', () => {
    const kinds = WeaknessCensus.kinds(), by = new Map(kinds.map(k => [k.id, k]));
    // A habitat's; a first dungeon's table (the barrow's mourners); a table's alone (the singing halls' tuners).
    expect([by.has('wolf'), by.get('banshee')?.first, by.get('automaton')?.first]).toEqual([true, true, true]);
    // The balor now keeps the royal funeral in the Mint, beyond the first dungeon.
    expect(by.get('balor')?.first).toBe(false);
    expect(WeaknessCensus.named().get('balor')?.has('generation/deep/mint.json')).toBe(true);
    // An old name is the kind it means, once; a kind nothing places is not read.
    expect([by.has('great_rat'), by.has('rat/dire'), by.has('marilith')]).toEqual([false, true, false]);
  });
  it('reads what each is the worse for as the fight does, electric as lightning', () => {
    expect(ids('radiant')).toEqual(expect.arrayContaining(['banshee', 'mummy', 'zombie']));
    expect(ids('psychic')).toContain('mind_destroyer');
    expect(ids('fire')).toEqual(expect.arrayContaining(['mummy', 'revenant']));
    expect(harm.map(h => h.type)).toContain('lightning');
    expect(harm.map(h => h.type)).not.toContain('electric');
    expect(of('lightning').spells).toBeGreaterThan(10);
  });
  it('sets a spell beside the fist and the plain weapon, on the placed kind weak to it that it does most against', () => {
    const smite = WeaknessCensus.spells().find(s => s.id === 'smite')!;
    // The dead that blows half pass through, and radiance doubles on.
    expect(smite.best!.spell).toBe(smite.mean * 2);
    expect(smite.best!.weapon).toBeLessThan(smite.best!.spell);
    expect(WeaknessCensus.critical(smite)).toBe(true);
    // A spell of a blow's own harm, or of none, is not asked for a weak kind.
    expect(WeaknessCensus.spells().some(s => ['gust', 'disrupt_undead', 'siphon_life'].includes(s.id))).toBe(false);
  });
});
