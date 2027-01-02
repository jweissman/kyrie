import type { BuildAsked, BuildPlace, BuildThing, BuildTold } from '../../../src/presentation/build-told';
import { BuildDrawn } from './build-drawn';

// A spell or a tool as it is to be seen at work: in which place, and on which line of the page.
export interface BuildSeen { thing: string; at: string; line: HTMLElement }

// What the engine says to the page: how all of it stands, and why what was asked last could not be.
export interface BuildSaid { told: BuildTold; not?: string }

// The hand on the page of one's things (OR-14432, OR-14435). A thing is taken by a press or by the key, and goes along
// the places with its charms, its words changing as it comes to each; a press there puts it down, and the engine is
// asked. Only the line that one is on has words.
export class BuildPage {
  told?: BuildTold;
  // The line that one is on, by its cell or its thing; the thing that is taken; and where it would go, which is a cell,
  // or back among the others.
  private on = '';
  private held?: string | undefined;
  private aim?: string | undefined;
  // What was asked last, which is seen as done until the engine has answered.
  private waits?: { held: string; aim: string } | undefined;
  private press?: { x: number; y: number; id: string } | undefined;
  private mouse?: readonly [number, number];
  private dragged = false;
  private not?: string | undefined;
  private static readonly back = 'kept';
  private readonly lines = new Map<string, HTMLElement>();
  private readonly heard = new AbortController();
  // within: all that the arrows go about in, where that is more than the page itself.
  // aims: one of what is offered would go to a place; deaf: whether the keys are somebody else's now; sees: one is
  // pointed at, or held over a place, or none is any more.
  constructor(private readonly root: HTMLElement, private readonly ask: (asked: BuildAsked) => void,
    private readonly within = root, private readonly asks: { aims?(id: string, at?: string): void;
      deaf?(): boolean; sees?(seen?: BuildSeen): void } = {}) {
    const { signal } = this.heard;
    root.addEventListener('pointerover', e => { if (e.pointerType !== 'touch' && this.stirs(e)) { this.over(e.target); } });
    root.addEventListener('focusin', e => { if (!this.held) { this.over(e.target); } });
    root.addEventListener('click', this.click.bind(this));
    root.addEventListener('pointerdown', e => {
      const id = this.thing(BuildPage.key(e.target));
      this.dragged = false;
      this.press = id && e.pointerType !== 'touch' ? { x: e.clientX, y: e.clientY, id } : undefined;
    });
    window.addEventListener('pointermove', this.move.bind(this), { signal });
    window.addEventListener('pointerup', this.up.bind(this), { signal });
    window.addEventListener('keydown', e => { if (root.checkVisibility() && !this.asks.deaf?.()) { this.keyed(e); } }, { signal });
  }
  // Whether the mouse has moved. As a line opens another may come under a mouse that lies still, and nobody is on that.
  private stirs({ clientX, clientY }: MouseEvent): boolean {
    const was = this.mouse;
    this.mouse = [clientX, clientY];
    return was?.[0] !== clientX || was[1] !== clientY;
  }
  // Done with, and nothing of the hand is heard any more.
  ends(): void { this.lets(); this.heard.abort(); }
  hears({ told, not }: BuildSaid): void {
    // What was put down just now is followed, and else what one is on.
    const first = !this.told, thing = this.waits?.held ?? this.thing(this.on);
    const focused = this.root.contains(document.activeElement);
    this.told = told;
    // What was taken while the engine was at the one before stays in the hand.
    [this.waits, this.not] = [undefined, not];
    if (!this.of(this.held)) { [this.held, this.aim] = [undefined, undefined]; }
    this.lines.clear();
    const places = this.section('build-places', 'How you fight', told.places.map(p => p.cell)), { offers } = told;
    this.root.replaceChildren(...offers ? [this.section('build-offers', 'What you can take', offers, 'hall-card')] : [],
      ...told.places.length ? [places] : [], ...offers ? [] : [this.section('build-kept', 'What you have', told.kept)]);
    // One stays on the thing, wherever it has gone.
    const [offered] = offers ?? [], at = thing && (told.places.find(p => p.thing === thing)?.cell ?? thing);
    this.on = [at, this.on, offered, told.places[0]?.cell, told.kept[0]].find(k => !!k && this.lines.has(k)) ?? '';
    if (first || focused) { this.lines.get(this.on)?.focus({ preventScroll: true }); }
    this.shows();
  }
  private section(name: string, label: string, keys: readonly string[], as = 'build-line'): HTMLElement {
    const box = BuildDrawn.made('section', name);
    box.setAttribute('aria-label', label);
    for (const key of keys) {
      const line = BuildDrawn.made('button', as);
      Object.assign(line, { type: 'button' });
      Object.assign(line.dataset, { key, nav: '' });
      this.lines.set(key, line);
      box.append(line);
    }
    return box;
  }
  private static key(of: EventTarget | null): string {
    return of instanceof Element ? of.closest<HTMLElement>('[data-key]')?.dataset.key ?? '' : '';
  }
  private place(key: string): BuildPlace | undefined { return this.told?.places.find(p => p.cell === key); }
  // The thing of a line: what stands in that place, or what the line is of.
  private thing(key: string): string | undefined {
    const place = this.place(key);
    return place ? place.thing : this.told?.things[key] && key;
  }
  private get from(): string | undefined { return this.where(this.held); }
  private where(id?: string): string | undefined { return id && this.told?.places.find(p => p.thing === id)?.cell; }
  private of(id?: string): BuildThing | undefined { return id ? this.told?.things[id] : undefined; }
  private shows(): void {
    for (const [n, id] of (this.told?.offers ?? []).entries()) { this.card(id, n); }
    for (const place of this.told?.places ?? []) { this.drawn(place); }
    for (const key of this.told?.kept ?? []) {
      const { name, dots } = this.of(key)!, on = this.on === key && !this.held, line = this.lines.get(key)!;
      const gone = key === (this.held ?? this.waits?.held) && this.aim !== BuildPage.back;
      BuildDrawn.line(line, { name, dots, on: on || key === this.held, quiet: gone, words: on ? this.says(key) : [] });
    }
    this.root.toggleAttribute('data-holds', !!this.held);
    this.asks.sees?.(this.seen);
  }
  // Which spell or tool one is on now: in the place that it stands in, or would come to.
  private get seen(): BuildSeen | undefined {
    const { held, on } = this, thing = held ?? this.thing(on), cell = held ? this.aim : this.place(on)?.cell;
    const at = cell ?? (held ? undefined : this.next(thing)), line = this.lines.get(cell ?? on);
    return thing && at && line && this.of(thing)?.acts && this.of(thing)!.at[at] ? { thing, at, line } : undefined;
  }
  // Where one goes first that is taken from among the others.
  private next(id?: string): string | undefined {
    const can = this.told!.places.filter(p => this.of(id)?.at[p.cell]);
    return (can.find(p => !p.thing) ?? can[0])?.cell;
  }
  // One of what is offered: what it does where it would go, or what it does there where it goes by itself.
  private card(id: string, n: number): void {
    const { name, at, says, first } = this.of(id)!, held = this.held === id, cell = held ? this.aim : first;
    BuildDrawn.card(this.lines.get(id)!, { name, n, on: held, words: at[cell ?? '']?.offered?.card
      ?? [says[0] ?? '', ...held ? [`Press ${n + 1} again to take it.`] : []].join(' ') });
  }
  // What a place has in it now, or would have were the thing in the hand put down.
  private stands({ cell, thing }: BuildPlace): string | undefined {
    const { held, aim } = this.held ? { held: this.held, aim: this.aim } : this.waits ?? {};
    if (!held || aim === undefined) { return thing; }
    return cell === aim ? held : cell === this.where(held) ? this.of(held)!.at[aim]?.comes : thing;
  }
  private drawn(place: BuildPlace): void {
    const { cell, when, slot, wants } = place, id = this.stands(place), thing = this.of(id), at = thing?.at[cell];
    const on = this.held ? cell === this.aim : cell === this.on, moved = !!this.held && id !== place.thing;
    const says = at ? [at.says, ...at.charms, ...on && this.held && at.then ? [at.then] : []] : id ? [] : [wants];
    const why = on && this.not ? [this.not] : [];
    // Of what is offered, how it is put there, which nothing else on the page tells.
    const n = on && this.held ? (this.told!.offers ?? []).indexOf(this.held) + 1 : 0;
    const puts = n ? [`Press ${n} again, or here, to take it.`] : moved && on ? ['Press here to put it down.']
      : on && !this.held && id && this.moves(id) ? ['Press to move it.'] : [];
    const { name, dots } = (on ? at?.offered : undefined) ?? {};
    // A charm that would go there takes one of them.
    const room = id === place.thing || dots ? (this.of(place.thing)?.room ?? 0) - (dots ? 1 : 0) : 0;
    BuildDrawn.line(this.lines.get(cell)!, { room: Math.max(0, room), name: name ?? thing?.name ?? 'Nothing yet', dots: dots ?? thing?.dots ?? 0, when, slot, on,
      quiet: !thing || (!!this.held && !this.of(this.held)!.at[cell] && !on),
      words: on || (moved && !!id) ? [...why, ...says, ...puts] : [] });
  }
  // Of a thing that stands nowhere: what it would do in each place; or what wearing it changes.
  private says(key: string): string[] {
    const { at, says, not } = this.of(key)!, { places } = this.told!;
    const puts = this.moves(key) ? ['Press to put it in a place.'] : [];
    return [...this.not ? [this.not] : [], ...says, ...says.length ? [] : places.flatMap(p => at[p.cell]
      ? [`${p.when}: ${at[p.cell]!.says[0]!.toLowerCase()}${at[p.cell]!.says.slice(1)}`] : []), ...not ? [not] : [], ...puts];
  }
  private over(target: EventTarget | null): void {
    const key = BuildPage.key(target);
    if (this.held) { this.aims(target); return; }
    if (!key || key === this.on) { return; }
    [this.on, this.not] = [key, undefined];
    this.shows();
  }
  // Where the thing in the hand would go from here: to a place that is its own, or back among the others.
  private aims(target: EventTarget | null): void {
    const key = BuildPage.key(target), among = target instanceof Element && !!target.closest('.build-kept');
    this.goes(this.of(this.held)?.at[key] ? key : among && this.from ? BuildPage.back : this.aim);
  }
  private goes(aim?: string): void {
    if (aim === this.aim) { return; }
    this.aim = aim;
    this.shows();
    if (this.held && aim) { this.asks.aims?.(this.held, aim); }
  }
  private takes(id: string): void {
    this.held = id;
    this.aim = this.of(id)!.first ?? this.from ?? this.next(id);
    this.shows();
  }
  private click(e: MouseEvent): void {
    if (this.dragged) { this.dragged = false; return; }
    const key = BuildPage.key(e.target), id = this.thing(key), { held, aim, from } = this;
    if (!held) { if (id) { this.pressed(id); } return; }
    // By the key it is put down where it has come to; and a finger goes to a place first, and then puts it there.
    if (!e.detail) { this.puts(); return; }
    // Another of what is offered is taken instead of it; and a press on nothing is none.
    if (key !== held && this.offered(key)) { this.lets(); this.pressed(key); return; }
    if (!key && !(e.target as Element).closest('.build-kept')) { return; }
    this.aims(e.target);
    if (key === held && !from && !this.offered(held)) { this.lets(); } else if (this.aim === aim || (e as PointerEvent).pointerType !== 'touch') {
      this.puts();
    }
  }
  private offered(id: string): boolean { return !!this.told?.offers?.includes(id); }
  // One of what is offered by its number: into the hand, and by the same number again to where it would go.
  number(n: number): void {
    const id = this.told?.offers?.[n];
    if (!id) { return; }
    if (this.held === id) { this.puts(); } else { this.lets(); this.pressed(id); }
  }
  private moves(id: string): boolean {
    const { at, put, stays } = this.of(id)!;
    return !put && !stays && Object.keys(at).length > 0;
  }
  private pressed(id: string): void {
    if (this.of(id)!.put) { this.ask({ turns: id }); } else if (this.moves(id) || this.offered(id)) { this.takes(id); }
  }
  private puts(): void {
    const { held, from } = this, placeless = !!held && this.offered(held) && !Object.keys(this.of(held)!.at).length;
    // What is offered and has no place is only taken.
    const aim = this.aim ?? (placeless ? '' : undefined);
    if (!held || aim === undefined || aim === from) { this.lets(); return; }
    [this.waits, this.held, this.aim] = [{ held, aim }, undefined, undefined];
    this.on = this.lines.has(aim) ? aim : this.on;
    this.shows();
    this.ask(aim === BuildPage.back ? { leaves: held } : { puts: held, at: aim });
  }
  private move(e: PointerEvent): void {
    this.mouse = [e.clientX, e.clientY];
    const { press } = this;
    if (press && !this.held && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6 && this.moves(press.id)) {
      this.dragged = true;
      this.takes(press.id);
    }
    if (this.dragged && this.held) { this.aims(document.elementFromPoint(e.clientX, e.clientY)); }
  }
  private up(): void {
    this.press = undefined;
    if (this.dragged && this.held) { this.puts(); }
  }
  // Out of the hand, and where it was.
  lets(): void {
    this.held = this.aim = this.press = undefined;
    if (this.told) { this.shows(); }
  }
  private keyed(e: KeyboardEvent): void {
    if (e.key === 'Escape') { this.lets(); return; }
    const by = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: 0, ArrowRight: 0 }[e.key];
    if (by === undefined) { return; }
    e.preventDefault();
    if (this.held) { this.carries(by, e.key); } else { this.walks(by, e.key); }
  }
  // With a thing in the hand, along the places that are its own; and to the side of the others, back among them.
  private carries(by: number, key: string): void {
    const { places } = this.told!, { at } = this.of(this.held)!, all = places.map(p => p.cell).filter(c => at[c]);
    if (key === 'ArrowRight') { if (this.from) { this.goes(BuildPage.back); } return; }
    const n = all.indexOf(this.aim ?? '');
    this.goes(n < 0 ? this.from ?? all[0] : all[Math.max(0, Math.min(all.length - 1, n + by))]);
  }
  private walks(by: number, key: string): void {
    const { offers = [], places = [] } = this.told ?? {}, card = offers.indexOf(this.on);
    if (card >= 0) {
      this.lines.get((by > 0 ? places[0]?.cell : by < 0 ? undefined : offers[card + (key === 'ArrowRight' ? 1 : -1)]) ?? '')?.focus();
      return;
    }
    if (by < 0 && offers[0] && places[0]?.cell === this.on) { this.lines.get(offers[0])!.focus(); return; }
    const all = [...this.within.querySelectorAll<HTMLElement>('[data-nav]')], now = this.lines.get(this.on);
    const from = all.find(el => el === document.activeElement) ?? now, column = from?.parentElement;
    const mine = all.filter(el => el.parentElement === column), n = mine.indexOf(from!);
    const other = all.filter(el => el.parentElement !== column);
    const to = by ? mine[n + by] ?? (column?.matches('nav') ? all.find(el => this.lines.has(el.dataset.key ?? '')) : by < 0
      ? other.find(el => el.parentElement!.matches('nav')) : undefined)
      : other.filter(el => from && (BuildPage.side(el) - BuildPage.side(from)) * (key === 'ArrowLeft' ? -1 : 1) > 0)
        .sort((a, b) => this.near(a, from!) - this.near(b, from!))[0];
    to?.focus();
  }
  private static side(el: HTMLElement): number { return el.getBoundingClientRect().left; }
  private near(a: HTMLElement, b: HTMLElement): number {
    return Math.abs(a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  }
}
