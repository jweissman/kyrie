import type { Battle } from '../battle';
import { Content } from '../content';
import { Effects } from '../effects';
import type { CombatEvent, Command, Fighter } from '../model';
import { Positions } from '../rules/positions';
import type { Came, Stands, Turn } from './dive-told';

// A fight of the dive, told to the page a turn at a time: who stands how, and what each turn did, in one line.
export class DiveTelling {
  // ones: what each of the foes is called; bears: what each of the four bears, by who they are; fell:
  // those of them who fell in a room before, and are told of still.
  constructor(private readonly ones: ReadonlyMap<string, string>, private readonly bears: ReadonlyMap<string, readonly string[]>,
    private readonly fell: readonly Stands[]) {}
  stands(battle: Battle): Stands[] {
    const all = battle.view.combatants as readonly Fighter[];
    return [...this.fell, ...all.map((f): Stands => {
      const before = all.find(o => o.id !== f.id && o.hp > 0 && f.hp > 0
        && o.statuses.some(s => s.by === f.id && Effects.status(s.id).guard))?.id;
      const ours = f.team === 'fighters';
      return { id: f.id, name: f.name, of: ours ? f.classId! : this.ones.get(f.id)!, ours, hp: Math.max(0, f.hp), most: f.maxHp,
        front: Positions.zone(f, all) === 'press', bears: this.bears.get(f.id) ?? [], ...before ? { before } : {} };
    })].sort((a, b) => DiveTelling.place(a) - DiveTelling.place(b));
  }
  // The four come first, and always in the one order.
  static readonly four = ['warrior', 'cleric', 'thief', 'mage'] as const;
  private static place({ ours, of }: Stands): number {
    return ours ? DiveTelling.four.findIndex(c => c === of) : DiveTelling.four.length;
  }
  // Some names, as they are said one after another.
  static list(all: readonly string[]): string {
    return all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)!}`;
  }
  // events: what the turn told of itself; nothing where it did nothing that is seen.
  turn(battle: Battle, { actor, ability, target }: Command, events: readonly CombatEvent[]): Turn | undefined {
    const came = this.came(events, actor), act = Content.ability(ability);
    const took = events.find(e => e.type === 'intercept' && e.target === target);
    const stood = took?.type === 'intercept' ? took.actor : undefined;
    const to = stood ?? (target === actor ? undefined : target);
    const acted = events.some(e => e.type === 'action');
    if (!acted && !came.length) { return undefined; }
    const how = act?.spell ? 'casts' : came.some(c => c.lost !== undefined || c.missed) ? 'strikes'
      : came.length ? 'casts' : 'guards';
    return { by: actor, ...to ? { at: to } : {}, ...stood ? { meant: target } : {}, how, came,
      ...DiveTelling.tells(battle, came) || stood ? { tells: true } : {},
      says: stood ? this.stood(battle, [actor, target, stood], came)
        : this.says(battle, { actor, ability, target }, came),
      stands: this.stands(battle) };
  }
  private came(events: readonly CombatEvent[], actor: string): Came[] {
    const out = new Map<string, Came>();
    for (const e of events) {
      const id = e.type === 'death' ? e.actor : 'target' in e ? e.target : undefined;
      if (!id) { continue; }
      const had = out.get(id) ?? { id }, more = DiveTelling.more(e, had, actor);
      if (more) { out.set(id, { ...had, ...more }); }
    }
    return [...out.values()];
  }
  // Whether what came of a turn is worth a line: somebody is down or mended, or has lost a third of all their life.
  private static tells(battle: Battle, came: readonly Came[]): boolean {
    return came.some(({ id, falls, mended, lost = 0 }) => !!falls || !!mended
      || lost * 3 >= battle.view.combatants.find(f => f.id === id)!.maxHp);
  }
  // What one thing told adds to what has come to somebody already.
  private static more(e: CombatEvent, { lost = 0, mended = 0, missed }: Came, actor: string):
    Partial<Came> | undefined {
    if (e.type === 'damage' && e.amount > 0) { return { lost: lost + e.amount }; }
    if (e.type === 'heal' && e.amount > 0) { return { mended: mended + e.amount }; }
    if (e.type === 'attack' && !e.success && e.actor === actor && !lost && !missed) { return { missed: true }; }
    return e.type === 'death' ? { falls: true } : undefined;
  }
  private name(battle: Battle, id: string): string {
    const f = battle.view.combatants.find(f => f.id === id)!;
    const one = this.ones.get(id) ?? '';
    return f.team === 'fighters' ? f.name : `${/^[aeiou]/.test(one) ? 'an' : 'a'} ${one}`;
  }
  // A blow that another took, standing before whoever it was meant for.
  private stood(battle: Battle, who: readonly [string, string, string], came: readonly Came[]): string {
    const [by, meant, took] = who.map(id => this.name(battle, id)), one = came.find(c => c.id === who[2]);
    return `${by!.charAt(0).toUpperCase()}${by!.slice(1)} goes for ${meant}. ${took} stands before them${DiveTelling.end(one)}.`;
  }
  private says(battle: Battle, { actor, ability, target }: Command, came: readonly Came[]): string {
    const who = this.name(battle, actor), at = this.name(battle, target);
    const said = Content.ability(ability)?.name ?? ability;
    const first = came.find(c => c.id === target) ?? came[0], self = actor === target;
    const does = ability === 'melee' || ability === 'ranged' ? `strikes ${at}`
      : self ? `${ability === 'defend' ? 'stands on guard' : `: ${said}`}` : `: ${said}, ${at}`;
    const line = `${who}${does.startsWith(':') ? '' : ' '}${does}`;
    return `${line.charAt(0).toUpperCase()}${line.slice(1)}${does.startsWith('strikes') && !first ? ', to no harm' : DiveTelling.end(first)}.`;
  }
  private static end(came?: Came): string {
    if (!came) { return ''; }
    const { lost, mended, missed, falls } = came;
    return `${lost ? `, ${lost}` : mended ? `, ${mended} mended` : missed ? ', and misses' : ''}${falls ? ' and down' : ''}`;
  }
}
