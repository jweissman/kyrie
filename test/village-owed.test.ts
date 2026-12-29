import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { HeroWords } from './support/hero-words';
import { TinyCrypt } from './support/tiny-crypt';
import type { Tiny } from './support/tiny';

// The beast of the crypt gone, whoever keeps the church asks what they owe for it, and what may be answered turns on
// who the hero is (the owner, 29 December, DR-550; OR-13533): two plain answers, and one of four opened by a word.
class Owed {
  // persona: her words; scores: her ability scores, which grade six more of them (Persona.faculty).
  static async asked(persona: Record<string, number>, scores: Record<string, number> = {}): Promise<Tiny> {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['warrior'], `${TinyCrypt.errand}
      Initially Assert established(v_crypt_quiet). Initially Assert knows(party, v_crypt_quiet).`, { beyond: ['care'], rolled: { strength: 11, dexterity: 11, constitution: 11,
        intelligence: 11, wisdom: 11, charisma: 11, ...scores } });
    HeroWords.give(t, 'Wren', persona);
    await t.play('To the green', 'To the church', '^Talk to Aiden');
    return t;
  }
  static answers(t: Tiny): string[] {
    return HeroWords.acts(t).map(a => a.label).filter(l => /^(Ask for|Say|Offer)/.test(l));
  }
  static coin(t: Tiny): number { return t.world.number(ModuleWriter.call('quantity', 'party', 'gold')); }
}
describe('what a good turn is worth', () => {
  it('is asked once the dead are quiet, with two plain answers for anybody', async () => {
    const t = await Owed.asked({});
    expect(HeroWords.own(t)).toEqual([]);
    expect(Owed.answers(t)).toEqual(['Ask for a light to go down with', 'Say you are paid already']);
  });
  it('is answered for who the hero is at one end of a word or the other', async () => {
    const said = async (...who: Parameters<typeof Owed.asked>) => HeroWords.own(await Owed.asked(...who));
    expect(await said({ faith: 6 })).toEqual(['Say the words over the dead [high faith]']);
    expect(await said({ guile: 1 })).toEqual(['Say that you would like paying [low guile]']);
    expect(await said({}, { strength: 18 })).toEqual(['Offer to carry the skulls back up [high brawn]']);
    expect(await said({}, { wisdom: 4 })).toEqual(['Say the choir was better below [low gravity]']);
  });
  it('pays whoever says outright that they would like it', async () => {
    const t = await Owed.asked({ guile: 1 }), had = Owed.coin(t);
    await t.play('^Say that you would like paying');
    expect(Owed.coin(t)).toBe(had + 9);
  });
});
