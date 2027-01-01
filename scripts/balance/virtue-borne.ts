import '../../src/boot/preload';
import type { Effect } from 'kyr-lang';
import { Battle } from '../../src/battle';
import { CombatProjection } from '../../src/combat-projection';
import { Content } from '../../src/content';
import type { ConditionInstance } from '../../src/creature';
import { ItemCatalog } from '../../src/item-catalog';
import type { CombatEvent, Fighter } from '../../src/model';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import { Pools } from '../../src/rules/pools';
import type { Condition } from '../../src/rules/catalog-schema';
import { Laboratory } from '../../src/virtues/laboratory';

// One virtue on real characters (OR-11941's first instance; asks/2026-12-26-virtue-tournament.md): a calling at a level
// against its own twin, by the game's own tactics, and then the same fights again with the virtue borne by the one of
// them and nothing else changed. What it gave, kept off and cost is read from the fights' own events.
// The virtue is a red one, force gathered and let go at once: its bearer's next harm is the heavier, whichever way that
// calling does harm (a warrior's blow, a mage's spell), and it turns a little of each of two blows; both come again
// every third round. It knows no calling: one condition renews the two others as it lapses (onExpire), and all three
// are today's rules but for the parry's count (LaidReduction.spentBy). What the rules made of it:
// - a blow that lands spends the gathered force (onAttackHit), and so does an offensive spell, harmful or not
//   (onOffensiveCasting); a technique that does harm with no blow has no such moment, and would not spend it;
// - a spell of several harms has it on each of them, since nothing is asked between one and the next;
// - the parry's amount is a number and cannot grow with its bearer, as the gathered force does.
//   bun scripts/balance/virtue-borne.ts [--of=warrior,mage] [--levels=1,5,9] [--fights=200]
export interface Reading {
  // The share won, with its spread; and a fight's means: harm given and taken, harm kept off by whatever guards (and by
  // the parry alone), blows parried, gathered harms let go, rounds to the end, slots spent, and acts of each kind.
  won: number; spread: number; given: number; taken: number; kept: number; parried: number; parries: number;
  loosed: number; rounds: number; slots: number; acts: Record<string, number>;
}
export class VirtueBorne {
  static readonly every = 3;
  static readonly parry = 3;
  static readonly force = '1d4 + #level';
  private static readonly blows = 2;
  private static lay(status: string, duration: number, amount?: number): Effect {
    return { kind: 'apply', status, duration, target: 'self',
      ...amount ? { amount: { kind: 'literal', value: amount } } : {} };
  }
  private static conditions(): Record<string, Condition> {
    const spent: Effect[] = [{ kind: 'remove', status: 'lab_gathered', target: 'self' }];
    const made = { lifetime: 'encounter' as const, source: { kyr: true as const } };
    return {
      lab_gathered: { ...made, name: 'Gathered', description: 'The next harm done is the heavier.',
        modifiers: { bonusDamage: this.force }, hooks: { onAttackHit: spent, onOffensiveCasting: spent } },
      lab_turning: { ...made, name: 'Turning', description: 'A little off each of two blows.',
        modifiers: { reduces: { amount: this.parry, spentBy: 'harm' } } },
      lab_red: { ...made, name: 'A Red Virtue', description: 'Force gathered, and let go at once.', modifiers: {},
        hooks: { onExpire: [this.lay('lab_gathered', 99), this.lay('lab_turning', 99, this.blows),
          this.lay('lab_red', this.every)] } },
    };
  }
  private static installed?: InstalledDomain;
  static within<T>(run: () => T): T {
    return Installed.within(this.installed ??= Laboratory.with('virtue-borne', this.conditions()), run);
  }
  // The virtue as a fight begins: gathered, its guard up, and its next renewing begun.
  static begun(): ConditionInstance[] {
    return [{ id: 'lab_gathered', remaining: 99 }, { id: 'lab_turning', remaining: 99, amount: this.blows },
      { id: 'lab_red', remaining: this.every }];
  }
  private static made(classId: string, level: number, seed: string,
    at: { id: string; team: Fighter['team'] }): Fighter {
    return CombatProjection.fighter(ItemCatalog.canon, new Content(`borne:${seed}`).createCreature(ItemCatalog.canon,
      at.id, { raceId: 'human', classId, level }, 'twin'), at.team);
  }
  // Twins fought to the end, one of them bearing the virtue or neither; each on either side as often.
  static fought(classId: string, level: number, borne: boolean, seed: number): { battle: Battle; was: Fighter } {
    const sides = seed % 2 ? ['goblins', 'fighters'] as const : ['fighters', 'goblins'] as const;
    const of = String(seed >> 1);
    const who = this.made(classId, level, of, { id: 'who', team: sides[0] });
    const twin = this.made(classId, level, of, { id: 'twin', team: sides[1] });
    if (borne) { who.statuses.push(...this.begun()); }
    const battle = new Battle({ id: 'borne', combatants: structuredClone(seed % 2 ? [twin, who] : [who, twin]),
      abilities: Content.abilities, rehearsed: true }, `borne:${of}`, 120);
    while (battle.offered.length) { battle.step(battle.chosen()); }
    return { battle, was: who };
  }
  private static tally(r: Reading, e: CombatEvent): void {
    if (e.type === 'initiative') { r.rounds++; }
    else if (e.type === 'remove' && e.detail === 'lab_gathered') { r.loosed++; }
    else if (e.type === 'action' && e.command.actor === 'who') {
      r.acts[e.command.ability] = (r.acts[e.command.ability] ?? 0) + 1;
    } else if (e.type === 'damage' && e.target === 'who') {
      const held = e.modifiers?.guarded?.find(g => g.defense === 'reduction')?.amount ?? 0;
      r.taken += e.amount; r.kept += held + Pools.total(e.modifiers?.kept ?? {});
      r.parried += held; r.parries += Number(held > 0);
    } else if (e.type === 'damage') { r.given += e.amount; }
  }
  private static slots({ slots = [] }: Fighter): number { return slots.reduce((n, x) => n + x, 0); }
  static read(classId: string, level: number, borne: boolean, fights: number): Reading {
    return this.within(() => {
      const r: Reading = { won: 0, spread: 0, given: 0, taken: 0, kept: 0, parried: 0, parries: 0, loosed: 0, rounds: 0,
        slots: 0, acts: {} };
      for (let seed = 0; seed < fights; seed++) {
        const { battle, was } = this.fought(classId, level, borne, seed), { outcome, combatants } = battle.view;
        r.won += outcome === was.team ? 1 : outcome === 'fighters' || outcome === 'goblins' ? 0 : 0.5;
        battle.record.forEach(e => { this.tally(r, e); });
        const now = combatants.find(f => f.id === 'who');
        r.slots += now ? this.slots(was) - this.slots(now) : 0;
      }
      for (const key of ['won', 'given', 'taken', 'kept', 'parried', 'parries', 'loosed', 'rounds', 'slots'] as const) {
        r[key] /= fights;
      }
      for (const id of Object.keys(r.acts)) { r.acts[id]! /= fights; }
      return { ...r, spread: 1.96 * Math.sqrt(r.won * (1 - r.won) / fights) };
    });
  }
  private static line(name: string, r: Reading): string {
    return `  ${name.padEnd(6)} won ${(100 * r.won).toFixed(0)} ±`
      + `${(100 * r.spread).toFixed(0)}, gave ${r.given.toFixed(1)}, took ${r.taken.toFixed(1)}, kept off `
      + `${r.kept.toFixed(1)} (parried ${r.parried.toFixed(1)} of ${r.parries.toFixed(1)} blows), let go `
      + `${r.loosed.toFixed(1)}, ${r.rounds.toFixed(1)} rounds, ${r.slots.toFixed(1)} slots; ${Object.entries(r.acts)
      .sort(([, a], [, b]) => b - a).slice(0, 5).map(([id, n]) => `${id} ${n.toFixed(1)}`).join(', ')}`;
  }
  static told(classId: string, level: number, fights: number): string {
    return [`${classId}, level ${level}, against its twin (${fights} fights)`,
      this.line('plain', this.read(classId, level, false, fights)),
      this.line('red', this.read(classId, level, true, fights))].join('\n');
  }
}

if (import.meta.main) {
  const said = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
  for (const classId of (said.of ?? 'warrior,mage').split(',')) {
    for (const level of (said.levels ?? '1,5,9').split(',').map(Number)) {
      console.log(VirtueBorne.told(classId, level, Number(said.fights ?? 200)));
    }
  }
}
