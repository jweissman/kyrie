import type { Choice, Section } from '../presentation/choice-list';
import { ChoiceIds } from '../presentation/choice-ids';
import { QuestionPages } from './question-pages';

// A fight's hand as the engine asks it (OR-8098, doc/design/menu-items.md rule 9: "every level of one (the hand, a kind
// of move, whom) is at most four, its More… counted, and is the engine's question, not the page's state"),
// worked out once from the fight's sections (ChoiceList.combat) for every client. It had been the page's own
// (FightMoves): the hand's first rows the blow, the words, every kind of move and the fight's pace, seven at most, and
// a kind's four moves with More… and Back beside them, six; Other a kind of the page's own making.
// levels: each level of the hand by its node ('hand' the first; 'more' what its More… holds; a kind of move by its
// section's id, 'other' the other ways of striking and defend, wait or withdraw), each a list of pages; a page's rows
// in the order drawn, at most four, More… among them; to: of a row that turns to another level (a kind, the first
// rows' More…), its node: any other More… turns to the next page of its own level (HandWalk).
// back: what the page is gone back from by, to the page before it (WayOut.hand); none for the hand's first rows and
// the threshold, for it is never a way out of the fight: Flee is a row. A row too only where the page has nothing else
// to press (DR-540).
export interface HandPage { title: string; rows: Choice[]; to: Record<string, string>; back?: Choice }
// opens: the level it is asked at first, where that is not the hand's first rows: the fight's threshold (OR-10899).
export interface Hand { levels: Record<string, HandPage[]>; opens?: string }
export class FightHand {
  static readonly room = 4;
  static readonly top = 'hand';
  static readonly rest = 'more';
  static readonly back: Choice = { id: 'hand:back', label: 'Back', tone: 'ability' };
  static readonly unaim: Choice = { id: 'hand:unaim', label: 'Not now', tone: 'ability' };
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
      this.kept(levels, kinds, all);
      return { levels };
    }
    // More than four: the first three, and More… the fourth, holding the rest, in pages of its own.
    // The way out of whoever stands a blow from falling is the first of the rest, one press past the moves of their own
    // that would do most (OR-13019).
    const first = all.slice(0, this.room - 1), after = all.slice(this.room - 1);
    const rest = [...hurt.filter(c => after.includes(c)), ...after.filter(c => !hurt.includes(c))];
    levels[this.top] = [{ title: '', rows: [...first, { id: this.more, label: 'More…', tone: 'ability' }],
      to: { ...this.within(turns, first), [this.more]: this.rest } }];
    levels[this.rest] = this.paged('More', rest, turns);
    this.kept(levels, kinds, all);
    return { levels };
  }
  // The levels of the kinds among the hand's rows.
  private static kept(levels: Record<string, HandPage[]>, kinds: { id: string; title: string; moves: Choice[] }[],
    rows: Choice[]) {
    for (const k of kinds) {
      if (rows.some(r => r.id === this.kindId(k.id))) { levels[k.id] = this.paged(k.title, k.moves); }
    }
  }
  // A level's pages: four rows on each, More… the fourth of a page that another follows. What it is gone back from by
  // is no row of it, but on a page with nothing on it to press, which keeps a row's room for it (DR-540).
  private static paged(title: string, rows: Choice[], turns: Record<string, string> = {}, first = this.back):
    HandPage[] {
    const cut = this.cut(rows);
    return cut.map((shown, n) => {
      const more = n < cut.length - 1, back = n ? this.back : first;
      return { title, back, to: this.within(turns, shown), rows: [...shown, ...more ? [{ id: this.more,
        label: ['More', ''].includes(title) ? 'More…' : `More ${title.toLowerCase()}…`, tone: 'ability' as const,
        note: `${n + 1} of ${cut.length}` }] : shown.every(c => c.disabled) ? [back] : []] };
    });
  }
  // Cut after the last that can be pressed, what cannot filling the room left on its page and no page of its own: a
  // mage out of spells had two pages of them, each leading only to the other (OR-14284). Where nothing can, one page
  // says why, its way back the fourth.
  private static cut(rows: Choice[]): Choice[][] {
    const open = rows.findLastIndex(c => !c.disabled) + 1;
    if (!open) { return rows.length ? [rows.slice(0, this.room - 1)] : []; }
    const cut = QuestionPages.counted(rows.slice(0, open), '').map(p => p.rows), last = cut.pop()!;
    return [...cut, [...last, ...rows.slice(open, open + this.room - last.length)]];
  }
  private static within(turns: Record<string, string>, rows: Choice[]): Record<string, string> {
    return Object.fromEntries(rows.flatMap(r => turns[r.id] ? [[r.id, turns[r.id]!]] : []));
  }
  // The moves of the fighter's own that can be used now, what would do most first (Choice.rank); none that does nothing
  // in a fight (idle).
  private static own(sections: Section[]): Choice[] {
    return ['abilities', 'spells', 'carried'].flatMap(id => this.moves(sections, [], id)).filter(m => !m.disabled && !m.idle)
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
  // had stood over Wenna's turn and Aled's, who have no such thing: careful-reader-v3-8, #61-#62; OR-10884), and while
  // it is one of the rows shown.
  static noted(gone: { move: Choice; turn: string } | undefined, turn: string, shown: readonly Choice[]):
    Choice | undefined {
    return gone?.turn === turn && shown.some(c => c.id === gone.move.id) ? gone.move : undefined;
  }
  // Whom a move can be aimed at, each the move done at them; none of one done at once.
  static whom(move: Choice): Choice[] {
    return (move.children ?? []).flatMap(c => ChoiceIds.folded(c) ? c.children ?? [] : [c]).filter(t => t.command);
  }
  // The same asked, a page at a time, in place of the page the move was chosen on: put aside by Not now, no row of it.
  static aimed(move: Choice): HandPage[] { return this.paged('', this.whom(move), {}, this.unaim); }
}
