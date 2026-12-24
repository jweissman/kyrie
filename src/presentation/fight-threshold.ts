import { Counted } from '../counted';
import { Words } from './words';
import type { CombatScreen } from './screen-types';

// The threshold a fight opens on (OR-10899; the owner, 28 December, DR-378: "Engage vs Flee", with "a simple
// description of the belligerent party as well as a listing of your characters as they would be seen in combat"): from
// the fight's beginning until one of the company has acted in it, who stands against them in one sentence. A fight gone
// on into from another in the same command has been acted in, and has none.
export class FightThreshold {
  static of(c: Pick<CombatScreen, 'ours' | 'outcome' | 'foes' | 'allies' | 'exchanges'>): { against: string } | undefined {
    if (!c.ours || c.outcome || this.acted(c)) { return undefined; }
    return { against: this.against(c.foes.filter(f => f.hp > 0 && !f.down).map(f => f.name)) };
  }
  // Whether one of the company has acted in the fight (FightPace offers it fought on from there).
  static acted(c: Pick<CombatScreen, 'allies' | 'exchanges'>): boolean {
    const ours = new Set(c.allies.map(a => a.id));
    return (c.exchanges ?? []).some(e => !!e.actor && ours.has(e.actor));
  }
  // "Three banshees stand against you.", "The hobgoblin chief and two hobgoblins stand against you."
  static against(names: readonly string[]): string {
    const count = new Map<string, number>();
    for (const n of names) { count.set(n, (count.get(n) ?? 0) + 1); }
    const said = [...count].map(([name, n]) => n > 1 ? Counted.many(n, name.replace(/^(the|a|an) /i, '')) : name);
    return `${Words.upper(Words.listed(said))} ${names.length > 1 ? 'stand' : 'stands'} against you.`;
  }
}
