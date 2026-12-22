import { describe, expect, it } from 'bun:test';
import { AbilityUse } from '../../src/ability-use';
import { Content } from '../../src/content';
import { Effects } from '../../src/effects';
import { Expressions } from '../../src/rules/expressions';
import type { EffectContext } from '../../src/effect-context';

// Divine Power as the SRD has it (OR-10411; the owner, 28 December: "seems lopsided to me"): a fighter's base attack
// for the caster's level, +6 Strength, a temporary hit point a caster level, a round a level. Orsino's had laid Giant's
// Strength, Mammoth's Endurance (forty temporary hit points), Heroism and Archmage's Insight at once, and won a
// first-level cleric 94 even fights in 100.
class Power {
  static at(castingLevel: number) {
    const content = new Content(`divine-power:${castingLevel}`), who = content.character('cleric', 'c', 'fighters', 'human');
    const expressions = new Expressions(`divine-power:${castingLevel}`);
    const context: EffectContext = { actor: who, fighters: [who], turn: 1, events: [], content, abilities: [],
      retreat: false, location: null, expressions, free: true, resisting: new Map(), castingLevel };
    AbilityUse.perform(Content.abilities.find(a => a.id === 'divine_power')!, 'c', expressions, context);
    return who;
  }
}
describe('Divine Power', () => {
  it.each([[1, 1], [7, 2], [12, 3], [20, 5]])('at caster level %i, strikes as a fighter does, by %i more', (level, more) => {
    const who = Power.at(level), read = Effects.modifiers(who);
    expect(who.statuses.map(s => [s.id, s.remaining, s.tempHp])).toEqual([['divine_power', level, level]]);
    expect([read.toHit, read.attributes?.strength]).toEqual([more, 6]);
    expect([read.allRolls ?? 0, read.saveVersusAll ?? 0]).toEqual([0, 0]);
  });
});
