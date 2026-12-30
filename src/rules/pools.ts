import { Defenses } from './defenses';
import type { ConditionInstance } from '../creature';
import type { Values } from './draws';
import type { Expressions } from './expressions';
import type { Modifiers } from './modifiers';

// What stands between harm and its holder's hit points, told apart (OR-11181, DR-402), each a number that harm spends:
// - a barrier, in front of whoever put it up, where everyone sees it: a guard's (Defend), gone as its holder's turn
//   comes round (Battle.startTurn);
// - an absorption, against one kind of harm alone, which ends when it is full (the SRD's Protection From Energy);
// - temporary hit points, its holder's own, for as long as whoever gave them says (the SRD's).
// What takes some of every blow and is never used up is none of these (Defenses: resistance, reduction, immunity).
export type PoolKind = 'barrier' | 'absorption' | 'temporary';
// What each took of one harm.
export type Kept = Partial<Record<PoolKind, number>>;
// What stands before anyone's hit points that a client draws beside them; an absorption is the boon that lays it.
export interface Stands { barrier?: number; temporary?: number }
type Held = ConditionInstance[];
type Laid = Pick<ConditionInstance, 'barrier' | 'absorbs' | 'tempHp'>;

export class Pools {
  // The order a harm meets them, what its defenses turned already taken off it.
  static readonly order: readonly PoolKind[] = ['barrier', 'absorption', 'temporary'];
  // What a condition laid now holds, thrown by its giver's values; none of a kind it names none of.
  static laid(m: Modifiers, dice: Expressions | undefined, values: Values): Laid {
    if (!dice) { return {}; }
    const barrier = m.barrier ? dice.number(m.barrier, values) : 0;
    const tempHp = m.tempHp ? dice.number(m.tempHp, values) : 0;
    const absorbs = Object.entries(m.absorbs ?? {}).map(([to, text]) => [to, dice.number(text, values)] as const);
    return { ...barrier > 0 ? { barrier } : {}, ...tempHp > 0 ? { tempHp } : {},
      ...absorbs.length ? { absorbs: Object.fromEntries(absorbs) } : {} };
  }
  // What of it is drawn, for the fight's record of its laying.
  static drawn({ barrier, tempHp }: Laid): Stands | undefined {
    return barrier || tempHp ? { ...barrier ? { barrier } : {}, ...tempHp ? { temporary: tempHp } : {} } : undefined;
  }
  // What stands of a kind: of two, the better, never the two together (the SRD's rule for temporary hit points).
  static standing(statuses: Held, kind: PoolKind, type?: string): number {
    return statuses.reduce((n, s) => Math.max(n, this.of(s, kind, type)), 0);
  }
  // A harm of a kind meets them in order, and what each took of it. All of a kind run down together, so that the
  // lesser, where it lasts longer, is what is left of it when the better has gone.
  static take(statuses: Held, amount: number, type?: string, untyped = 0): Kept {
    const kept: Kept = {};
    let left = amount;
    for (const kind of this.order) {
      // A barrier meets the whole strike. An elemental ward can take only its matching share.
      const available = kind === 'absorption' ? Math.min(left, amount - untyped) : left;
      const took = Math.min(available, this.standing(statuses, kind, type));
      if (took <= 0) { continue; }
      for (const s of statuses) { this.spend(s, kind, took, type); }
      kept[kind] = took; left -= took;
    }
    return kept;
  }
  static total(kept: Kept): number { return this.order.reduce((n, kind) => n + (kept[kind] ?? 0), 0); }
  // Two harms' summed (BlowRecords: a blow and what came of it besides).
  static sum(all: readonly (Kept | undefined)[]): Kept {
    return Object.fromEntries(this.order.map(kind => [kind, all.reduce((n, k) => n + (k?.[kind] ?? 0), 0)] as const)
      .filter(([, n]) => n > 0));
  }
  // An absorption that has taken all it can: its condition ends with it.
  static full(s: ConditionInstance): boolean {
    return !!s.absorbs && Object.values(s.absorbs).every(n => n <= 0);
  }
  private static of(s: ConditionInstance, kind: PoolKind, type?: string): number {
    return (kind === 'barrier' ? s.barrier : kind === 'temporary' ? s.tempHp : type ? s.absorbs?.[Defenses.key(s.absorbs, type)] : 0) ?? 0;
  }
  private static spend(s: ConditionInstance, kind: PoolKind, took: number, type?: string): void {
    const left = this.of(s, kind, type) - took;
    if (left + took <= 0) { return; }
    if (kind === 'barrier') { s.barrier = Math.max(0, left); }
    else if (kind === 'temporary') { s.tempHp = Math.max(0, left); }
    else { s.absorbs![Defenses.key(s.absorbs, type!)] = Math.max(0, left); }
  }
}
