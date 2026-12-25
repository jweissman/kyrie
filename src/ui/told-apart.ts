import type { BattleState, CombatEvent } from '../model';
import { Words } from '../presentation/words';

// Several of one name in one exchange, told apart in it (OR-10871; the impatient presser's run of 28 December, P54:
// "Tam uses Cleave on the bat, and it lands, for 11. The bat falls. The bat takes 10 slashing damage. The bat takes 9
// slashing damage. The bat takes 8 slashing damage." was four bats, and their four deaths one sentence). The telling
// neither numbers nor counts a band's fighters (the owner, 4 December: BandNames), so that none of its words is read
// against a card's "Bat 2": within the one exchange the first told is "the bat", every next "another bat", told of
// again "that bat", and the exchange after it begins again.
export class ToldApart {
  // The state as this exchange names its fighters, and the names it gave, each its place in the exchange until it is
  // read (said); the state itself where no name is shared.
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
  // The exchange's words with each of them as it is read. before: what was read of the exchange before these words.
  static said(text: string, names: readonly string[], before = ''): string {
    const kinds = Map.groupBy(names, n => n.replace(/^the \S+ /, ''));
    return [...kinds].reduce((t, [kind, own]) => this.kind(t, { kind, many: own.length > 1 }, before), text);
  }
  // One first told is "another bat"; the one told of last, "that bat"; one told of before that, "the other bat" of two,
  // and of more no more than another.
  private static kind(text: string, { kind, many }: { kind: string; many: boolean }, before: string): string {
    const each = new RegExp(`\\b(?:the|an?|one)(?: (${[...Words.ordinals, 'next'].join('|')}))? `
      + `${kind.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    const told = [...before.matchAll(each)].map(m => m[1]?.toLowerCase() ?? '');
    return text.replace(each, (words: string, which?: string) => {
      const one = which?.toLowerCase() ?? '', known = told.includes(one), last = told.at(-1) === one;
      told.push(one);
      if (!one) { return words; }
      const said = !known || (!last && many) ? 'another' : !last ? 'the other' : kind.startsWith('of ') ? 'that one' : 'that';
      return `${words.startsWith('T') ? Words.upper(said) : said} ${kind}`;
    });
  }
  private static among(e: CombatEvent): string[] {
    if (e.type === 'initiative' || e.type === 'end') { return []; }
    return [...e.type === 'action' ? [e.command.actor, e.command.target] : [],
      'actor' in e ? e.actor : undefined, 'target' in e ? e.target : undefined].flatMap(id => id ? [id] : []);
  }
}
