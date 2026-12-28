import type { Choice } from '../presentation/choice-list';
import type { Leaf } from '../presentation/fold';
import { Emphasis } from '../presentation/emphasis';
import type { Projected } from '../presentation/attest';
import { type Question, type TalkAsked, TalkQuestion } from './talk-question';
import type { Told } from './menu-tree';
import { MenuTree } from './menu-tree';
import { PlaceQuestion } from './place-question';
import { ThreadViews as Views } from './thread-views';

// The Atlas's threads, read over one frame (the owner, 30 November: "the indicator threads should never lie or be
// broken — if there's a blue indicator on a lens, activating that lens should show a blue action, and the heuristic
// should promote those actions"; BRIEF §11, exit condition 2: true Atlas promises across representative and
// adversarial walks). The frame's menu is one tree, and every container's mark is the fold of what it opens; a breach
// is said by its kind, the row it is on, and what was drawn:
//   holds:     a container drawn in a colour that no row it opens bears (the thread lies): a talk's row over its
//              talk, Something else… or a kind of row over the page it turns to;
//   fold:      a row a container opens bears a colour its container is not drawn in (the thread is broken upward);
//   views:     one row drawn in different colours by two views of the one tree (the place's page, its leads, its rows,
//              within an opener, a lens, a reply, the talk's own page);
//   promotion: a container drawn in a colour that the page it opens shows only past its first page, a row of no
//              colour shown in its place (the heuristic chose apart from the marks); the answers to a question put to
//              the company are the page while it is open, and stand in no colour's place (TalkQuestion);
//   forecast:  a row coloured by what an act past it does, where the engine labels it no forecast (a witness not of
//              its own act, kept here, grounded as certain).
// Pure: it reads the frame's question, and asks the pages and talks it opens of the frame (MenuTree.question), never
// the world.
export type ThreadKind = 'holds' | 'fold' | 'views' | 'promotion' | 'forecast';
export interface ThreadBreach { kind: ThreadKind; row: string; said: string }
type Framed = Told & { question?: Question };

export class Threads {
  static readonly kinds: readonly ThreadKind[] = ['holds', 'fold', 'views', 'promotion', 'forecast'];
  // The colours a set of leaves is drawn in (the gradient's, the chief first): the aim's gold among them.
  static colours(leaves: readonly Leaf[] | undefined): string[] {
    const aspects = [...new Set((leaves ?? []).flatMap(l => l.witnesses.flatMap(w => w.aspects)))];
    return [...new Set(Emphasis.ranked(aspects, true).map(a => Emphasis.tones[a]!).filter(Boolean))];
  }
  static of(frame: Framed): ThreadBreach[] {
    const q = frame.question;
    if (!q?.place || !q.marks) { return []; }
    return [...this.views(q), ...this.talks(frame, q), ...this.pages(frame, q),
      ...this.forecasts(frame.leaf.glance, q)];
  }
  // Every view of the tree that marks a row, by its id: each must draw it alike.
  static views(q: Question): ThreadBreach[] {
    const marks = q.marks!, views = new Views();
    for (const [id, l] of Object.entries(q.place?.marks ?? {})) { if (!this.paging(id)) { views.put('place', id, l); } }
    for (const view of ['led', 'rows', 'within', 'replies'] as const) {
      for (const [id, l] of Object.entries(marks[view])) { views.put(view, id, l); }
    }
    for (const [lens, rows] of Object.entries(marks.lensed)) {
      for (const [id, l] of Object.entries(rows ?? {})) { views.put(`lensed.${lens}`, id, l); }
    }
    return views.breaches();
  }
  // A row that turns a page, or folds a kind of row: its mark is the fold of rows the place draws on other pages.
  private static paging(id: string): boolean {
    return [PlaceQuestion.more, PlaceQuestion.back, PlaceQuestion.person, PlaceQuestion.wayCame].includes(id)
      || id.startsWith('place:kind:') || id === 'talk:more';
  }
  // Each talk the place's page offers, opened: its colours against what the talk draws.
  private static talks(frame: Framed, q: Question): ThreadBreach[] {
    return q.place!.rows.flatMap(r => {
      const who = /^(.+)#talk$/.exec(r.id)?.[1];
      return who ? this.talk(frame, q, { row: r.id, who }) : [];
    });
  }
  private static talk(frame: Framed, q: Question, { row, who }: { row: string; who: string }): ThreadBreach[] {
    const drawn = this.colours(q.place!.marks[row]);
    const talk = MenuTree.question(frame, { kind: 'talk', with: who, page: 0, trading: false }).talk;
    if (!talk) { return drawn.length ? [{ kind: 'holds', row, said: `${drawn.join('+')}, and no talk` }] : []; }
    const views = new Views(), replies = q.marks!.replies;
    for (const x of talk.rows.filter(r => !this.paging(r.id) && r.id in replies)) {
      views.put('talk', x.id, talk.marks[x.id] ?? []);
      views.put('replies', x.id, replies[x.id]!);
    }
    const all = this.colours(this.said(talk).flatMap(c => replies[c.id] ?? []));
    return [...views.breaches(),
      ...this.opened({ row, drawn, page: talk.rows, marks: talk.marks, all,
        held: [talk.talk.leave, TalkQuestion.away, ...talk.answers].map(x => x.id) })];
  }
  // A container's colours against the page it opens: each on a row of its first page, or past it with no plain row
  // standing in its place; and every colour of what it holds on the container.
  private static opened(at: { row: string; drawn: string[]; page: Choice[]; marks: Record<string, Leaf[]>;
    held?: string[]; all: string[] }): ThreadBreach[] {
    const shown = at.page.filter(x => !this.paging(x.id)), out: ThreadBreach[] = [];
    const first = new Set(shown.flatMap(x => this.colours(at.marks[x.id])));
    const plain = shown.filter(x => x.command && !x.disabled && !at.held?.includes(x.id)
      && !this.colours(at.marks[x.id]).length).map(p => p.id);
    for (const c of at.drawn.filter(x => !first.has(x))) {
      if (!at.all.includes(c)) { out.push({ kind: 'holds', row: at.row, said: `${c}, and no row it opens is` }); }
      else if (plain.length) {
        out.push({ kind: 'promotion', row: at.row, said: `${c} past its first page, beside ${plain.join(', ')}` });
      }
    }
    const borne = new Set(at.drawn);
    for (const c of at.all.filter(x => !borne.has(x))) {
      out.push({ kind: 'fold', row: at.row, said: `${c} within, the row ${at.drawn.join('+') || 'plain'}` });
    }
    return out;
  }
  // Everything that can be said in a talk, on any of its pages.
  private static said(t: TalkAsked): Choice[] {
    return this.all([...t.answers, ...t.services, ...t.talk.replies]);
  }
  private static all(cs: readonly Choice[]): Choice[] {
    return cs.flatMap(c => [c, ...this.all(c.children ?? [])]);
  }
  // Each row or control of the place's page that turns to another page of it (a kind of row, Something else…, Back),
  // turned: its colours on that page, on a row or on what turns on from it.
  private static pages(frame: Framed, q: Question): ThreadBreach[] {
    return PlaceQuestion.drawn(q.place!).filter(r => this.paging(r.id) && r.command?.startsWith('focus:page:')).flatMap(r => {
      const n = Number(r.command!.slice('focus:page:'.length)), drawn = this.colours(q.place!.marks[r.id]);
      const next = MenuTree.question(frame, { kind: 'place', page: n }).place;
      const all = this.colours(next && PlaceQuestion.drawn(next).flatMap(x => next.marks[x.id] ?? []));
      return drawn.filter(c => !all.includes(c)).map(c => ({ kind: 'holds' as const, row: r.id,
        said: `${c}, and page ${n} draws it nowhere` }));
    });
  }
  // A row coloured by what is past it, where the engine grounds none of it as a forecast: a leaf's witness is of its
  // own act (by its id or its command), or kept toward somewhere (a step of a way), or grounded as less than certain.
  static forecasts(g: Projected | undefined, q: Question): ThreadBreach[] {
    const out: ThreadBreach[] = [], place = q.place!, scene = q.resting?.scene;
    const commands = new Map(this.all([...scene?.subjects.flatMap(x => x.choices) ?? [], ...scene?.near ?? [],
      ...scene?.far ?? [], ...scene?.you ?? [], ...q.resting?.choices ?? []]).map(c => [c.id, c.command]));
    for (const r of place.rows.filter(x => !this.paging(x.id))) {
      for (const l of place.marks[r.id] ?? []) {
        for (const w of l.witnesses) {
          if ([l.id, r.id, r.command, commands.get(l.id)].includes(w.id)) { continue; }
          const grounds = w.grounds ?? g?.grounds?.[w.id] ?? [];
          const certain = Emphasis.ranked(w.aspects, true).filter(a => w.reach[a] !== 'toward'
            && !grounds.some(x => x.aspect === a && x.signal !== 'immediate'));
          if (certain.length) { out.push({ kind: 'forecast', row: r.id, said: `${certain.join('+')} from ${w.id}` }); }
        }
      }
    }
    return out;
  }
  // The breaches by kind, counted.
  static counted(breaches: readonly ThreadBreach[]): Record<ThreadKind, number> {
    return Object.fromEntries(this.kinds.map(k => [k, breaches.filter(b => b.kind === k).length])) as
      Record<ThreadKind, number>;
  }
}
