import type { ItemCatalog } from '../item-catalog';
import type { Creature } from '../creature';
import type { Amount, ArenaAbility } from 'kyr-lang';
import { CombatProjection } from '../combat-projection';
import { Effects } from '../effects';
import { Fighting } from '../rules/fighting';
import { Spellcasting } from '../rules/spellcasting';
import { Repertoire } from '../rules/repertoire';
import { MechanicsText } from './mechanics-text';
import { SpellKinds } from './spell-kinds';
import { SpellLines } from './spell-lines';

// A member's fight in figures, at the head of their page (the owner, 9 December: "We need to frontload some clear
// battle damage stats; representative magical attacks/special abilities and _their_ battle stats"): what a blow does
// on an average roll, what it needs on the die, the armour, the hit points and who goes first; then their best in a
// fight, the weapon and up to two harms they can cast, each by its own figures. Worked out by the rules a fight reads
// (Fighting, Effects, SpellLines), never written beside them, so the page says what a fight will do.
export interface BattleLine {
  // The weapon's blow: its dice and kind ("1d8+2 slashing") and its average.
  blow: string; average: number;
  // What the die must show to land a blow on one unarmoured (armour class 10), and the member's own armour class.
  hits: number; armour: number;
  // The armour worn, by its name ("chain mail"), where any is: the caption under the armour class.
  worn?: string;
  hp: number; maxHp: number;
  // Added to the roll for who goes first.
  first: number;
  best: BestMove[];
}
export interface BestMove {
  name: string; kind: 'weapon' | 'spell' | 'ability';
  // What it does, as SpellLines says it, or the blow's dice.
  does: string;
  // Its harm on an average roll, where its dice say one.
  average?: number;
  // How many times it can be used before a rest, where it is counted.
  left?: number;
}

export class BattleLines {
  static of(catalog: ItemCatalog, c: Creature, f = CombatProjection.fighter(catalog, c, 'fighters')): BattleLine {
    const combatant = Effects.combatant(f), weapon = combatant.weapon;
    const missile = weapon.missile === true;
    const own = weapon.damageBonus ?? (weapon.lesser ? 0 : Math.max(0,
      Fighting.statMod(missile ? combatant.dexterity : combatant.strength)));
    const m = Effects.modifiers(f), extra = [m.bonusDamage, missile ? undefined : m.bonusMeleeDamage];
    const bonus = own + extra.reduce<number>((n, x) => n + (typeof x === 'number' ? x : 0), 0);
    const added = extra.filter(x => typeof x === 'string' && x.trim()).map(x => `+${String(x)}`).join('');
    // The weapon's own addition and the hand's are one ("1d6+4", never "1d6+2+2").
    const [, die, plus] = /^(.*?)(?:\+(\d+))?$/.exec(weapon.damage)!, more = bonus + Number(plus ?? 0);
    const dice = `${die!}${more > 0 ? `+${more}` : more < 0 ? `−${-more}` : ''}${added}`;
    const average = Math.max(1, this.average(dice));
    const blow = `${dice} ${weapon.type}`;
    const first = Fighting.statMod(Effects.scores(f).dexterity) + (m.initiative ?? 0);
    const worn = (c.state.inventory ?? []).find(i => i.equipped && catalog.find(i.definition)?.armor);
    return { ...worn ? { worn: catalog.get(worn.definition).name.toLowerCase() } : {},
      blow, average, hits: Math.max(2, Fighting.thac0(f.level) - 10 - Fighting.toHit(combatant)),
      armour: Fighting.armorClass(combatant), hp: c.state.hp, maxHp: f.maxHp, first,
      best: [{ name: weapon.name, kind: 'weapon', does: blow, average }, ...this.harms(c, average)],
    };
  }
  // Up to two harms the member can cast or use, the strongest first: what they know of spells and abilities that
  // deal damage, each by its line, its average, and how many are left before a rest.
  // An ability that also strikes a weapon blow (a backstab) is worth the blow besides its own dice.
  private static harms(c: Creature, blow: number): BestMove[] {
    const known = new Set([...c.base.abilities, ...Spellcasting.known(c)]);
    // What is ready, where spells are prepared at all: a life not yet prepared is told no count, not a false none.
    const ready = c.state.ready?.flat();
    return Repertoire.given.abilities().filter(a => known.has(a.id) && this.harmful(a))
      .map(a => ({ a, average: this.withBlow(a, this.harmOf(a), blow) }))
      .sort((x, y) => (y.average ?? 0) - (x.average ?? 0)).slice(0, 2)
      .map(({ a, average }): BestMove => ({ name: a.name, kind: a.spell ? 'spell' : 'ability', does: SpellLines.of(a),
        ...average ? { average } : {},
        ...ready && a.spell && a.spell.level > 0 ? { left: ready.filter(id => id === a.id).length } : {} }));
  }
  private static withBlow(a: ArenaAbility, own: number | undefined, blow: number): number | undefined {
    return own !== undefined && a.effects.some(e => e.kind === 'attack') ? own + blow : own;
  }
  // A cure, whose touch is harm to the undead alone, is no blow of theirs.
  private static harmful(a: ArenaAbility): boolean {
    return SpellKinds.of(a) !== 'heal' && a.effects.some(e => e.kind === 'damage');
  }
  private static harmOf(a: ArenaAbility): number | undefined {
    const first = a.effects.find(e => e.kind === 'damage') as { amount?: Amount } | undefined;
    if (!first?.amount) { return undefined; }
    // None where it grows with the caster's level (MechanicsText.scales: read from the amount, never from its words'
    // "per" and "to", OR-9547); else its dice alone, the words' range in brackets ("2d6 (2–12)") no part of them.
    if (MechanicsText.scales(first.amount)) { return undefined; }
    return this.average(MechanicsText.amount(first.amount, SpellLines.actor).replace(/ \([^()]*\)$/, '')) || undefined;
  }
  // A roll's average from its words: "2d6+1" is 8; "1d8+2+1d4" is 9.
  static average(dice: string): number {
    return [...dice.replace(/−/g, '-').matchAll(/([+-]?)\s*(\d+)(?:d(\d+))?/g)]
      .reduce((n, [, sign, a, d]) => n + (sign === '-' ? -1 : 1) * (d ? Number(a) * (Number(d) + 1) / 2 : Number(a)), 0);
  }
}
