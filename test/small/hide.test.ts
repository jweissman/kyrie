import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { Effects } from '../../src/effects';
import { Fighting } from '../../src/rules/fighting';
import type { Fighter } from '../../src/model';

// Natural armour, a hide (OR-2627): the SRD's natural armour at this scale, a lizardfolk's +5 halved to +2 as its
// attributes were (srd35-westernesse-v1). It stands beside worn armour; Barkskin, an enhancement of natural armour,
// never stands beside it, the better counting.
const c = new Content('hide');
const ac = (f: Fighter) => Fighting.armorClass(Effects.combatant(f));
const barked = (f: Fighter, amount?: number): Fighter => ({ ...f, statuses: [...f.statuses,
  { id: 'barkskin', remaining: 10, ...amount ? { amount } : {} }] });
// The same body, of another people: its hide and nothing else changed.
const as = (f: Fighter, raceId: string): Fighter => ({ ...f, raceId, equipment: { ...f.equipment, hide: 0 } });

describe('a hide', () => {
  it('makes a lizardfolk two harder to hit than the same body without it, worn armour beside it', () => {
    const lizard = c.character('warrior', 'l', 'fighters', 'lizardfolk');
    expect(lizard.equipment.hide).toBe(2);
    expect(lizard.equipment.armorAc).toBeGreaterThan(0);
    expect(ac(lizard)).toBe(ac(as(lizard, 'human')) - 2);
  });
  it('is all that is harder to hit in a lizardfolk: nothing of the halfling\'s, which gave its armour twice', () => {
    const [lizard, human, small] = ['lizardfolk', 'human', 'halfling'].map(p => c.character('warrior', 'l', 'fighters', p));
    expect([lizard!, small!].map(f => !!f.traits?.includes('nimble'))).toEqual([false, true]);
    const [ours, theirs] = [lizard!, human!].map(f => Effects.combatant(f));
    expect([Fighting.armorParts(ours!).effects, ours!.modifiers.evasion]).toEqual([0, theirs!.modifiers.evasion]);
  });
  it('takes Barkskin only where Barkskin is the better, never both', () => {
    const lizard = c.character('warrior', 'l', 'fighters', 'lizardfolk'), bare = as(lizard, 'human');
    // Barkskin's two is no better than the hide's two: nothing changes.
    expect(ac(barked(lizard))).toBe(ac(lizard));
    // On a body with no hide, it is two harder to hit, as before.
    expect(ac(barked(bare))).toBe(ac(bare) - 2);
    // Laid by a caster of the twelfth level (five), it is three better than the hide alone.
    expect(ac(barked(lizard, 3))).toBe(ac(lizard) - 3);
  });
  it('gives the unicorn its own hide, where it had borrowed a shell, as hard to hit as it was', () => {
    const unicorn = c.creature('unicorn', 'u', 'goblins', 4);
    expect([unicorn.equipment.armorAc, unicorn.equipment.hide]).toEqual([0, 4]);
    expect(ac(unicorn)).toBe(10 - 4 - Fighting.statMod(unicorn.dexterity));
  });
});
