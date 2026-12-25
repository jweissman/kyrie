import { describe, expect, it } from 'bun:test';
import { Canon } from '../../src/canon/canon';
import { HarmProbe } from '../support/harm-probe';

// Force takes hold of what a blade half passes through (the owner, 25 December: every kind of harm a critical use).
// The dead of mist (the banshee, the spirit, the wraith, and anything a spectral variation makes: Orsino's Ethereal
// Form) shrug off half of every blow, and were no worse for any harm but radiance; they take half again of force now,
// the SRD's vulnerability, by the one trait they share. A first-level mage's Magic Missile does more to the barrow's
// restless dead than their staff or their fist does, and more than it does to the dead that have bodies.
describe('the dead of mist, and force', () => {
  it('take half again of force, by the trait they share; the dead with bodies take it as it comes', () => {
    for (const mist of ['banshee', 'spirit', 'wraith', 'hound/spectral']) {
      expect([mist, HarmProbe.struck(mist, 'force')]).toEqual([mist, 15]);
      expect([mist, HarmProbe.struck(mist, 'slashing')]).toEqual([mist, 5]);
    }
    for (const bodied of ['zombie', 'ghoul', 'hound']) { expect([bodied, HarmProbe.struck(bodied, 'force')]).toEqual([bodied, 10]); }
    expect(Canon.traits.incorporeal!.source).toMatchObject({ orsino: 'trait:incorporeal', fidelity: 'adapted' });
    expect(Canon.conflicts).toEqual([]);
  });
  it('a first-level mage\'s Magic Missile out-damages their staff and their fist on the barrow\'s spirits', () => {
    for (const mist of ['spirit', 'banshee']) {
      const { spell, weapon, fist } = HarmProbe.compared('magic_missile', mist);
      expect(spell).toBeGreaterThan(weapon * 2);
      expect(weapon).toBeGreaterThan(fist);
      // And does more to mist than to a body: the same missiles, on the same seeds.
      expect(spell).toBeGreaterThan(HarmProbe.compared('magic_missile', 'zombie').spell * 1.25);
    }
  });
});
