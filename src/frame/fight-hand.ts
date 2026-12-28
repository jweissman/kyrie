import type { Choice, Section } from '../presentation/choice-list';
import { ChoiceIds } from '../presentation/choice-ids';
import { Paging } from './paging';

// A fight's hand as the engine asks it (OR-8098, doc/design/menu-items.md rule 9: "every level of one (the hand, a kind
// of move, whom) is at most four, its Back and More… counted, and is the engine's question, not the page's state"),
// worked out once from the fight's sections (ChoiceList.combat) for every client. It had been the page's own
// (FightMoves): the hand's first rows the blow, the words, every kind of move and the fight's pace, seven at most, and
// a kind's four moves with More… and Back beside them, six; Other a kind of the page's own making.
// levels: each level of the hand by its node ('hand' the first; 'more' what its More… holds; a kind of move by its
// section's id, 'other' the other ways of striking and defend, wait or withdraw), each a list of pages; a page's rows
// in the order drawn, at most four, Back and More… among them; to: of a row that turns (a kind, More…, Back), the node
// it turns to (Back the level it came from; More… the same node, its next page).
export interface HandPage { title: string; rows: Choice[]; to: Record<string, string> }
// opens: the level it is asked at first, where that is not the hand's first rows: the fight's threshold (OR-10899).
export interface Hand { levels: Record<string, HandPage[]>; opens?: string }
export class FightHand {
  static readonly room = 4;
  static readonly top = 'hand';
  static readonly rest = 'more';
  static readonly back = 'hand:back';
  static readonly more = 'hand:more';
  static readonly threshold = 'threshold';
  static readonly engage = 'hand:engage';
  static readonly rounds = 'hand:rounds';
  // The kinds of move a hand opens, by section and as it says them.
  static readonly kinds: [string, string][] = [['abilities', 'Abilities'], ['spells', 'Spells'], ['carried', 'Items'],
    ['orders', 'Company orders'], ['other', 'Other']];
  static kindId(kind: string): string { return `hand:kind:${kind}`; }
  private static readonly arts = new Set(['abilities', 'spells'].map(k => FightHand.kindId(k)));
  // threshold: whether the fight stands at its threshold (CombatScreen.threshold), asked before the hand's first rows.
  static of(sections: Section[], threshold = false, timed = false): Hand {
    const hand = this.hand(sections, timed), at = threshold && this.opening(sections);
    return at ? { levels: { ...hand.levels, [this.threshold]: [at] }, opens: this.threshold } : hand;
  }
  // The hand as the engine asks it (Question.hand), else as it is worked out from the fight's sections: one hand for
  // every dress. The Spectrum had listed the raw kinds of move in its own order, so that the site's own page had no
  // Engage or Flee at the start, and no move of the fighter's own by its name (OR-11889; DR-005, DR-006).
  static asked(frame: { question?: { hand?: Hand }; combat?: { threshold?: unknown; time?: unknown } } | undefined,
    sections: Section[]): Hand {
    return frame?.question?.hand ?? this.of(sections, !!frame?.combat?.threshold, !!frame?.combat?.time);
  }
  // The fight's threshold (OR-10899, DR-378): Engage, which turns to the hand's first rows, and the way out; a call to
  // yield besides, where the foes themselves would hear one. None where there is no way out to choose.
  private static opening(sections: Section[]): HandPage | undefined {
    const flee = sections.flatMap(s => s.choices).find(c => c.id === 'ability:flee');
    const active = this.choices(sections, 'tempo')[0];
    const round = { id: this.rounds, label: 'Fight by rounds', tone: 'ability' as const };
    return flee && { title: '', rows: [{ id: this.engage, label: 'Engage', tone: 'ability' as const,
      ...active ? { command: active.command, ...active.note ? { about: active.note } : {} } : {} }, flee,
      ...this.choices(sections, 'words'), ...active ? [round] : []].slice(0, this.room),
    to: { [this.engage]: this.top, ...active ? { [this.rounds]: this.top } : {} } };
  }
  private static hand(sections: Section[], timed: boolean): Hand {
    const strike = this.choices(sections, 'strike'), levels: Record<string, HandPage[]> = {};
    // What is chosen of a fight that is over (a rehearsal has more than its one Go on), or of one left to run.
    const onward = ['onward', 'clock'].map(id => this.choices(sections, id)).find(rows => rows.length);
    const orders = this.choices(sections, 'orders');
    if (orders.length && !this.choices(sections, 'pace').length) {
      const flee = sections.flatMap(s => s.choices).filter(c => c.id === 'ability:flee');
      return { levels: { [this.top]: [{ title: 'Company orders', rows: [...orders, ...flee], to: {} }] } };
    }
    if (onward) { return { levels: { [this.top]: [{ title: '', rows: onward, to: {} }] } }; }
    // Each kind there is, its moves flat (a fold of "other abilities" opened in it, never a list in a list).
    // The fight fought on (FightPace.on), where it is offered, stands beside the blow, never under More…; the one
    // turn left to its fighter's own tactics is then among the other moves.
    const pace = this.choices(sections, 'pace'), on = pace.filter(c => c.id === 'fight:through');
    const turn = pace.filter(c => !on.includes(c));
    const kinds = this.kinds.flatMap(([id, title]) => {
      const moves = [...this.moves(sections, strike, id), ...id === 'other' && on.length ? turn : []];
      return moves.length ? [{ id, title, moves }] : [];
    });
    // The hand's first rows (OR-11154; the owner, 24 December: "Why is 'flee' ever ranked above abilities?"): the blow;
    // what answers a heavy blow gathered against the one acting (FightStakes), for that turn; the fighter's own moves
    // that would do most now, by name, one at the least; the way out of a fight that cannot be won so; the fight fought
    // on; then the rest: the abilities and spells not named already, the way out of a grave fight, and all else.
    const turns = Object.fromEntries(kinds.map(k => [this.kindId(k.id), k.id]));
    const answer = this.choices(sections, 'answer'), out = this.choices(sections, 'out');
    const named = this.own(sections).slice(0, Math.max(1, this.room - 2 - answer.length - out.length - on.length));
    const more = kinds.filter(k => k.moves.some(m => !named.includes(m))).map(k => ({ id: this.kindId(k.id),
      label: k.title, tone: 'ability' as const })), arts = more.filter(k => this.arts.has(k.id));
    const ordersFirst = more.filter(k => timed && k.id === this.kindId('orders'));
    const now = timed ? [...ordersFirst, ...out, ...on, ...named] : [...named, ...out, ...on];
    const later = more.filter(k => !arts.includes(k) && !ordersFirst.includes(k));
    const hurt = this.choices(sections, 'hurt');
    const all = [...strike.slice(0, 1), ...answer, ...now, ...arts, ...this.choices(sections, 'away'), ...hurt,
      ...later, ...this.choices(sections, 'words'), ...on.length ? [] : turn];
    if (all.length <= this.room) {
      levels[this.top] = [{ title: '', rows: all, to: turns }];
      this.kept(levels, kinds, this.top, all);
      return { levels };
    }
    // More than four: the first three, and More… the fourth, holding the rest (its own pages, Back counted).
    // The way out of whoever stands a blow from falling is the first of the rest, one press past the moves of their own
    // that would do most (OR-13019).
    const first = all.slice(0, this.room - 1), after = all.slice(this.room - 1);
    const rest = [...hurt.filter(c => after.includes(c)), ...after.filter(c => !hurt.includes(c))];
    levels[this.top] = [{ title: '', rows: [...first, { id: this.more, label: 'More…', tone: 'ability' }],
      to: { ...this.within(turns, first), [this.more]: this.rest } }];
    levels[this.rest] = this.paged('More', rest, this.within(turns, rest), this.top);
    this.kept(levels, kinds, this.top, first);
    this.kept(levels, kinds, this.rest, rest);
    return { levels };
  }
  // The levels of the kinds among some rows, each with its Back to the level they are on.
  private static kept(levels: Record<string, HandPage[]>, kinds: { id: string; title: string; moves: Choice[] }[],
    back: string, rows: Choice[]) {
    for (const k of kinds) {
      if (rows.some(r => r.id === this.kindId(k.id))) { levels[k.id] = this.paged(k.title, k.moves, {}, back); }
    }
  }
  // A level's pages: its rows, at most four with Back counted, More… the third where they do not fit.
  private static paged(title: string, rows: Choice[], turns: Record<string, string>, back: string): HandPage[] {
    const first = Paging.of(rows, this.room - 1, 0);
    return Array.from({ length: first.pages }, (_, n) => {
      const p = Paging.of(rows, this.room - 1, n), more = p.pages > 1;
      return { title, rows: [...p.shown, ...more ? [{ id: this.more, label: title === 'More' ? 'More…' : `More ${title.toLowerCase()}…`,
        tone: 'ability' as const, note: `${p.at + 1} of ${p.pages}` }] : [],
      { id: this.back, label: 'Back', tone: 'ability' as const }],
      to: { ...this.within(turns, p.shown), [this.back]: back } };
    });
  }
  private static within(turns: Record<string, string>, rows: Choice[]): Record<string, string> {
    return Object.fromEntries(rows.flatMap(r => turns[r.id] ? [[r.id, turns[r.id]!]] : []));
  }
  // The moves of the fighter's own that can be used now, what would do most first (Choice.rank).
  private static own(sections: Section[]): Choice[] {
    return ['abilities', 'spells', 'carried'].flatMap(id => this.moves(sections, [], id)).filter(m => !m.disabled)
      .sort((a, b) => (b.rank ?? 0) - (a.rank ?? 0));
  }
  private static choices(sections: Section[], id: string): Choice[] {
    return sections.find(s => s.id === id)?.choices ?? [];
  }
  // A kind's moves; Other is the other ways of striking (a bow besides the blade) and the rest (defend, withdraw).
  static moves(sections: Section[], strike: Choice[], id: string): Choice[] {
    const own = id === 'other' ? [...strike.slice(1), ...this.choices(sections, 'other')] : this.choices(sections, id);
    return own.flatMap(c => ChoiceIds.folded(c) ? c.children ?? [] : [c]);
  }
  // A level's page, the first where there is no such page.
  static page(hand: Hand, node: string, page: number): HandPage | undefined {
    const pages = hand.levels[node] ?? [];
    return pages.length ? pages[((page % pages.length) + pages.length) % pages.length] : undefined;
  }
  // The move whose help is said under the hand: the one last gone to, while the turn it was gone to in lasts (Ensnare's
  // had stood over Wenna's turn and Aled's, who have no such thing: careful-reader-v3-8, #61-#62; OR-10884).
  static noted(gone: { move: Choice; turn: string } | undefined, turn: string): Choice | undefined {
    return gone?.turn === turn ? gone.move : undefined;
  }
  // Whom a move is aimed at, a page of them: at most three and Not now, More… the third where they do not fit.
  static whom<T>(targets: T[], page: number): { shown: T[]; at: number; pages: number } {
    return Paging.of(targets, this.room - 1, page);
  }
}
