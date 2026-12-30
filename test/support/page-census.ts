import { Lights } from '../../src/process';
import { RowDepths } from '../../src/frame/row-depths';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Frame } from '../../src/creation/protocol';
import type { Choice } from '../../src/presentation/choice-list';
import { Attending } from '../../src/presentation/attending';
import { ReaderApp, type AppState } from '../../web/reader/reader-app';
import { Stage } from '../../web/reader/stage/stage';
import { RowWords } from '../../web/reader/stage/row-words';
import { MenuTree } from '../../src/frame/menu-tree';
import { EndingPage } from '../../src/presentation/ending-page';
import { FightHand } from '../../src/frame/fight-hand';
import { FightMoves } from '../../web/reader/stage/fight-moves';

// Every page a player meets counted by its menu action items (doc/design/menu-items.md, OR-8098's census): the page
// drawn whole from the engine's frame as the page draws it (Stage.View, its stage chosen as the page chooses it), and
// in it everything pressable that is a menu action item: every button but a likeness (on the painting, act-glyph, or
// among the people lens's faces) and the rail's marks (rail-mark: a lens, the diamond, Yourself, the compass, the
// book), which change no world. A list the engine hints (rule 10: a shopkeeper's wares) is one item however many
// entries it holds (data-list-hint). Each page's kind, as its question asks it: the opening, the place at rest,
// Yourself's pages (the person lens's, OR-8658: never walked until 28 December, five items on some), a lens over it, a
// talk, a trade, a fight. Each page sums its items past four (rule 2), its phantoms (an item that is none of the
// question's rows: rule 1), its repeated intentions among the four at rest (rule 5) and whether it carries a list hint
// (rule 10). A counter's list is the one the rule is for (AGENTS.md: "long lists only where the engine hints one, as a
// store"), so a trade's is not summed: since a life begins in its town (DR-376) the walks trade ten times where they
// had four, and none the worse.
export type Kind = 'opening' | 'rest' | 'self' | 'lens' | 'talk' | 'trade' | 'fight';
export interface Item { id: string; label: string; list?: string }
export interface Page { kind: Kind; items: Item[]; over: number; phantoms: Item[]; repeats: string[]; list: boolean;
  // The repeats rule 5's own exception lets by (PageCensus.another).
  allowed?: string[] }
export interface Tally { pages: number; over: number; phantoms: number; repeats: number; lists: number; most: number;
  examples: string[]; allowed: string[] }
export class PageCensus {
  static readonly kinds: Kind[] = ['opening', 'rest', 'self', 'lens', 'talk', 'trade', 'fight'];
  // The page's own app over a frame, as the page holds it: the place's lenses closed unless one is asked open.
  static app(frame: Frame, patch: Partial<AppState> = {}): ReaderApp {
    const a = Object.create(ReaderApp.prototype) as ReaderApp & { props: unknown; state: AppState };
    a.props = { query: new URLSearchParams() };
    a.state = { phase: 'play', options: { size: 'usual', rolls: 'shown', render: 'painted' }, campaign: '', seed: '',
      party: [], editing: -1, view: 'here', cursor: 0, open: [], member: '', stage: '', error: '', help: false, frame,
      ...patch } as AppState;
    return a;
  }
  static html(frame: Frame, patch: Partial<AppState> = {}): string {
    const strict = RowWords.strict;
    RowWords.strict = false;
    try { return renderToStaticMarkup(createElement(Stage.View, { app: this.app(frame, patch) })); }
    finally { RowWords.strict = strict; }
  }
  static kind(frame: Frame): Kind {
    const q = frame.question;
    if (frame.combat) { return 'fight'; }
    if (q?.opening) { return 'opening'; }
    if (q?.talk) { return q.talk.trading ? 'trade' : 'talk'; }
    return 'rest';
  }
  // The menu action items of a page's markup, in the order drawn: each button but a likeness and the rail's marks; the
  // entries of a list one item, the list's.
  static items(html: string): Item[] {
    const out: Item[] = [], lists: string[] = [], depth: number[] = [];
    let level = 0;
    const voids = /^(img|br|hr|input|meta|link|source|area|wbr|col|embed|track|path|circle|rect|line|use)$/;
    for (const m of html.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>|<(\/?)([a-zA-Z0-9]+)([^>]*?)(\/?)>/g)) {
      if (m[0].startsWith('<button')) {
        const attrs = /^<button\b([^>]*)>/.exec(m[0])![1]!, cls = /class="([^"]*)"/.exec(attrs)?.[1] ?? '';
        // Nor a fight's log, the fight's own book (FightStage.LogMark: it reads what happened and does nothing in the
        // world), which the specification counts no menu action item ("a book").
        // Nor the × a talk is left by, the window's own mark in its corner, beside the game's (PageAway, DR-332:
        // "without needing a menu item").
        if (/\b(act-glyph|rail-mark|page-away)\b/.test(cls)
          || /data-action="(likeness|fight-log)/.test(attrs)) { continue; }
        const id = /data-act="([^"]*)"/.exec(attrs)?.[1] ?? /data-choice="([^"]*)"/.exec(attrs)?.[1]
          ?? `(${/data-action="([^"]*)"/.exec(attrs)?.[1] ?? cls})`;
        const label = PageCensus.plain(PageCensus.unescape(m[0].replace(/<[^>]+>/g, ' ')));
        const list = lists.at(-1);
        if (list && out.some(x => x.list === list)) { continue; }
        out.push({ id: PageCensus.unescape(id), label, ...list ? { list } : {} });
        continue;
      }
      const [, close, tag = '', attrs = '', self] = m;
      if (close) {
        level--;
        if (depth.at(-1) === level) { depth.pop(); lists.pop(); }
        continue;
      }
      if (self || voids.test(tag)) { continue; }
      const list = /\sdata-list-hint="([^"]*)"/.exec(attrs)?.[1];
      if (list) { lists.push(list); depth.push(level); }
      level++;
    }
    return out;
  }
  // The ids of the question's rows for the page's kind: an item is the engine's where it is one of them, or within
  // one (a list's entries, a fight's kinds of move and whom).
  static rows(frame: Frame): Set<string> {
    return new Set(this.choices(frame).flatMap(c => [c.id, c.command ?? '']).filter(Boolean));
  }
  static choices(frame: Frame): Choice[] {
    const q = frame.question;
    // A fight's kinds of move (its sections) are the engine's too, each a level of its question (rule 9).
    // The end of a life is the engine's page (EndingPage, OR-2416), its rows the engine's, whatever else is asked.
    if (!frame.combat && !frame.screen.running) { return EndingPage.of(frame).rows.map(r => ({ id: r.id, label: r.label, tone: 'company' })); }
    // A fight's hand is the engine's at every level (Question.hand: FightHand, rule 9), its kinds and More… among its
    // rows; whom each move is aimed at, within its move.
    return frame.combat ? [...Attending.all([...q?.fight?.choices ?? [], ...Object.values(q?.hand?.levels ?? {})
      .flatMap(ps => ps.flatMap(p => p.rows))])]
      : q?.opening ? q.opening.rows : q?.talk ? Attending.all(q.talk.rows)
        : [...q?.place?.rows ?? [], ...q?.place?.controls ?? []];
  }
  // Whether an item is one of the question's rows: by its act (data-act), or, where the page draws a row of the
  // question by a control of its own (Trade, a talk's More…, Back from trading: data-action), by its words.
  static engine(frame: Frame, i: Item): boolean {
    if (this.rows(frame).has(i.id)) { return true; }
    const said = (words: string) => i.label.startsWith(PageCensus.plain(words));
    if (this.choices(frame).some(c => !!c.label.trim() && said(c.label))) { return true; }
    // Or a row drawn by its intent, the engine's words for its line where its title would not hold one (RowDepth.line,
    // OR-8558): one of the question's rows still, never a phantom.
    return [...RowDepths.of(frame.question).values()].some(d => d.intent !== d.title && said(d.intent));
  }
  private static plain(s: string): string { return s.replace(/[\u2018\u2019]/g, '\'').replace(/\s+/g, ' ').trim(); }
  // What a row means to do (rule 5), as the census reads it: its act's operator, so that lighting a torch and a candle
  // are one intention; a way, a person talked with or asked to come, a page turned, each its own (the places lens
  // and the people lens hold them all, and two ways to two places are two things to do).
  // A thing's own change (change_thing: reading a tablet, shouldering a trapdoor) is its own as well; lighting is one
  // intention whatever is lit and by what (rule 5's own example: a candle, a torch or the Light spell).
  static intention(c: Pick<Choice, 'id' | 'command'>): string {
    const cmd = c.command ?? c.id, op = /^([a-z_:]+?)\(/.exec(cmd)?.[1];
    const spell = op === 'field_spell' ? /^field_spell\([^,]+,([^,]+),/.exec(cmd)?.[1] : undefined;
    if ((op && /^light_/.test(op)) || (spell && Lights.shines(spell))) { return 'light'; }
    return !op || /^(go|travel|talk_to|recruit|focus|view|follow|change_thing)$/.test(op)
      || /^(exit|travel|focus|view):/.test(cmd) ? cmd : op;
  }
  // A page counted: its items, those past four, its phantoms, its repeated intentions among the four at rest.
  static page(frame: Frame, patch: Partial<AppState> = {}, kind: Kind = this.kind(frame)): Page {
    const items = this.items(this.html(frame, patch));
    const phantoms = kind === 'lens' ? items.filter(i => !this.lensed(frame, i))
      : items.filter(i => !i.list && !this.engine(frame, i));
    // The four are the place's first page: those turned to after it hold what is left, by kind, two lights among it.
    const place = frame.question?.place;
    const four = kind === 'rest' && !place?.page?.at ? (place?.rows ?? []).slice(0, 4) : [];
    const seen = new Set<string>(), again = four.flatMap(c => {
      const i = this.intention(c);
      return seen.has(i) || !seen.add(i) ? [`${i} (${c.label})`] : [];
    });
    const [repeats, allowed] = this.another(frame, seen) ? [again, []] : [[], again];
    return { kind, items, over: Math.max(0, items.length - 4), phantoms, repeats, allowed,
      list: items.some(i => i.list) };
  }
  // Whether something of another intention than the four's is there to be offered, for a reason: only then is a second
  // row of one intention a repeat (rule 5's own exception: the orrery's gear, the aim's step, and a topaz beside it,
  // with the two ways out and nothing else of any account).
  private static another(frame: Frame, held: ReadonlySet<string>): boolean {
    return (frame.leaf?.glance?.offer?.rest ?? []).some(o => !!o.whys?.length
      && !held.has(this.intention({ id: o.choice, ...o.command ? { command: o.command } : {} })));
  }
  // An item of a lens drawn is the engine's where it is a row of the lens's question (Question.lenses: LensQuestion,
  // rule 6), on any of its pages, or a row of the place's question it keeps (Lensed.kept).
  private static lensed(frame: Frame, i: Item): boolean {
    const ids = new Set(Object.values(frame.question?.lenses ?? {}).flatMap(l => Object.values(l.levels))
      .flatMap(l => l.rows).flatMap(r => [r.id, r.command ?? '']).filter(Boolean));
    return ids.has(i.id) || this.engine(frame, i);
  }
  // Every page of Yourself over the place at rest (PlaceAsked.page.own and after), as its command turns to it.
  static selfPages(frame: Frame): Page[] {
    const framed = MenuTree.framed(frame), at = frame.question?.place?.page;
    return Array.from({ length: at?.own === undefined ? 0 : at.of - at.own }, (_, i) => this.page({ ...framed,
      question: MenuTree.question(framed, { kind: 'place', page: at!.own! + i }) } as Frame, {}, 'self'));
  }
  // Every page of a lens's question over the place at rest (Question.lenses: each thing focused and each page turned,
  // LensQuestion.key), as the page draws it at that focus and page (OR-9020: the census had drawn a lens's first page
  // alone, every deeper page held only by test/small/lens-question).
  static lensPages(frame: Frame, open: Partial<AppState>): Page[] {
    const lens = open.exploring === 'go' ? 'places' : open.exploring === 'look' ? 'things'
      : open.exploring === 'wait' ? 'time' : 'people';
    const keys = Object.keys(frame.question?.lenses?.[lens]?.levels ?? {});
    return (keys.length ? keys : [JSON.stringify([[], 0])]).map(key => {
      const [focused, paged] = JSON.parse(key) as [string[], number];
      return this.page(frame, { ...open, ...focused.length ? { focused } : {}, ...paged ? { paged } : {} }, 'lens');
    });
  }
  // Every level of a fight's hand past its first rows and every page of each (Question.hand: FightHand, rule 9), the
  // hand drawn as the page draws it at that page (FightMoves.View, the hand walked to it): its items counted
  // against the hand's rows. The whole page is counted at the hand's first rows (PageCensus.page).
  static handPages(frame: Frame): Page[] {
    const levels = frame.question?.hand?.levels ?? {};
    return Object.entries(levels).flatMap(([node, pages]) => pages.map((_, at) => [node, at] as const))
      .filter(([node, at]) => node !== FightHand.top || at > 0).map(([node, at]) => {
        const app = this.app(frame), strict = RowWords.strict;
        RowWords.strict = false;
        let html: string;
        try {
          html = renderToStaticMarkup(createElement(FightMoves.View, { app, path: [{ node, page: at }],
            go: () => undefined }));
        } finally { RowWords.strict = strict; }
        const items = this.items(html), phantoms = items.filter(i => !this.engine(frame, i));
        return { kind: 'fight' as const, items, over: Math.max(0, items.length - 4), phantoms, repeats: [],
          list: false };
      });
  }
  // Each lens over the place at rest, as the page opens it: the ways (go), what is at hand (look), the waits (wait),
  // and who is here (talking).
  static readonly lenses: Partial<AppState>[] = [{ exploring: 'go' }, { exploring: 'look' }, { exploring: 'wait' },
    { talking: true }];
  static tally(pages: Page[]): Record<Kind, Tally> {
    const out = Object.fromEntries(this.kinds.map(k => [k, { pages: 0, over: 0, phantoms: 0, repeats: 0, lists: 0,
      most: 0, examples: [] as string[], allowed: [] as string[] }])) as Record<Kind, Tally>;
    const excused = new Set<string>();
    for (const p of pages) {
      const t = out[p.kind];
      t.pages++; t.over += p.over; t.phantoms += p.phantoms.length; t.repeats += p.repeats.length;
      t.lists += p.list && p.kind !== 'trade' ? 1 : 0; t.most = Math.max(t.most, p.items.length);
      // A page of the same rows drawn again a step later is the one page.
      const same = p.items.map(i => i.id).join('\u0000');
      if (p.allowed?.length && !excused.has(same)) { excused.add(same); t.allowed.push(p.allowed.join(', ')); }
      const why = [p.over ? `${p.items.length} items` : '', p.phantoms.length
        ? `phantoms ${p.phantoms.map(x => `${x.id} «${x.label}»`).join(', ')}` : '',
      p.repeats.length ? `repeated ${p.repeats.join(', ')}` : ''].filter(Boolean).join('; ');
      if (why && t.examples.length < 4) { t.examples.push(why); }
    }
    return out;
  }
  private static unescape(s: string): string {
    return s.replace(/&#x27;/g, '\'').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
  }
}
