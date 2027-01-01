import type { Content } from './content';
import type { Expressions } from './rules/expressions';
import type { Area, ArenaAbility, Effect, Save } from 'kyr-lang';
import type { CombatEvent, Fighter } from './model';
import type { HookKey } from './rules/catalog-schema';
import type { Recovery } from './rules/daily-uses';

export interface EffectContext {
  source?: { id: string; kind: 'ability' | 'trap' | 'item' | 'shrine'; name?: string };
  actor?: Fighter; recipients?: Fighter[]; values?: Record<string, number>;
  // A nested cast from a scroll may use a fixed caster level below its reader's level.
  castingLevel?: number;
  // A stored spell has its own power. The bearer still chooses the target and receives credit.
  storedSpell?: boolean;
  // A fresh tally for a single natural routine. Two claws must hit the same victim.
  rend?: { actor: Fighter; hits: Map<string, number> };
  fighters: Fighter[]; turn: number; events: CombatEvent[];
  content: Content; abilities: string[]; retreat: boolean; location: string | null;
  // The seeded stream dice bonuses (bonusDamage "1d4") and temporary hit points are rolled from.
  expressions?: Expressions;
  // A blow sent back by a reflection, which is not reflected again.
  reflected?: boolean;
  // Runs a creature's status or item hooks (set by AbilityUse); hooking marks effects already inside a hook.
  hook?: (holder: Fighter, key: HookKey, subject: Fighter, context: EffectContext) => void;
  hooking?: boolean;
  // Whether what is being done is a spell, whose harm its caster's bonusSpellDamage adds to.
  spell?: boolean;
  // Whether half of the watch or more is gone by the time it is cast: what it lays on the world's clock is counted from
  // the next. A cleric's Light of ten minutes, cast as a watch ended, went out in the same breath (OR-13495).
  late?: boolean;
  spellProfile?: ArenaAbility['spell'];
  spellCastId?: string;
  // A single-target saving throw can redirect the whole spell before its first effect.
  spellSaves?: Map<Save, boolean>;
  advantage?: { face?: number };
  // The conditions what is being done lays on by itself (a venomous bite's poison): its harm's kind does not also
  // trigger them, so it has one chance to, not two (CB-14, the lead's ruling).
  applies?: ReadonlySet<string>;
  // What recovery this is, for what recharges only by night or by day (see DailyUses.restore).
  recovery?: Recovery;
  // The creatures an ability drew at random, drawn once for all its effects and its resist saves.
  drawn?: Fighter[];
  // Where an area is let loose, and its shape: whoever stands there is caught (see Positions).
  aim?: { area: Area; at: string; caught?: Fighter[] };
  areas?: import('./spell-areas').SpellAreas;
  // An ability another one casts (Orsino's cast effect) costs nothing.
  free?: boolean;
  // A spell that allows spell resistance being cast: whom it has got past, or not, checked once each (SpellResistance).
  resisting?: Map<string, boolean>;
  // A bout (Terms.yields): whoever falls in it is beaten, not saved against death (see Morale.yielded).
  bout?: boolean;
  // A heavy blow landing, gathered the turn before: whoever is braced for it turns it (HeavyBlow).
  gathered?: boolean;
  // Whoever asks says who stands where, and moves the shots and the struck by itself (a hall): no charm does (Shots).
  placed?: boolean;
  // Outside a fight (a hazard met, a shrine's touch, a thing used in the field): what lasts a fight does not begin.
  field?: boolean;
  // Whether a shield is harmed by the blows it turns (Shields; Breaking.inFights).
  wears?: true;
  // Runs a lapsing condition's effects (set by the battle, which knows how to resolve them).
  lapse?: (holder: Fighter, effects: Effect[], context: EffectContext) => void;
  // How the company would fare running now (set by the battle): sure, in the moment before a fight that came at it
  // closes; and how many times it has tried and been held, each surer than the last.
  sure?: boolean; tries?: number;
}
