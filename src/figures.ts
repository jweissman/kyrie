import type { ArenaAbility } from 'kyr-lang';
import { AbilityUse } from './ability-use';
import { Content } from './content';
import type { ConditionInstance } from './creature';
import type { EffectContext } from './effect-context';
import { Leanings } from './leanings';
import type { BattleState, Command, Fighter } from './model';
import { Conditions } from './ports/conditions';
import type { Dance } from './rules/catalog-schema';
import { Spellcasting } from './rules/spellcasting';
import { Targeting } from './rules/targeting';

// What an act would do to the figure of the one acting: begin one, go on with it, finish it, or break it; which figures
// it can then come to, by name (the one it finishes, alone); and in words for its row, whole and in few.
export interface Step { does: 'begins' | 'goes' | 'finishes' | 'breaks'; toward: string[]; said: string; brief: string;
  // What the line under its row says first, where a phone's holds some thirty letters: where it leads, or, of one that
  // finishes a figure its row names already, what that gives.
  leads: string;
  // Which kind of step it is (a blow, a guard), by its id; none for one that is no step, and lets the figure go.
  kind?: string }
interface Danced { held: ConditionInstance; dance: Dance }
type Falls = Pick<Command, 'target'>;
type Seen = Pick<BattleState, 'combatants'>;
// The steps danced, and which kinds of step can follow them, next and next but one.
interface Ahead { steps: readonly string[]; then: readonly ReadonlySet<string>[] }
// Fighting by figures (DR-538, OR-13402): a condition that dances (Condition.dance) makes each act of its holder's a
// step, and its steps so far are held with it (ConditionInstance.steps). This is the general form, which knows no
// figure by name; the sword-dancer's are data (data/catalog/conditions.json, sword_dance).
export class Figures {
  static of(f: Readonly<Fighter>): Danced | undefined {
    for (const held of f.statuses) {
      const dance = Conditions.of(held.id)?.dance;
      if (dance) { return { held, dance }; }
    }
  }
  // Which kind of step an act is, by what it does to a foe or to one's own side; none for one that does nothing (a turn
  // waited out) or leaves the fight. A cure that would burn the dead is no blow at a friend, nor at the living.
  static kind({ steps }: Dance, ability: ArenaAbility, foe: Readonly<Fighter> | undefined): string | undefined {
    if (!ability.effects.length || ability.effects.some(e => e.kind === 'flee')) { return; }
    const told = foe ? { ...ability, effects: ability.effects.filter(e => Targeting.eligible(e, foe)) } : ability;
    return steps.find(s => !s.does || (s.does !== 'harm' || foe) && Leanings.does(told, s.does, !foe))?.id;
  }
  private static foe({ combatants }: Seen, actor: Readonly<Fighter>, { target }: Falls): Fighter | undefined {
    return combatants.find(f => f.id === target && f.team !== actor.team);
  }
  // The figure so many steps make: the first all of whose kinds are among them, each as often as it is named.
  private static made({ figures }: Dance, steps: readonly string[]): Dance['figures'][number] | undefined {
    return figures.find(({ of }) => of.every(id => Figures.count(steps, id) >= Figures.count(of, id)));
  }
  private static count(steps: readonly string[], id: string): number { return steps.filter(x => x === id).length; }
  // The figures so many steps can still come to, each once, in the dance's own order.
  private static ends(dance: Dance, { steps, then }: Ahead): string[] {
    if (steps.length >= dance.length) { return [Figures.made(dance, steps)?.name ?? 'the figure']; }
    const [next = new Set<string>(), ...rest] = then;
    const all = [...next].filter(id => id !== steps.at(-1))
      .flatMap(id => Figures.ends(dance, { steps: [...steps, id], then: rest }));
    return dance.figures.map(f => f.name).filter(name => all.includes(name));
  }
  // Which kinds of step the one acting could do so many of its turns from now, this act done: what is resting then, or
  // spent, or wants a condition not held, is none of them, so that no row promises a figure that cannot be danced.
  private static ready(state: Seen, actor: Readonly<Fighter>, { dance, done, turns }:
    { dance: Dance; done: ArenaAbility; turns: number }): Set<string> {
    const foe = state.combatants.find(f => f.team !== actor.team && f.hp > 0);
    const weapon = actor.equipment.weapon.missile ? 'ranged' : 'melee';
    const spent = done.spell?.level ? Spellcasting.slotFor(actor, done) ?? -1 : -1;
    return new Set([...actor.abilities, weapon].flatMap(id => {
      const a = Content.ability(id), again = id === done.id && id !== weapon;
      const rests = again ? (done.cooldown ?? 0) + 1 : actor.cooldowns[id] ?? 0;
      if (!a || a.world || rests > turns || !Spellcasting.affordable(actor, a)
        || (a.spell?.level && (again || spent >= a.spell.level - 1) && Spellcasting.casts(actor, a) < 2)
        || (a.requires?.status && !actor.statuses.some(s => s.id === a.requires!.status))) { return []; }
      return Figures.kind(dance, a, a.effects.some(e => foe && ['enemy', 'enemies'].includes(e.target)
        && Targeting.eligible(e, foe)) ? foe : undefined) ?? [];
    }));
  }
  // What an act would do to the figure its actor is dancing; nothing, for one who dances none.
  static would(state: Seen, actor: Readonly<Fighter>, ability: ArenaAbility, at: Falls): Step | undefined {
    const danced = Figures.of(actor);
    if (!danced) { return; }
    const { held: { steps = [] }, dance } = danced, kind = Figures.kind(dance, ability, Figures.foe(state, actor, at));
    if (!kind && (!steps.length || ability.effects.some(e => e.kind === 'flee'))) { return; }
    const breaks = !kind || steps.at(-1) === kind, now = !kind ? [] : breaks ? [kind] : [...steps, kind];
    const then = Array.from({ length: kind ? dance.length - now.length : 0 }, (_, i) =>
      Figures.ready(state, actor, { dance, done: ability, turns: i + 1 }));
    const toward = kind ? Figures.ends(dance, { steps: now, then }) : [];
    return { toward, ...kind ? { kind } : {}, ...Figures.said({ breaks, now: now.length, dance, toward }) };
  }
  // The same for an act's row, by the first of those it could be aimed at.
  static row(state: Seen, actor: Readonly<Fighter>, { ability, commands }: { ability: ArenaAbility;
    commands: readonly Command[] }): { step?: Step } {
    const step = Figures.would(state, actor, ability, commands[0]!);
    return step ? { step } : {};
  }
  private static said({ breaks, now, dance, toward }: { breaks: boolean; now: number; dance: Dance; toward: string[] }):
    Omit<Step, 'toward'> {
    if (breaks) {
      return { does: 'breaks', said: 'breaks the figure', brief: 'breaks the figure', leads: 'breaks the figure' };
    }
    const ends = Figures.named(toward), one = toward.length < 2;
    if (now >= dance.length) {
      const gives = dance.figures.find(f => f.name === toward[0])?.brief;
      return { does: 'finishes', said: `finishes ${ends}${gives ? `: ${gives}` : ''}`, brief: `makes ${ends}`,
        leads: gives ?? `finishes ${ends}` };
    }
    const leads = toward.length === dance.figures.length ? 'to any of the figures' : `to ${ends}`;
    return now > 1 ? { does: 'goes', said: `toward ${ends}`, brief: one ? `toward ${ends}` : 'goes on', leads }
      : { does: 'begins', said: `begins ${ends}`, brief: one ? `begins ${ends}` : 'begins a figure', leads };
  }
  // "the Reaping, Lament or Homecoming": the article once, or the last of them would not be read on a phone.
  private static named(toward: readonly string[]): string {
    const names = toward.map((name, i) => i ? name.replace(/^the /, '') : name), last = names.pop();
    return !last ? 'no figure' : names.length ? `${names.join(', ')} or ${last}` : last;
  }
  // An act done: the step it was, and, where it finished a figure, what that gives, falling on whoever the act was
  // aimed at, or where that one is down or a friend, on the foe nearest falling; with none left standing it gives
  // nothing, the fight being won. A figure broken begins again from the step that broke it.
  static danced(actor: Fighter, ability: ArenaAbility, at: Falls, context: EffectContext): void {
    const danced = Figures.of(actor);
    if (!danced || actor.hp === 0) { return; }
    const { held, dance } = danced, foe = Figures.foe({ combatants: context.fighters }, actor, at);
    const kind = Figures.kind(dance, ability, foe);
    const had = held.steps ?? [], steps = !kind ? [] : had.at(-1) === kind ? [kind] : [...had, kind];
    const done = steps.length >= dance.length, made = done ? Figures.made(dance, steps) : undefined;
    actor.statuses = actor.statuses.map(s => s === held ? { ...s, steps: done ? [] : steps } : s);
    const foes = context.fighters.filter(f => f.team !== actor.team && f.hp > 0).sort((a, b) => a.hp - b.hp);
    const on = foes.find(f => f.id === at.target) ?? foes[0];
    if (made && on) { AbilityUse.follow(actor, made.gives, on, context); }
  }
}
