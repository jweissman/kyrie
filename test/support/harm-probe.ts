import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { KindDefenses } from '../../src/kind-defenses';
import type { EffectContext } from '../../src/effects';
import type { Fighter } from '../../src/model';

// A kind of harm tried on a kind of creature without a world (the weak families' specs): what its defenses leave of a
// blow, and what a first-level caster's spell, weapon and bare fist each do to it over the same seeds.
export class HarmProbe {
  static readonly content = new Content('harm');
  static readonly seeds = 'abcdefghijklmnopqrstuvwx'.split('');
  // What ten of a kind of harm lands for on a kind.
  static struck(kind: string, type: string, amount = 10): number {
    const foe = this.content.creature(kind, 'foe', 'goblins', 1);
    return KindDefenses.mitigate(foe, { amount, bonus: 0, type }, {} as EffectContext).amount;
  }
  // A first-level caster with the one spell ready (a cantrip at will), their weapon in hand or none.
  static caster(calling: string, spell: string, unarmed = false): Fighter {
    const made = this.content.character(calling, 'caster', 'fighters');
    const level = Content.abilities.find(a => a.id === spell)!.spell!.level ?? 0;
    const fist = ItemCatalog.canon.definition('fist')!;
    const slots = level > 0 ? { maxSlots: [1], slots: [1], prepared: [[spell]], ready: [[spell]] }
      : { maxSlots: [], slots: [], prepared: [], ready: [] };
    return { ...made, level: 1, hp: 300, maxHp: 300, abilities: [spell], ...slots,
      equipment: unarmed ? { ...made.equipment, weapon: { id: 'fist', name: fist.name, ...fist.weapon! } }
        : made.equipment };
  }
  // The harm one act of the caster's does to one of the kind that only stands there, on a seed: nothing on a miss.
  static act(ability: string, kind: string, seed: string, caster: Fighter): number {
    const foe = { ...this.content.creature(kind, 'foe', 'goblins', 1), hp: 300, maxHp: 300, abilities: ['wait'] };
    const battle = new Battle({ id: 'harm', combatants: [caster, foe], abilities: Content.abilities }, seed, 200);
    for (let i = 0; i < 40 && battle.state.actor !== 'caster'; i++) {
      battle.step(battle.legalCommands().find(x => x.ability === 'wait') ?? battle.chosen());
    }
    return battle.step({ actor: 'caster', ability, target: 'foe' })
      .reduce((n, e) => n + (e.type === 'damage' && e.target === 'foe' ? e.amount : 0), 0);
  }
  // Over the same seeds, what the spell, the calling's weapon and a bare fist each did in all.
  static compared(spell: string, kind: string, calling = 'mage'): { spell: number; weapon: number; fist: number } {
    const total = (ability: string, caster: Fighter) =>
      this.seeds.reduce((n, seed) => n + this.act(ability, kind, seed, caster), 0);
    return { spell: total(spell, this.caster(calling, spell)), weapon: total('melee', this.caster(calling, spell)),
      fist: total('melee', this.caster(calling, spell, true)) };
  }
}
