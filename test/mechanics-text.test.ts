import { describe, expect, it } from 'bun:test';
import { Content } from '../src/content';
import { MechanicsText } from '../src/presentation/mechanics-text';

const ability = (id: string) => Content.abilities.find(a => a.id === id)!;
const actor = { strength: 14, dexterity: 12, constitution: 12, intelligence: 10, wisdom: 15, charisma: 9, level: 3,
  bonusSpellDC: 0 };

describe('ability text comes from the typed mechanics', () => {
  it('states amounts, targets, saves, conditions and costs, specialized to the actor', () => {
    // A save is said by the quality the sheet says it rests on; what a condition does is said with it; when it can be
    // used again comes last (M16 read "one enemy gains bleeding", "(usable again in 1 turn)").
    expect(MechanicsText.full(ability('howl'))).toBe('Every enemy is frightened for 2 turns (a Wisdom save against 12 '
      + 'avoids it). Frightened: −2 to hit, −5 initiative, −1 to every roll, −2 to every save. Again after 3 turns.');
    expect(MechanicsText.ability(ability('second_wind'), actor).summary).toBe('Heal yourself for 1d10 + 3 (4–13).');
    expect(MechanicsText.full(ability('breathe_fire'), actor))
      .toBe('2d6 + 6 (8–18) fire damage to everyone between you and where it is aimed, friend or foe (a Constitution '
        + 'save against 18 halves it; may leave whoever it hurts burning: a Constitution save against 15 avoids it). Burning: takes 1d3 '
        + '(1–3) fire damage each turn. Again after 3 turns. 3 times a day, until a night\'s rest.');
    // A guard's barrier by its number for whoever stands behind it; how it grows, where no one is named (OR-11181).
    expect(MechanicsText.full(ability('defend'), { ...actor, level: 4, shield: 0 }))
      .toContain('Defending: 2 harder to hit, a guard that takes the first 6 harm.');
    expect(MechanicsText.condition('defending')).toBe('Defending: 2 harder to hit, a guard that takes the first 5 '
      + '(1 more every 4 levels, and what a shield is worth) harm.');
    expect(MechanicsText.condition('blessed')).toBe('Blessed: +1 to hit, +1 damage.');
  });
  it('explains the single save against a spell with several effects', () => {
    const spike = ability('plague_wave');
    const line = MechanicsText.ability(spike).summary;
    expect(line).toContain('one Fortitude save halves the damage and prevents the other effects');
    expect(line).not.toContain('if resisted');
    expect(MechanicsText.gist(spike)).toBe(line);
    expect(MechanicsText.full(ability('white_noon'))).toContain('one Reflex save halves both amounts');
    expect(MechanicsText.full(ability('shadowfire'))).toContain('one Magic save halves each amount');
  });
  it('states the conditions a damage type sets off', () => {
    expect(MechanicsText.full(ability('breathe_fire'))).toContain('may leave whoever it hurts burning: a Constitution save against 15 avoids it');
    expect(MechanicsText.full(ability('breathe_fire'))).toContain('Burning: takes 1d3 (1–3) fire damage each turn.');
  });
  it('never shows formula syntax for any catalog ability once an actor is known', () => {
    for (const a of Content.abilities) {
      const text = MechanicsText.full(a, actor);
      expect([a.id, text]).not.toEqual([a.id, expect.stringMatching(/#|statMod\(|bonusSpellDC/)]);
    }
  });
  // A thief's sheet, open at the first turn of a life, said Backstab's harm as "roll(ceil((level / 2)), 6) piercing"
  // (the sheets of 28 December, OR-10902), and its entry in the books the same.
  it('says the dice a roll comes to for whoever does it, and how they grow where no one is named', () => {
    expect(MechanicsText.full(ability('backstab'), actor)).toContain('2d6 (2–12) piercing damage to it');
    expect(MechanicsText.full(ability('backstab'), { ...actor, level: 1 })).toContain('1d6 (1–6) piercing damage');
    expect(MechanicsText.full(ability('backstab'))).toContain('1d6 per 2 levels (one at the first) piercing damage');
    const caster = { ...actor, castingLevel: 3, castingScore: 15 };
    for (const a of Content.abilities) {
      expect([a.id, MechanicsText.full(a, caster)])
        .not.toEqual([a.id, expect.stringMatching(/\b(roll|ceil|floor|min|max)\(/)]);
      // And its figures added up: a monk's kick had read "1d4 + 1 + 1".
      expect([a.id, MechanicsText.full(a, caster)])
        .not.toEqual([a.id, expect.stringMatching(/(^|[ (])\d+ \+ \d+\b(?!d)/)]);
      expect([a.id, MechanicsText.full(a)]).not.toEqual([a.id, expect.stringMatching(/\broll\(/)]);
    }
  });
  // Found by an independent review of the deployed game: Prepare Charge said what it gave, and not that the next turn
  // could be nothing but the charge, so the company found itself unable to guard or flee.
  it('says what a condition binds its holder to, as well as what it gives', () => {
    expect(MechanicsText.condition('preparing_to_charge'))
      .toBe('Preparing to Charge: +2 to hit, +2 damage; and the next turn can only be Charge, nothing else; '
        + 'and after an attack, it ends.');
    expect(MechanicsText.condition('taunted')).toBe('Taunted: whoever has it can strike at nobody but whoever gave it.');
  });
  // What a condition does that no figure said: the M16 sheet gave "Inspired: +2 to hit" without its hit points,
  // "Charmed" with nothing, and a braced spear without the blow it gives a charging enemy.
  it('says what a condition does beyond its figures: hit points, sides changed, answers to what an enemy does', () => {
    expect(MechanicsText.condition('inspired')).toBe('Inspired: +2 to hit, +1 to every save, 5 more hit points (spent first).');
    expect(MechanicsText.condition('charmed')).toBe('Charmed: fights for the other side.');
    expect(MechanicsText.condition('braced')).toContain('Braced: against an enemy who charges, 3d8 + 1 (4–25) piercing '
      + 'damage to that enemy');
    expect(MechanicsText.condition('riposte')).toContain('when a blow misses them, weapon attack against the attacker');
    expect(MechanicsText.condition('guarded')).toBe('Guarded: someone stands in front of them and takes the blows meant '
      + 'for them.');
    expect(MechanicsText.full(ability('set_spear'))).toMatch(/^You are braced for 2 turns\./);
    expect(ability('set_spear').name).toBe('Set Spear');
  });
  it('a blow sets off each condition once, under its own name, not again under an alias', () => {
    const smash = ability('smash').effects[0]!;
    expect(MechanicsText.triggered(smash).map(([id]) => id)).toEqual(['stun']);
  });
});
