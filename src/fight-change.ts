import type { CombatEvent } from './model';
import { BlowRecords } from './blows/blow-record';

// What a fight changed in each who fought in it, read from its record alone (the battle's events, each blow and
// mending with what it left: OR-10181), never from a page's memory of how they stood: health as it began and as it is,
// all the harm taken and all the mending had. Whatever tells a fight's sum (its end, what it cost) is written from
// this, so that it cannot say "without a wound" of a company wounded in it, healed or not (impatient-presser-v3-1, P42:
// Tam bitten for 5 by the wolves, mended by his second wind).
export interface Changed { id: string; before: number; after: number; wounded: number; healed: number }
export class FightChange {
  // Each fighter named, by what the record holds of them; one the record never touches stood as they stand (now).
  static of(events: readonly CombatEvent[], now: readonly { id: string; hp: number }[]): Map<string, Changed> {
    const out = new Map<string, Changed>(now.map(f => [f.id, { id: f.id, before: f.hp, after: f.hp, wounded: 0,
      healed: 0 }]));
    const seen = new Set<string>();
    // Each blow and mending as the fight's record holds it (BlowRecords, OR-10210), the lines' own record.
    for (const r of BlowRecords.of(events)) {
      const c = out.get(r.whom);
      if (!c || r.before === undefined) { continue; }
      // As it began: what the first blow or mending found, before it fell.
      if (!seen.has(r.whom)) { seen.add(r.whom); c.before = r.before; }
      c.wounded += r.applied; c.healed += r.healed;
    }
    return out;
  }
  // Whether any of these was wounded in it, by its record.
  static wounded(events: readonly CombatEvent[], ids: Iterable<string>): boolean {
    const of = new Set(ids);
    return events.some(e => e.type === 'damage' && e.amount > 0 && of.has(e.target));
  }
  // What it cost one of the company, in words: how they stand now, and the harm taken and the mending had where any
  // was ("Tam 5 of 16, 19 taken, 10 mended"; "Wenna Hale down"; "Tam unhurt").
  static cost(c: Changed, f: { name: string; hp: number; maxHp: number; down?: boolean }): string {
    if (f.hp <= 0 || f.down) { return `${f.name} down`; }
    if (!c.wounded && !c.healed) { return f.hp < f.maxHp ? `${f.name} ${f.hp} of ${f.maxHp}` : `${f.name} unhurt`; }
    // Felled, and lifted after (a bout's yield, mercy): said, so that the sum adds up (careful-reader-v3-6, P76:
    // "Sibyl 1 of 12, 12 taken", her twelve all lost and one given back unsaid).
    const left = c.before - c.wounded + c.healed, rose = left <= 0 && f.hp > 0;
    return [`${f.name} ${f.hp} of ${f.maxHp}`, ...c.wounded ? [`${c.wounded} taken`] : [],
      ...c.healed ? [`${c.healed} mended`] : [], ...rose ? ['felled, and came round'] : []].join(', ');
  }
}
