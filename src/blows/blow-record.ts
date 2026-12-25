import type { CombatEvent } from '../model';
import { Pools, type Kept } from '../rules/pools';
import { BlowWeight } from './blow-weight';

type Harm = Extract<CombatEvent, { type: 'damage' | 'heal' }>;
type Attack = Extract<CombatEvent, { type: 'attack' }>;
// One blow, or one harm or mending that came of no blow, as the fight's record holds it (OR-10210): who struck whom,
// whether it landed, what was rolled and what the body took, its target's hit points before and after, what was
// mended, and whether it fell. Every line that tells a blow, a mending or a fall, and every sum of what a fight changed
// (FightChange), is rendered from these and nothing else, so that a line cannot say a number its record does not
// hold (impatient-presser-v3-2: a bite "for 3" read beside a miss of the same rat, the hit points unmoved between).
// at: its first event's place in the fight's events; harms: the places of the harm and mending it holds; before and
// after: where it touched its target's body (a miss touches none).
// kept: what each thing before the body took of it (a barrier, an absorption, temporary hit points: see Pools).
// told: the number its line says, the die's weight where it laid its target low (BlowWeight, BP-02), else applied.
export interface BlowRecord {
  at: number; by: string; whom: string; attack: boolean; landed: boolean; image?: true;
  rolled: number; applied: number; healed: number; before?: number; after?: number; fell: boolean; told: number;
  kind?: string; kept?: Kept; harms: number[];
}
export class BlowRecords {
  // The fight's record of its blows, in the order they fell: one per attack (its own harm, and plain harm that came
  // of it besides, folded in: a mark's hook), and one per harm or mending that came of no attack.
  static of(events: readonly CombatEvent[]): BlowRecord[] {
    const held = new Set<number>(), out: BlowRecord[] = [];
    events.forEach((e, i) => {
      if (e.type === 'attack') { out.push(this.attack(events, i, held)); }
    });
    events.forEach((e, i) => {
      if ((e.type === 'damage' || e.type === 'heal') && !held.has(i)) { out.push(this.harm([i], events, e)); }
    });
    return out.sort((x, y) => x.at - y.at);
  }
  // An attack and the harm it did: the first damage to its target after it, before the next attack or act, and plain
  // harm to the same target besides (a mark's hook: Hunter's Mark's prey takes 1d8 more of every attack), one number
  // (OR-9894); harm of a kind of its own (fire, a bleed) stays its own.
  private static attack(events: readonly CombatEvent[], i: number, held: Set<number>): BlowRecord {
    const a = events[i] as Attack;
    const next = events.findIndex((f, j) => j > i && (f.type === 'attack' || f.type === 'action'));
    const own = a.success ? events.slice(i + 1, next < 0 ? undefined : next).flatMap((d, k) =>
      d.type === 'damage' && d.target === a.target ? [i + 1 + k] : []) : [];
    const [first, ...rest] = own;
    const harms = first === undefined ? [] : [first, ...rest.filter(k => this.plain(events[k] as Harm)
      && (events[k] as Harm).amount > 0)];
    harms.forEach(k => held.add(k));
    const record: BlowRecord = harms.length ? this.harm(harms, events, events[harms[0]!] as Harm)
      : { at: i, by: a.actor, whom: a.target, attack: true, landed: false, rolled: 0, applied: 0, healed: 0,
        fell: false, told: 0, harms: [] };
    return { ...record, at: i, by: a.actor, attack: true, landed: a.success && !a.image,
      ...a.image ? { image: true as const } : {} };
  }
  // Harm or mending, its events summed: hit points before the first, after the last.
  private static harm(at: number[], events: readonly CombatEvent[], first: Harm): BlowRecord {
    const all = at.map(k => events[k] as Harm), last = all.at(-1)!, healing = first.type === 'heal';
    const applied = healing ? 0 : all.reduce((n, d) => n + d.amount, 0);
    const rolled = all.reduce((n, d) => n + d.rolled, 0), healed = healing ? first.amount : 0;
    const before = healing ? first.hp - first.amount : first.hp + first.amount;
    const fell = !healing && last.hp === 0 && applied > 0, kept = Pools.sum(all.map(d => d.modifiers?.kept));
    return { at: at[0]!, by: first.actor, whom: first.target, attack: false, landed: !healing, rolled, applied,
      healed, before, after: last.hp, fell, told: healing ? healed : BlowWeight.of({ amount: applied, rolled,
        hp: last.hp }), ...first.damageType ? { kind: first.damageType } : {},
      ...Pools.total(kept) ? { kept } : {}, harms: at };
  }
  // Harm told as no more than being hurt (no kind of its own, never a bleed, nothing turned aside whole).
  static plain(d: Harm): boolean {
    return d.modifiers?.resistance !== 1 && (!d.damageType || ['physical', 'true'].includes(d.damageType));
  }
}
