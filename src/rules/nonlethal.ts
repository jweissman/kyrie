import type { Fighter } from '../model';

// Encounter damage tracked beside HP. Falling below the tally knocks a creature out
// even when a later weapon hit crosses the threshold.
export class Nonlethal {
  static out(f: Fighter): boolean { return (f.nonlethal ?? 0) > f.hp; }
  static change(f: Fighter, amount: number, treatment: { healing: boolean; type?: string; leaveOne: boolean }) {
    const before = f.nonlethal ?? 0;
    let applied = amount;
    if (treatment.healing) {
      applied = Math.min(amount, f.maxHp - f.hp);
      f.hp += applied;
      if (before) { f.nonlethal = Math.max(0, before - amount); }
    } else if (treatment.type === 'nonlethal') {
      f.nonlethal = before + amount;
    } else {
      applied = Math.min(amount, Math.max(0, f.hp - Number(treatment.leaveOne)));
      f.hp -= applied;
    }
    if (this.out(f)) { delete f.channel; }
    const left = f.nonlethal ?? 0;
    if (!left && before) { delete f.nonlethal; }
    return { amount: applied, hp: f.hp, ...(before || left ? { nonlethal: left } : {}) };
  }
  static state(hp: number, tally?: number): string {
    if (tally === undefined || hp <= 0) { return ''; }
    const state = tally > hp ? ', unconscious' : tally === hp ? ', staggered' : '';
    return ' (' + tally + ' nonlethal' + state + ')';
  }
}
