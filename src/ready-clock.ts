import type { CombatRole, Fighter, Moment, Readiness } from './model';

// A round is ten beats. At the ordinary pace each beat adds ten points; one hundred buys a turn. Remainders carry
// between rounds. The opening initiative roll seeds a fighter's meter; later rolls decide simultaneous arrivals.
export class ReadyClock {
  static readonly full = 100;
  static readonly beats = 10;
  private roundAt = -1;
  private meters = new Map<string, { start: number; rate: number; role: CombatRole }>();
  private slots: { id: string; at: number }[] = [];
  constructor(private readonly role: (fighter: Fighter) => CombatRole) {}
  private static rate(f: Fighter): number {
    return ReadyClock.beats + Math.min(ReadyClock.beats, Math.max(0, f.speed));
  }
  round(fighters: Fighter[], initiative: { id: string; roll: number }[], opening?: Moment) {
    this.roundAt++;
    const next = new Map<string, { start: number; rate: number; role: CombatRole }>();
    this.slots = [];
    for (const { id, roll } of initiative) {
      const f = fighters.find(fighter => fighter.id === id)!, last = this.meters.get(id);
      const first = opening && (f.team === 'fighters') === (opening === 'seen') ? ReadyClock.full : 0;
      const start = last ? (last.start + ReadyClock.beats * last.rate) % ReadyClock.full
        : Math.max(first, Math.min(ReadyClock.full - 1, Math.max(0, roll)));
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
