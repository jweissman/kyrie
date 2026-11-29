import { Content } from './content';
import { Effects } from './effects';
import type { Battle } from './battle';
import type { Fighter } from './model';
import { Parley } from './parley';

type ArenaAbility = Battle['repertoire'][number];

// Who and what a fight is fought with, found sound before it begins (Battle's own, kept apart from its loop).
export class BattleRoll {
  // The ability lists found sound, by their length then (see validate).
  private static readonly sound = new WeakMap<ArenaAbility[], number>();
  // And each ability found sound, whatever list it is in, where nothing of it turns on the list: one that teaches
  // another (learn) is sound only among abilities that hold the one it teaches, and is looked at in every list. A
  // company carrying anything to use up fought every fight, and every trial of a reckoning, with a list of its own,
  // and every ability of the catalog's four hundred had been looked at again for each (perf2, 29 November: two thirds
  // of a fight's making).
  private static readonly found = new WeakSet<ArenaAbility>();
  private static teaches(e: ArenaAbility['effects'][number]): boolean {
    return e.kind === 'learn' || ((e.kind === 'random' || e.kind === 'cycle') && e.effects.some(x => BattleRoll.teaches(x)));
  }
  static validate(fighters: Fighter[], abilities: ArenaAbility[]) {
    const ids = new Set(fighters.map(f => f.id));
    if (ids.size !== fighters.length || !ids.size) { throw new Error('Combatants need unique IDs'); }
    const abilityIds = abilities.map(a => a.id), known = new Set(abilityIds);
    if (known.size !== abilityIds.length) { throw new Error('Abilities need unique IDs'); }
    for (const f of fighters) {
      if (![f.hp, f.maxHp, f.speed, f.strength, f.mana, f.maxMana].every(n => Number.isSafeInteger(n) && n >= 0)
        || f.maxHp < 1 || f.hp > f.maxHp || f.mana > f.maxMana || !['fighters', 'goblins'].includes(f.team)
        || f.abilities.some(id => !known.has(id))) { throw new Error(`Invalid combatant ${f.id}`); }
      f.statuses.forEach(s => Effects.status(s.id));
    }
    // The catalog's abilities, never changed, are found sound once, not again for every fight (a forecast's trials
    // are a dozen fights: OR-114); a fight's own (what the company carries to use up) are looked at every time.
    if (BattleRoll.sound.get(abilities) === abilities.length) { return; }
    for (const ability of abilities) {
      if (BattleRoll.found.has(ability)) { continue; }
      // A power whose doing is the world's has none of its own, and is never a move here (Battle.usable).
      if (!ability.effects.length && ability.id !== 'wait' && ability.id !== Parley.id && !ability.world) {
        throw new Error(`Empty ability ${ability.id}`);
      }
      for (const n of [ability.cost ?? 0, ability.cooldown ?? 0]) {
        if (!Number.isSafeInteger(n) || n < 0) { throw new Error('Invalid ability cost/cooldown'); }
      }
      ability.effects.forEach(effect => Effects.validate(effect, abilityIds));
      if (!ability.effects.some(e => BattleRoll.teaches(e))) { BattleRoll.found.add(ability); }
    }
    if (abilities === Parley.worded(Content.abilities)) { BattleRoll.sound.set(abilities, abilities.length); }
  }
}
