import { expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { CombatModel } from '../../src/ui/combat-model';

// A spell's place says whom it would catch there, and the one who plays is "you" among them, as in every line of a
// fight ("Fog Cloud: the press: Marjory, Caelynn …", said to Marjory: a prince's warrior on s2, followed by the gold;
// OR-11682).
const c = new Content('area-you');
const fighters = [c.character('warrior', 'aud', 'fighters'), { ...c.character('mage', 'mage', 'fighters'), level: 7,
  dexterity: 40, abilities: ['fireball'], maxSlots: [0, 0, 1], slots: [0, 0, 1], prepared: [[], [], ['fireball']],
  ready: [[], [], ['fireball']] }, c.character('warrior', 'kin', 'goblins')];
it('a place aimed at names whom it catches there, and the one who plays as you', () => {
  const b = new Battle({ id: 'you', combatants: fighters, abilities: Content.abilities }, 'you', 50);
  b.you = 'aud';
  for (let i = 0; i < 20 && b.state.actor !== 'mage'; i++) {
    b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
  }
  const rows = CombatModel.build(b).abilities.find(a => a.id === 'fireball')!.targets.map(t => t.name);
  expect(rows.filter(r => r.startsWith('the press: '))).not.toEqual([]);
  expect(rows.filter(r => /\baud\b/i.test(r))).toEqual([]);
  expect(rows.some(r => /^the press: (.*, )?you\b/.test(r))).toBe(true);
});
