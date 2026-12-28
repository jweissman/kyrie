import { describe, expect, it } from 'bun:test';
import { ChoiceList } from '../../src/presentation/choice-list';
import { FightHand } from '../../src/frame/fight-hand';
import type { CombatScreen } from '../../src/presentation/screen-types';

// A dangerous fight offers a response that is no attack beside the blow (the economy review, OR-1391, OR-1431): where
// the fight is reckoned grave or deadly, its way out stands as a section of its own after the blow (the hand draws it
// as a row of its own), not behind "Defend, wait or withdraw"; a fight reckoned fair keeps it there.
const ability = (id: string, name: string) => ({ id, name, text: '', cost: 0, price: '', cooldown: 0, scope: '',
  rank: 0, targets: [] });
const screen = (danger: string, allies: { acting: boolean; hp: number; maxHp: number }[] = []) => ({ turn: 1, actor: 'a', actorName: 'Ilse', ours: true, outcome: null, round: 1,
  abilities: [ability('melee', 'Strike'), ability('flee', 'Withdraw'), ability('defend', 'Defend')], foes: [], allies,
  order: [], laws: [], log: [], exchanges: [], danger }) as unknown as CombatScreen;
describe('a fight\'s way out', () => {
  it('stands beside the blow where the fight is grave or deadly, and with Other where it is not', () => {
    for (const danger of ['grave', 'deadly']) {
      const sections = ChoiceList.combat(screen(danger));
      expect(sections.map(s => s.id).slice(0, 2)).toEqual(['strike', 'away']);
      expect(sections.find(s => s.id === 'other')!.choices.some(c => /flee/.test(c.id))).toBe(false);
    }
    const fair = ChoiceList.combat(screen('fair'));
    expect(fair.some(s => s.id === 'away')).toBe(false);
    expect(fair.find(s => s.id === 'other')!.choices.length).toBe(2);
  });
  // The presser's 2 of 15, in a fight that had been "one you would likely win": More…, More…, Other…, More other…, and
  // then Flee (impatient-presser-v3-10, P154 to P159; OR-13019).
  it('stands by itself for whoever has the turn at a quarter of their health or less, whatever the fight', () => {
    const at = (hp: number, acting = true) => ChoiceList.combat(screen('fair', [{ acting, hp, maxHp: 15 }]))
      .some(s => s.id === 'hurt');
    expect([at(2), at(3), at(4), at(2, false)]).toEqual([true, true, false, false]);
  });
  it('is then the first row past the moves of their own that would do most', () => {
    const hurt = screen('fair', [{ acting: true, hp: 2, maxHp: 15 }]);
    const own = ['cleave', 'rush', 'taunt', 'mend'].map(id => ability(id, id));
    const spells = ['ward', 'light'].map(id => ({ ...ability(id, id), spell: { level: 1 } }));
    const abilities = [...hurt.abilities, ...own, ...spells];
    const hand = FightHand.of(ChoiceList.combat({ ...hurt, abilities } as never));
    const [first, more] = [FightHand.top, FightHand.rest].map(l => hand.levels[l]?.[0]?.rows.map(r => r.id) ?? []);
    expect(first).not.toContain('ability:flee');
    expect(more![0]).toBe('ability:flee');
  });
});
