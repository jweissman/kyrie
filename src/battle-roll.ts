import { SpellAreas } from './spell-areas';
import { Fighting } from './rules/fighting';
import type { BattleDraws } from './battle-draws';
import type { Expressions } from './rules/expressions';
import { Content } from './content';
import { Effects } from './effects';
import type { Battle } from './battle';
import type { Fighter } from './model';
import { Spellcasting } from './rules/spellcasting';
import { BattleAbilities } from './battle-abilities';
import { Parley } from './parley';
import { AbilityIndex } from './rules/ability-index';

type ArenaAbility = Battle['repertoire'][number];

// Who and what a fight is fought with, found sound before it begins (Battle's own, kept apart from its loop).
export class BattleRoll {
  // made: its foes were made for it alone (a standing glass's, a dream's: CompanyMirror), and go by name in the order
  // (model.ts: initiative). A fight only reckoned is the fight itself, and says no more.
  static initiative(living: Fighter[], expressions: Expressions, draws: BattleDraws,
    { round, opening, made }: { round: number; opening: Battle['opening']; made?: boolean }) {
    const rolls = living.map((f): { id: string; roll: number; name?: string } => {
      const m = Effects.modifiers(f), dice = expressions.keyed(`${round}:${draws.of(f.id)}:i`);
      return { id: f.id, roll: Fighting.d20(() => dice.number('1d20'), m)
        + Fighting.statMod(Effects.scores(f).dexterity) + (m.initiative ?? 0), ...made && f.team === 'goblins' ? { name: f.name } : {} };
    });
    rolls.sort((a, b) => b.roll - a.roll);
    if (opening) {
      const ours = opening === 'seen' ? 1 : -1;
      const first = new Set(living.filter(f => f.team === 'fighters').map(f => f.id));
      rolls.sort((a, b) => (Number(first.has(b.id)) - Number(first.has(a.id))) * ours);
    }
    return rolls;
  }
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
  // A list's ids, made once for the list as long as it is (a list is never changed but by adding to it).
  private static readonly ids = new WeakMap<ArenaAbility[], { abilityIds: string[]; known: ReadonlySet<string> }>();
  private static ided(abilities: ArenaAbility[]): { abilityIds: string[]; known: ReadonlySet<string> } {
    let had = BattleRoll.ids.get(abilities);
    if (had?.abilityIds.length !== abilities.length) {
      const abilityIds = abilities.map(a => a.id);
      had = { abilityIds, known: new Set(abilityIds) };
      BattleRoll.ids.set(abilities, had);
    }
    return had;
  }
  static validate(fighters: readonly Fighter[], abilities: ArenaAbility[]) {
    const ids = new Set(fighters.map(f => f.id));
    if (ids.size !== fighters.length || !ids.size) { throw new Error('Combatants need unique IDs'); }
    const { abilityIds, known } = BattleRoll.ided(abilities);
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
    BattleRoll.sounded(abilities, abilityIds, BattleRoll.built ? BattleRoll.ours() : undefined);
    if (abilities === BattleAbilities.standard(Content.abilities) || AbilityIndex.of(abilities).shared) {
      BattleRoll.sound.set(abilities, abilities.length);
    }
  }
  // Whether the catalog's abilities were found sound as this engine was built (whole, asked by SiteBuild.engine, which
  // builds none where one is not): said by the page's worker alone (WorkerAbilities). Each of some four hundred had
  // been looked at by the first fight that a page reckons, between Play and the first press answered (OR-13225).
  static built = false;
  // Every ability of the catalog looked at, as the first fight of a process looks at them.
  static whole(): void {
    const ours = BattleAbilities.standard(Content.abilities);
    BattleRoll.sounded(ours, BattleRoll.ided(ours).abilityIds);
  }
  private static mine?: { of: ArenaAbility[]; set: ReadonlySet<ArenaAbility> };
  private static ours(): ReadonlySet<ArenaAbility> {
    const of = BattleAbilities.standard(Content.abilities);
    if (BattleRoll.mine?.of !== of) { BattleRoll.mine = { of, set: new Set(of) }; }
    return BattleRoll.mine.set;
  }
  // but: those found sound already, by whoever built this engine.
  private static sounded(abilities: ArenaAbility[], abilityIds: string[], but?: ReadonlySet<ArenaAbility>): void {
    for (const ability of abilities) {
      if (BattleRoll.found.has(ability) || but?.has(ability)) { continue; }
      // A power whose doing is the world's has none of its own, and is never a move here (Battle.usable).
      if (!ability.effects.length && !ability.world && !['wait', Parley.id, Spellcasting.maintain].includes(ability.id)) {
        throw new Error(`Empty ability ${ability.id}`);
      }
      for (const n of [ability.cost ?? 0, ability.cooldown ?? 0]) {
        if (!Number.isSafeInteger(n) || n < 0) { throw new Error('Invalid ability cost/cooldown'); }
      }
      SpellAreas.validate(ability);
      ability.effects.forEach(effect => Effects.validate(effect, abilityIds));
      if (!ability.effects.some(e => BattleRoll.teaches(e))) { BattleRoll.found.add(ability); }
    }
  }
}
