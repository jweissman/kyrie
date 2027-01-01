import { Targeting } from './targeting';
import { LevelDrain } from './level-drain';
import { CharacterFacts } from './character-facts';
import { SpellModes } from './spell-modes';
import { WeaponMagic } from './weapon-magic';
import { Lasting, type Duration } from './lasting';
import { RuleConstants } from '../ports/rule-constants';
import type { Creature } from '../creature';
import type { ItemCatalog } from '../item-catalog';
import type { ArenaAbility } from 'kyr-lang';
import { Conditions } from '../ports/conditions';
import { AbilityIndex } from './ability-index';
import { Repertoire } from './repertoire';

// What an ability is outside a fight, read from its effects: one of two kinds a field takes (FieldUse, which casts
// them), and what a caster's first spells are weighed by (FirstHand).
export class OutsideFight {
  // Whether a spell is worth asking about for one at all. A spell of its caster's own body is laid on nobody else, so
  // it is said of those who know it; and whoever is outside the company is treated for what ails them, no act of the
  // world laying a ward on a stranger. Said of everyone, every ward and shape the rules took in was a fact of each of
  // seven hundred people: eighty thousand facts of a new life's world, where all the rest of it is some forty thousand.
  static wants(a: ArenaAbility, company: boolean, known: ReadonlySet<string>): boolean {
    return a.effects[0]?.target === 'self' ? known.has(a.id)
      : company || a.effects.some(e => e.kind === 'heal' || e.kind === 'remove' || e.kind === 'revive');
  }
  // Whether an ability would do anything for someone: heal a hurt, lift something they have, or lay on something
  // they have not, or renew it once half of it is spent (a lantern topped up before going down).
  // What would do them good: for the dead, only a raising (a healing does not mend the dead); for the living, a
  // healing where they are hurt, a cleansing of what they carry, a ward they have not got.
  static helps(a: ArenaAbility, c: Creature, catalog?: ItemCatalog): boolean {
    if (Targeting.positive(a.effects) && !Targeting.living(c.traits, catalog?.bodyOf(c.raceId)?.type)) { return false; }
    const body = a.effects.find(e => e.target === 'ally' && e.targetTrait === 'living' && e.targetHitDice?.min);
    if (body && (!Targeting.living(c.traits, catalog?.bodyOf(c.raceId)?.type)
      || CharacterFacts.given.hitDice({ raceId: c.raceId, level: LevelDrain.level(c) }) < body.targetHitDice!.min!)) {
      return false;
    }
    const held = c.state.conditions;
    if (held.some(s => s.id === RuleConstants.combat.ids.slain)) { return a.effects.some(e => e.kind === 'revive'); }
    return a.effects.some(e => (e.kind === 'heal' && c.state.hp < c.base.maxHp)
      || (e.kind === 'remove' && held.some(s => s.id === e.status))
      || (e.kind === 'apply' && (catalog && WeaponMagic.binds(e) ? WeaponMagic.useful(c, catalog, e.status)
        : !held.some(s => s.id === e.status && s.remaining * 2 > OutsideFight.turns(e.duration)))));
  }
  private static turns(duration: Duration): number { return Lasting.at(duration, Lasting.nominal); }
  // What an ability lays, and for how many turns: that of which half must be spent before it helps again (see helps).
  static lays(a: ArenaAbility): { status: string; turns: number }[] {
    return a.effects.flatMap(e => e.kind === 'apply' ? [{ status: e.status, turns: this.turns(e.duration) }] : []);
  }
  // A wand's spell must leave something behind. An encounter-only ward vanishes as the field act ends.
  static relief(item?: ArenaAbility): ArenaAbility | undefined {
    if (!item || item.effects.every(e => /enem/.test(e.target))) { return undefined; }
    const cast = item.effects.find(e => e.kind === 'cast');
    if (!cast) { return item; }
    const a = this.of(cast.ability);
    if (a?.effects.every(e => e.kind === 'apply' && Conditions.of(e.status)?.lifetime === 'encounter')) {
      return undefined;
    }
    return a;
  }
  static group(id: string): boolean {
    return !!this.of(id)?.effects.some(e => e.kind === 'apply' && e.group && (e.target === 'ally' || e.target === 'creature'));
  }
  // A healing, a cleansing, a lasting ward; or a raising of the dead as themselves (Raise Dead, Resurrection: not one
  // that raises them as something else, animate_dead's undead).
  static safe(id: string): boolean {
    const ability = OutsideFight.of(id);
    return !!ability && OutsideFight.mends(ability);
  }
  private static of(id: string): ArenaAbility | undefined {
    return AbilityIndex.find(SpellModes.field(Repertoire.given.abilities()), id);
  }
  private static mends(ability: ArenaAbility): boolean {
    if (Targeting.positive(ability.effects)) { return ability.effects[0]!.target === 'ally'; }
    return ability.effects.every(e => {
      if (e.kind === 'revive') { return e.target === 'dead ally' && !e.traits?.length; }
      if (e.save) { return false; }
      if (e.kind === 'remove' && e.dispel && e.target === 'creature') { return true; }
      if (e.target === 'self' && e.kind === 'apply') {
        const status = Conditions.of(e.status);
        if (status?.form && status.lifetime === 'persistent') { return true; }
        return ['extra_preparation', 'recalled_spell', 'quick_stride', 'veiled_face', 'thrown_voice'].includes(e.status);
      }
      if (e.target !== 'ally' && !(e.target === 'creature' && ability.spell?.willingAllies)) { return false; }
      return e.kind === 'heal' || e.kind === 'remove'
        || e.kind === 'apply' && Repertoire.given.statuses()[e.status]?.lifetime === 'persistent';
    });
  }
  // A spell that takes those it is cast at out of what they were doing (asleep, held), and nothing else: castable at a
  // band outside a fight (CF-03), where a blow-by-blow effect would end with the moment (see Items.use).
  static hostile(id: string): boolean {
    const ability = OutsideFight.of(id);
    return !!ability?.spell && !!ability.effects.length && ability.effects.every(e => e.kind === 'apply'
      // The field selects a band. Reserve permanent HP-limited effects for an explicit choice of victim.
      && !(e.targetHp && e.clock === 'until-removed') && /enem/.test(e.target)
      && !!Repertoire.given.statuses()[e.status] && Conditions.skips(e.status));
  }
}
