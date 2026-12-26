import type { Fighter } from '../../src/arena';
import { Content } from '../../src/content';
import { AbilityUse } from '../../src/ability-use';
import type { EffectContext } from '../../src/effects';
import { Expressions } from '../../src/rules/expressions';

export const content = new Content('the last lesson');
export const lookup = (id: string) => Content.ability(id)!;
export const adept = (abilities: string[], level = 17): Fighter => {
  const slots = Array<number>(9).fill(2), known = slots.map(() => ['open', 'open']);
  return { ...content.character('mage', 'mage', 'fighters'), abilities, level, dexterity: 90, intelligence: 22,
    hp: 200, maxHp: 200, maxSlots: [...slots], slots, prepared: structuredClone(known), ready: known };
};
export const foe = (id = 'foe', wisdom = 1, constitution = 1): Fighter => ({
  ...content.character('warrior', id, 'goblins'), level: 1, hp: 300, maxHp: 300, wisdom, constitution,
  dexterity: 1, abilities: ['wait'] });
export const trial = (mage: Fighter, enemies: Fighter[], seed = 'hall') => {
  const context: EffectContext = { actor: mage, fighters: [mage, ...enemies], turn: 1, events: [],
    content, abilities: Content.abilities.map(a => a.id), retreat: false, location: null };
  const cast = (spell: string, target = 'mage') =>
    AbilityUse.perform(lookup(spell), target, new Expressions(seed), context);
  return { cast, context };
};
