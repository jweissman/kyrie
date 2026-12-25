import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { KindDefenses } from '../../src/kind-defenses';
import { ChoiceList } from '../../src/presentation/choice-list';
import { Tactics } from '../../src/tactics';
import { CombatModel } from '../../src/ui/combat-model';
import type { EffectContext } from '../../src/effects';
import type { CombatEvent, Fighter } from '../../src/model';

// Electric harm is lightning, and thunder is sonic (OR-11410; the SRD's one electricity). The catalog's spells name
// their harm both ways (Shocking Grasp, Lightning Bolt and the storm's prayers deal `electric`; Spark and Electric Arc
// `lightning`), and every defense is keyed `lightning`: a blue dragon had taken a Lightning Bolt whole, and a water
// elemental, the worse for lightning, no more of a Shocking Grasp than a wolf. A kind of harm now meets a defense as
// the element the vocabulary says it is (data/catalog/vocabulary.json's elements), and the row says so beforehand.
const c = new Content('electric');
const context = {} as EffectContext;
const struck = (kind: string, type: string) =>
  KindDefenses.mitigate(c.creature(kind, 'b', 'goblins', 1), { amount: 10, bonus: 0, type }, context).amount;
const hardy = (f: Fighter): Fighter => ({ ...f, level: 1, hp: 300, maxHp: 300, abilities: ['wait'] });
const mage = (): Fighter => ({ ...c.character('mage', 'mage', 'fighters'), level: 1, hp: 300, maxHp: 300,
  abilities: ['shocking_grasp'], maxSlots: [1], slots: [1], prepared: [['shocking_grasp']], ready: [['shocking_grasp']] });
const fight = (kind: string, seed: string) => {
  const b = new Battle({ id: 'electric', combatants: [mage(), hardy(c.creature(kind, 'foe', 'goblins', 1))],
    abilities: Content.abilities }, seed, 200);
  for (let i = 0; i < 40 && b.state.actor !== 'mage'; i++) {
    b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
  }
  return b;
};
const shocks = (events: CombatEvent[]) => events.flatMap(e => e.type === 'damage' && e.damageType === 'electric' ? [e] : []);

describe('electric harm', () => {
  it('meets every defense as lightning does: doubled, tripled, quartered or whole, by the kind', () => {
    for (const kind of ['water_elemental', 'earth_elemental', 'air_elemental', 'dragon/blue_lineage', 'wolf']) {
      expect([kind, struck(kind, 'electric')]).toEqual([kind, struck(kind, 'lightning')]);
    }
    expect(['water_elemental', 'dragon/blue_lineage', 'wolf'].map(k => struck(k, 'electric'))).toEqual([20, 2, 10]);
  });
  it('and thunder as sonic does', () => {
    for (const kind of ['water_elemental', 'wolf']) { expect(struck(kind, 'thunder')).toBe(struck(kind, 'sonic')); }
    expect(struck('water_elemental', 'thunder')).toBeLessThan(10);
  });
  it('doubles a Shocking Grasp on a water elemental, which a wolf takes as rolled', () => {
    const landed = { water_elemental: 0, wolf: 0 };
    for (const kind of ['water_elemental', 'wolf'] as const) {
      for (const seed of 'abcdefghijklmnopqrstuvwx') {
        for (const e of shocks(fight(kind, seed).step({ actor: 'mage', ability: 'shocking_grasp', target: 'foe' }))) {
          expect([kind, e.amount]).toEqual([kind, e.rolled * (kind === 'wolf' ? 1 : 2)]);
          landed[kind]++;
        }
      }
    }
    expect(Math.min(landed.water_elemental, landed.wolf)).toBeGreaterThan(3);
  });
  it('is said on the spell\'s row before it is cast: the one it would hurt more', () => {
    const row = (kind: string) => JSON.stringify(ChoiceList.combat(CombatModel.build(fight(kind, 'a')))
      .find(s => s.id === 'spells'));
    expect(row('water_elemental')).toContain('vulnerable');
    expect(row('wolf')).not.toContain('vulnerable');
  });
  it('is weighed so by one who chooses for themselves: the grasp goes to the automaton, wherever it stands', () => {
    // The automatic controller read a foe's defenses by the harm's own name, and saw nothing in an electric spell
    // for one the worse for lightning: between a clay golem and an automaton it took whichever came first.
    for (const order of [['golem/clay', 'automaton'], ['automaton', 'golem/clay']]) {
      const foes = order.map((kind, i) => ({ ...hardy(c.creature(kind, 'ab'[i]!, 'goblins', 1)) }));
      const b = new Battle({ id: 'weighed', combatants: [mage(), ...foes], abilities: Content.abilities }, 'a', 200);
      for (let i = 0; i < 40 && b.state.actor !== 'mage'; i++) {
        b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
      }
      expect(Tactics.choose(b.state, b.plain(b.legalCommands())))
        .toMatchObject({ ability: 'shocking_grasp', target: 'ab'[order.indexOf('automaton')]! });
    }
  });
});
