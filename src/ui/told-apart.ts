import type { BattleState, CombatEvent } from '../model';
import { Words } from '../presentation/words';

// Several of one name in one exchange, told apart in it (OR-10871; the impatient presser's run of 28 December, P54:
// "Tam uses Cleave on the bat, and it lands, for 11. The bat falls. The bat takes 10 slashing damage. The bat takes 9
// slashing damage. The bat takes 8 slashing damage." was four bats, and their four deaths one sentence). A band's
// fighter has no number of its own (the owner, 4 December: BandNames); within the one exchange the first told is "the
// bat", the next "a second bat" and then "the second bat", and the exchange after it begins again.
export class ToldApart {
  // The state as this exchange names its fighters, and the names it gave; the state itself where no name is shared.
  static of(events: readonly CombatEvent[], state: BattleState): { state: BattleState; names: string[] } {
    const fighters = [...state.combatants, ...state.departed ?? []], by = new Map(fighters.map(f => [f.id, f.name]));
    const seen = new Map<string, string[]>(), called = new Map<string, string>();
    for (const id of new Set(events.flatMap(e => this.among(e)))) {
      const name = by.get(id), rest = name && /^(?:the|an?|one(?= of)) (.+)$/i.exec(name)?.[1];
      if (!rest) { continue; }
      const same = [...seen.get(rest) ?? [], id], n = same.length;
      seen.set(rest, same);
      if (n > 1) { called.set(id, `the ${Words.ordinals[n - 1] ?? 'next'} ${rest}`); }
    }
    if (!called.size) { return { state, names: [] }; }
    return { state: { ...state, combatants: this.renamed(state.combatants, called),
      ...state.departed ? { departed: this.renamed(state.departed, called) } : {} }, names: [...called.values()] };
  }
  private static renamed<T extends { id: string; name: string }>(all: T[], called: ReadonlyMap<string, string>): T[] {
    return all.map(f => called.has(f.id) ? { ...f, name: called.get(f.id)! } : f);
  }
  // Each first told as one more of them: "a second bat", and "the second bat" after.
  static introduced(text: string, names: readonly string[]): string {
    return names.reduce((t, name) => {
      const rest = name.slice(4).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return t.replace(new RegExp(`\\bthe ${rest}\\b`, 'i'),
        m => `${m.startsWith('T') ? 'A' : 'a'}${/^the eigh/i.test(m) ? 'n' : ''}${m.slice(3)}`);
    }, text);
  }
  private static among(e: CombatEvent): string[] {
    if (e.type === 'initiative' || e.type === 'end') { return []; }
    return [...e.type === 'action' ? [e.command.actor, e.command.target] : [],
      'actor' in e ? e.actor : undefined, 'target' in e ? e.target : undefined].flatMap(id => id ? [id] : []);
  }
}
