import type { ArenaAbility } from 'kyr-lang';
import type { CombatEvent, CombatRole, Command, Fighter, Moment, Readiness } from './model';

// A round is ten beats. At the ordinary pace each beat adds ten points; one hundred buys a turn. Remainders carry
// between rounds. The opening initiative roll seeds a fighter's meter; later rolls decide simultaneous arrivals.
export class ReadyClock {
  static readonly engage: ArenaAbility = { id: 'engage_time', name: 'Engage in active time', effects: [],
    description: 'Faster combatants act more often. Time waits for your command.' };
  // The choice to engage in it, as whoever acts now makes it.
  static engaging(actor: string): Command { return { actor, ability: this.engage.id, target: actor }; }
  static readonly full = 100;
  static readonly beats = 10;
  private roundAt = -1;
  private readonly owed = new Map<string, Set<string>>();
  gathered(foe: Fighter, company: Fighter[]): void {
    this.owed.set(foe.id, new Set(company.filter(f => f.team !== foe.team && f.hp > 0).map(f => f.id)));
  }
  called(id: string): void { for (const due of this.owed.values()) { due.delete(id); } }
  holds(f: Fighter, all: Fighter[]): boolean {
    const due = f.windup && this.owed.get(f.id);
    return !!due && all.some(x => x.hp > 0 && due.has(x.id));
  }
  // The turns still to come of a round, as they will be played: less those of the fallen, and of one holding a blow it
  // has gathered, or will gather in it (gathers), till each it was gathered before has had theirs (holds). Its slots
  // had been told with the rest: "Coming up: Aelric, The white crocodile, Aelric, You", and it did not act till after
  // you (impatient-presser-v3-8, P124; OR-12800). The first is whoever acts now.
  coming(order: readonly string[], all: readonly Fighter[], gathers: (f: Fighter) => boolean): string[] {
    const up = new Map(all.filter(f => f.hp > 0).map(f => [f.id, f])), done = new Set<string>();
    const owed = new Map([...this.owed].filter(([id]) => up.get(id)?.windup).map(([id, due]) => [id, new Set(due)]));
    return order.filter((id, i) => {
      const f = up.get(id), due = owed.get(id);
      if (i && (!f || (due && [...due].some(x => up.has(x))))) { return false; }
      for (const each of owed.values()) { each.delete(id); }
      if (f && !done.has(id) && !f.windup && gathers(f)) {
        owed.set(id, new Set([...up.values()].filter(x => x.team !== f.team).map(x => x.id)));
      } else { owed.delete(id); }
      done.add(id);
      return true;
    });
  }
  private meters = new Map<string, { start: number; rate: number; role: CombatRole }>();
  private slots: { id: string; at: number }[] = [];
  constructor(private readonly role: (fighter: Fighter) => CombatRole) {}
  private static rate(f: Fighter): number {
    return ReadyClock.beats + Math.min(ReadyClock.beats, Math.max(0, f.speed));
  }
  // Take up the fight at the command being offered. Blows already struck and resources spent stay spent.
  engage(fighters: Fighter[], events: readonly CombatEvent[], order: readonly string[], actor: string): string[] {
    const living = fighters.filter(f => f.hp > 0);
    const rolls = events.findLast(e => e.type === 'initiative')?.order ?? [];
    const starts = new Map(order.slice(0, order.indexOf(actor)).map(id => [id, 0]));
    starts.set(actor, ReadyClock.full);
    for (const f of living.filter(fighter => fighter.windup)) { this.gathered(f, living); }
    this.called(actor);
    return this.round(living, rolls.filter(r => living.some(f => f.id === r.id)), undefined, starts);
  }
  round(fighters: Fighter[], initiative: { id: string; roll: number }[], opening?: Moment,
    starts?: ReadonlyMap<string, number>) {
    this.roundAt++;
    const next = new Map<string, { start: number; rate: number; role: CombatRole }>();
    this.slots = [];
    for (const { id, roll } of initiative) {
      const f = fighters.find(fighter => fighter.id === id)!, last = this.meters.get(id);
      const first = opening && (f.team === 'fighters') === (opening === 'seen') ? ReadyClock.full : 0;
      const start = last ? (last.start + ReadyClock.beats * last.rate) % ReadyClock.full
        : starts?.get(id) ?? Math.max(first, Math.min(ReadyClock.full - 1, Math.max(0, roll)));
      // Speed is the body's quickness in the rules. Even the slowest gets its ordinary turn.
      const rate = ReadyClock.rate(f);
      next.set(id, { start, rate, role: this.role(f) });
      for (let cost = ReadyClock.full; cost <= start + rate * ReadyClock.beats; cost += ReadyClock.full) {
        this.slots.push({ id, at: Math.ceil((cost - start) / rate) });
      }
    }
    this.meters = next;
    this.slots.sort((a, b) => a.at - b.at);
    return this.slots.map(s => s.id);
  }
  read(cursor: number, fighters: Fighter[], ended: boolean): Readiness {
    const at = this.slots[cursor]?.at ?? 0, spent = new Map<string, number>();
    for (const slot of this.slots.slice(0, cursor + Number(ended))) {
      spent.set(slot.id, (spent.get(slot.id) ?? 0) + ReadyClock.full);
    }
    return { tick: Math.max(0, this.roundAt) * ReadyClock.beats + at, full: ReadyClock.full,
      fighters: fighters.map(f => {
        const m = this.meters.get(f.id);
        // A summoned or raised fighter enters the schedule at the next round boundary.
        const balance = m && f.hp > 0 ? m.start + m.rate * at - (spent.get(f.id) ?? 0) : 0;
        return { id: f.id, rate: m?.rate ?? ReadyClock.rate(f), role: m?.role ?? this.role(f),
          points: Math.min(ReadyClock.full, Math.max(0, balance)) };
      }) };
  }
}
