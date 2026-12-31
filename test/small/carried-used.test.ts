import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { Tactics } from '../../src/tactics';
import type { Fighter } from '../../src/model';

// What the company carries, in a fight fought for it (OR-13803, OR-13804): a warrior with no second wind left,
// against a rat, with a draught or a wand of bless in the pack.
const fight = (kind: string, use: string, hurt = false) => {
  const w = new Content('w').character('warrior', 'w', 'fighters', 'human'), ability = `item-${kind}`;
  Object.assign(w, { stock: { [ability]: [kind] }, abilities: [...w.abilities.filter(a => a !== 'second_wind'), ability],
    abilitySources: { [ability]: { id: kind, kind: 'item', name: kind, use } } } satisfies Partial<Fighter>);
  if (hurt) { w.hp = Math.floor(w.maxHp / 3); }
  const rat = new Content('o').creature('rat', 'o', 'goblins', 1);
  const battle = new Battle({ id: 'bout', combatants: [w, rat], abilities: Content.abilities }, 'carried');
  while (battle.state.actor !== 'w' && !battle.state.outcome) { battle.step(battle.chosen()); }
  return battle;
};
const chosen = (battle: Battle) => Tactics.choose(battle.view, battle.plain(battle.legalCommands())).ability;

describe('what the company carries, in a fight fought for it', () => {
  it('leaves a draught in the pack until one of them is badly hurt, and then drinks it', () => {
    const heal = 'Heal (3d4+3) health to ally.';
    expect(chosen(fight('healing_potion', heal))).not.toBe('item-healing_potion');
    expect(chosen(fight('healing_potion', heal, true))).toBe('item-healing_potion');
  });
  it('keeps the herbs, which may be carried for somebody', () => {
    const battle = fight('herbs', 'Heal (1d6) health to ally.', true);
    expect(battle.plain(battle.legalCommands()).map(c => c.ability)).not.toContain('item-herbs');
  });
  it('leaves a wand to the player, and scores it as the spell it casts', () => {
    const battle = fight('wand_of_bless', 'Cast bless on self.', true), legal = battle.legalCommands();
    expect(battle.plain(legal).map(c => c.ability)).not.toContain('item-wand_of_bless');
    expect(Tactics.score(battle.view, legal.find(c => c.ability === 'item-wand_of_bless')!)).toBeGreaterThan(0);
  });
});
