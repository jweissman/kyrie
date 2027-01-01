import { useEffect, useLayoutEffect, type RefObject } from 'react';

// A column that holds more than the stage has room for, on a stage that never scrolls (the owner's fixed viewport):
// what the player's own act just did is brought into view in it, and the column says when more of it lies below. The
// fresh playtest of 7 November read a notice on a well-post and saw only the notice, its three new aims under the foot
// of the column with nothing to say they were there; said a rite and missed the aim it gave; slept at an inn and never
// saw that both had gained a level; and fought a centipede with Defend, Flee and the firebomb under the foot of the
// panel of acts.
interface View { zoom: number; top: number; bottom: number; under: boolean }
export class Scrolled {
  // Brought into view as it comes: the whole of it where the column has room, else its beginning (what was done),
  // never past it. Only the column that holds it is moved, never the page or the stage around it.
  static useNewest(at: RefObject<HTMLElement | null>, key: unknown, on: boolean) {
    useLayoutEffect(() => { if (on && at.current) { Scrolled.reveal(at.current); } }, [at, key, on]);
  }
  // Its foot is brought clear of the fade that says more lies below (see rest.css), as far as its head allows.
  static reveal(el: HTMLElement) {
    const box = Scrolled.column(el);
    if (!box) { return; }
    const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
    // Its beginning clear of the sign that something stands above it, which had covered its first line.
    const top = r.top - b.top - Scrolled.sign;
    if (r.height > b.height || top < 0) { box.scrollTop += top; }
    else if (r.bottom > b.bottom) { box.scrollTop += Math.min(r.bottom - b.bottom + Scrolled.fade, top); }
  }
  static readonly fade = 48;
  // The nearest column about it that scrolls and has more than it shows.
  static column(el: HTMLElement): HTMLElement | undefined {
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) { return p; }
    }
    return undefined;
  }
  // Marks a column that has more below what it shows (data-more), or above (data-above), for the stage to say so; kept
  // as it is scrolled, as it is resized, and as what is in it changes.
  static useCue(at: RefObject<HTMLElement | null>, key?: unknown) {
    useEffect(() => at.current ? Scrolled.watch(at.current) : undefined, [at, key]);
  }
  // The same of each box about a part that scrolls in one shape of the window or another (a talk: what is said, at a
  // desk; the whole page, upright).
  static useCueAbout(at: RefObject<HTMLElement | null>, boxes: string, key?: unknown) {
    useEffect(() => {
      const off: (() => void)[] = [];
      for (let p = at.current?.closest<HTMLElement>(boxes); p; p = p.parentElement?.closest<HTMLElement>(boxes)) {
        off.push(Scrolled.watch(p));
      }
      return Scrolled.off.bind(Scrolled, off);
    }, [at, boxes, key]);
  }
  private static off(all: readonly (() => void)[]) { for (const one of all) { one(); } }
  private static watch(el: HTMLElement): () => void {
    const mark = Scrolled.mark.bind(Scrolled, el);
    mark();
    const seen = new ResizeObserver(mark);
    seen.observe(el);
    for (const child of el.children) {
      // A page's slot has no box of its own (PageFrame): what is in it has.
      for (const of of getComputedStyle(child).display === 'contents' ? child.children : [child]) { seen.observe(of); }
    }
    el.addEventListener('scroll', mark, { passive: true });
    return Scrolled.unwatch.bind(Scrolled, el, seen, mark);
  }
  private static unwatch(el: HTMLElement, seen: ResizeObserver, mark: () => void) {
    seen.disconnect(); el.removeEventListener('scroll', mark);
  }
  private static mark(el: HTMLElement) {
    // A box that is let run on in this shape of the window has nothing out of view.
    const own = getComputedStyle(el), scrolls = own.overflowY !== 'visible';
    const lines = scrolls ? Scrolled.lines(el) : [], view = Scrolled.view(el);
    const left = scrolls ? el.scrollHeight - el.clientHeight - el.scrollTop : 0;
    // With no more than its foot's clearance left to go by, all of it has been read.
    el.toggleAttribute('data-more', left > 4 && [...lines, ...Scrolled.pictures(el)].some(r => r.bottom > view.bottom + 1));
    el.toggleAttribute('data-above', scrolls && el.scrollTop > 4);
    if (scrolls) { Scrolled.whole(el, lines, view); }
  }
  // Never cut through a line (OR-10892; both blind runs of 28 December: Morrow's surrender on a phone, the cart and
  // Arannis's welcome at 1280 by 800, each with half a line showing and nothing to say that it went on): how much of
  // the column's foot, and of its head, a line shown in part takes, written on it (--cut-foot, --cut-head), for the
  // stage to cover with the column's own ground and set the sign there that more is to be read (foundations.css), the
  // sign's own height at least (--sign-tall: none, where it stands beside the words), and as much as the column keeps
  // clear of what is scrolled to (scroll-padding).
  static readonly sign = 14;
  // How tall the sign stands over a column's own lines: nothing, where it is beside the words.
  static signed(el: HTMLElement): number {
    const beside = parseFloat(getComputedStyle(el).getPropertyValue('--sign-tall'));
    return Number.isNaN(beside) ? Scrolled.sign : beside;
  }
  private static whole(el: HTMLElement, lines: readonly DOMRect[], view: View) {
    const own = getComputedStyle(el), { zoom } = view, clear = { foot: parseFloat(own.scrollPaddingBottom) || 0,
      head: view.under ? 0 : parseFloat(own.scrollPaddingTop) || 0 };
    const sign = Scrolled.signed(el);
    const cut = { foot: Math.max(sign, clear.foot) * zoom, head: Math.max(sign, clear.head) * zoom };
    const at = { foot: view.bottom - cut.foot + 1, head: view.top + cut.head - 1 };
    for (const r of lines) {
      if (r.bottom <= view.top || r.top >= view.bottom) { continue; }
      if (r.bottom > at.foot) { cut.foot = Math.max(cut.foot, view.bottom - r.top); }
      if (r.top < at.head) { cut.head = Math.max(cut.head, r.bottom - view.top); }
    }
    for (const [side, px] of Object.entries(cut)) { Scrolled.write(el, `--cut-${side}`, Math.ceil(px / zoom)); }
    // What covers them reaches the column's edge, over its padding, which a sticky band would else keep within.
    Scrolled.write(el, '--pad-foot', parseFloat(own.paddingBottom));
    Scrolled.write(el, '--pad-head', parseFloat(own.paddingTop));
  }
  // A measure written on what is drawn, and only where it is another than was written: the same four written again a
  // moment after a page had settled had it laid out once more for nothing (OR-12346).
  static write(el: HTMLElement, name: string, px: number): void {
    const value = `${px}px`;
    if (el.style.getPropertyValue(name) !== value) { el.style.setProperty(name, value); }
  }
  // What of it is in view: within its borders, and beneath whatever stays over it as it goes by (under: a speaker's
  // name on a phone).
  private static readonly stays = '.speaker';
  private static view(el: HTMLElement): View {
    const zoom = el.currentCSSZoom || 1, top = el.getBoundingClientRect().top + el.clientTop * zoom;
    const under = Array.from(el.querySelectorAll<HTMLElement>(Scrolled.stays))
      .filter(e => getComputedStyle(e).position === 'sticky').map(e => e.getBoundingClientRect().bottom);
    return { zoom, top: under.reduce((a, b) => Math.max(a, b), top), bottom: top + el.clientHeight * zoom,
      under: under.length > 0 };
  }
  private static pictures(el: HTMLElement): DOMRect[] {
    return Array.from(el.querySelectorAll('img, canvas'), e => e.getBoundingClientRect());
  }
  // Each line of words the column holds, as it is drawn; of a list, each of its rows, whose ground stands past its
  // words (a row's upper edge had shown alone over the sign), and so each row to be pressed.
  private static lines(el: HTMLElement): DOMRect[] {
    if (el.matches('ol[data-list], .zx-foes')) { return Array.from(el.children, li => li.getBoundingClientRect()); }
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
    const out: DOMRect[] = [];
    while (walk.nextNode()) {
      const row = walk.currentNode.parentElement?.closest('.choice-row');
      if (row && el.contains(row)) { out.push(row.getBoundingClientRect()); continue; }
      range.selectNodeContents(walk.currentNode);
      for (const r of range.getClientRects()) { if (r.width > 1) { out.push(r); } }
    }
    return [...out, ...Scrolled.edges(el, out)];
  }
  // An outlined paragraph's upper edge goes with its first line and its lower with its last (OR-11630: the reckoning's
  // foot had stood by itself at the head of a scrolled fight, a rule across the page).
  private static edges(el: HTMLElement, lines: readonly DOMRect[]): DOMRect[] {
    return Array.from(el.querySelectorAll('p')).flatMap(p => {
      if (!parseFloat(getComputedStyle(p).borderBottomWidth)) { return []; }
      const box = p.getBoundingClientRect(), own = lines.filter(r => r.top >= box.top && r.bottom <= box.bottom);
      if (!own.length) { return []; }
      const { x, width } = box, first = own.reduce((y, r) => Math.min(y, r.bottom), box.bottom);
      const last = own.reduce((y, r) => Math.max(y, r.top), box.top);
      return [new DOMRect(x, box.top, width, first - box.top), new DOMRect(x, last, width, box.bottom - last)];
    });
  }
  // The newest of what a column tells, shown whole (OR-243, the lead's call): the column is never less tall than the
  // last paragraph told (--newest, for the stage to hold it so); and where it holds more than it shows, it is kept at
  // its end as it comes and as it settles, until the reader scrolls it, so that what was told last stands whole at its
  // foot and what came before it is what is cut, at its head, faded (data-above), and scrolled back to. Nest's words
  // of the weir and the six-day tide, last in the gate-yard's telling, had faded out mid-sentence under the rows at
  // 1280 by 800. Not where what was just done is told in it: that is brought into view by its own beginning
  // (useNewest).
  // on: whether what the column holds is told at all (a page of settings is read from its head). Before it is painted,
  // so that no frame shows the older lines and then jumps.
  // head: a place just come to for the first time, all of it news, which is read from its own first line (OR-12349).
  static useEnd(at: RefObject<HTMLElement | null>, key: unknown, on = true, head = false) {
    useLayoutEffect(() => {
      const el = at.current;
      if (!el || !on) { return undefined; }
      const state = { read: false, head };
      const end = Scrolled.end.bind(Scrolled, el, state), reading = Scrolled.reading.bind(Scrolled, state);
      end();
      const seen = new ResizeObserver(end);
      seen.observe(el);
      for (const child of el.children) { seen.observe(child); }
      for (const kind of Scrolled.reads) { el.addEventListener(kind, reading, { passive: true }); }
      return Scrolled.unend.bind(Scrolled, el, seen, reading);
    }, [at, key, on, head]);
  }
  // What came of the last press, in each dress: the painted page's part, and the Spectrum's lines (ZxTold).
  static readonly answer = '.happened, .zx-now';
  // Where a column kept at its end stands: at its foot, never past the head of what it is to be read from, where any
  // of it is marked so, however much follows it (a fight that is over, on a phone: the blow that ended it, then all it
  // came to, OR-12465, as the log beside the field has it, OR-12537).
  static readonly from = '[data-read-from]';
  static foot(el: HTMLElement): number {
    const foot = el.scrollHeight - el.clientHeight, from = el.querySelector<HTMLElement>(Scrolled.from);
    if (!from) { return foot; }
    const at = (from.getBoundingClientRect().top - el.getBoundingClientRect().top) / (el.currentCSSZoom || 1);
    return Math.max(0, Math.min(foot, el.scrollTop + at - Scrolled.signed(el) - 2));
  }
  // What the reader does to a column that says they are reading it where they please.
  private static readonly reads = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
  private static reading(state: { read: boolean }) { state.read = true; }
  private static unend(el: HTMLElement, seen: ResizeObserver, reading: () => void) {
    seen.disconnect();
    for (const kind of Scrolled.reads) { el.removeEventListener(kind, reading); }
  }
  private static end(el: HTMLElement, state: { read: boolean; head: boolean }) {
    Scrolled.newest(el);
    if (!state.read) { el.style.removeProperty(Scrolled.fitted); }
    if (!state.read && el.scrollHeight > el.clientHeight + 1) {
      // The rows can change height after useNewest ran. Keep the answer in sight through that resize, until
      // the reader takes over (OR-10041). Come to a new place too: what came of the act that led there is told under
      // the place, and had been left under the column's foot, the place's own lines over it (OR-11203: "You lift the
      // latch. Nobody calls out.", the end of the mill's story, on no phone).
      // What an act asks before it is done is the newest of all, and last (SceneTold.asking).
      const asked = !!el.querySelector('[data-id="asked"]');
      const answer = asked ? null : el.querySelector<HTMLElement>(Scrolled.answer);
      if (state.head && !asked) { el.scrollTop = 0; }
      else if (answer) { Scrolled.reveal(answer); }
      else { el.scrollTop = Scrolled.foot(el); }
      Scrolled.fit(el);
    }
    Scrolled.mark(el);
  }
  // Opened at the start of a paragraph: the tail of an older one, cut at the column's head ("nothing down here gives
  // it.", over what came of a fight), is let go, and the column stands so much less tall (--told-fit, which place.css
  // holds it to), what is at its foot where it was: scrolled by as much as its height lost in whole pixels, for the
  // part of one left over had stood its last line a pixel and a half under its foot (OR-14390). Not where that would
  // leave nothing whole.
  private static readonly fitted = '--told-fit';
  private static fit(el: HTMLElement) {
    if (el.scrollTop < 1) { return; }
    const zoom = el.currentCSSZoom || 1, head = el.getBoundingClientRect().top + Scrolled.signed(el) * zoom;
    const told = [...el.querySelectorAll('p')].filter(p => p.offsetParent !== null).map(p => p.getBoundingClientRect());
    const n = told.findIndex(r => r.top < head - 1 && r.bottom > head + 1), next = told[n + 1];
    const over = n < 0 || !next ? 0 : (next.top - head) / zoom, tall = el.clientHeight - over;
    if (!next || over < 1 || tall < Scrolled.signed(el) + next.height / zoom) { return; }
    const own = getComputedStyle(el), edges = own.boxSizing === 'border-box' ? el.offsetHeight - el.clientHeight : 0;
    Scrolled.write(el, Scrolled.fitted, Math.floor(tall + edges));
    el.scrollTop += Math.ceil(over);
  }
  // How tall the column must stand to show the last paragraph told whole, written on it (--newest) and returned.
  static newest(el: HTMLElement): number {
    const last = [...el.querySelectorAll('p')].filter(p => p.offsetParent !== null).at(-1);
    const style = getComputedStyle(el);
    // The paragraph's own margins counted (OR-7984: without its foot's, the weir's first goal at 390 stood 1 px above
    // the column it had been made tall enough for).
    const own = last ? getComputedStyle(last) : undefined;
    const need = Math.ceil(last && own ? last.offsetHeight + parseFloat(own.marginTop) + parseFloat(own.marginBottom)
      + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) : 0);
    Scrolled.write(el, '--newest', need);
    return need;
  }
  // How tall the column would stand to show all it holds, the margins of its first and last lines counted, whichever
  // element within they are of (a setting's last paragraph: the gate-yard on a phone had stood ten pixels short, its
  // first line cut under a head never asked to give way).
  static all(el: HTMLElement): number {
    const first = el.firstElementChild, last = el.lastElementChild;
    if (!first || !last) { return 0; }
    const style = getComputedStyle(el);
    return Math.ceil(last.getBoundingClientRect().bottom + Scrolled.margin(last, 'Bottom')
      - first.getBoundingClientRect().top + Scrolled.margin(first, 'Top')
      + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom));
  }
  // The margin an element ends (or begins) on: its own, or that of the last (or first) within it, which stands past it.
  private static margin(el: Element, side: 'Top' | 'Bottom'): number {
    const own = getComputedStyle(el), px = parseFloat(own[`margin${side}`]) || 0;
    const within = side === 'Top' ? el.firstElementChild : el.lastElementChild;
    return within && own.display === 'block' && !parseFloat(own[`padding${side}`]) ? Math.max(px, Scrolled.margin(within, side)) : px;
  }
  // A column whose part must be seen whole (a fight's company, each face with its card): the foot of that part is
  // written on it (--held), for the stage to keep it at least so tall, so that what is under it gives way first and
  // says it goes on. Every act in view had let the hand of acts take what it needed, and the company above it was cut
  // at the mouth at 1180 by 820 and on a phone. The part is watched itself: where its box alone changed (the words set
  // larger and back, a window made a phone's), the column had kept the taller, and the hand's last row stood under the
  // fold by as much.
  static useHeld(at: RefObject<HTMLElement | null>, part: string, key?: unknown) {
    useLayoutEffect(() => {
      const el = at.current, held = el?.querySelector<HTMLElement>(part);
      if (!el || !held) { return undefined; }
      const hold = Scrolled.hold.bind(Scrolled, el, held);
      hold();
      const seen = new ResizeObserver(hold);
      for (const child of [...el.children, held]) { seen.observe(child); }
      return seen.disconnect.bind(seen);
    }, [at, part, key]);
  }
  private static hold(el: HTMLElement, held: HTMLElement) {
    // In the page's own measure, not the glass's: with its words set larger it is drawn larger than it is written.
    const drawn = held.getBoundingClientRect().bottom - el.getBoundingClientRect().top;
    const foot = drawn / (el.currentCSSZoom || 1) + el.scrollTop + parseFloat(getComputedStyle(el).paddingBottom);
    Scrolled.write(el, '--held', Math.ceil(foot));
  }
}
