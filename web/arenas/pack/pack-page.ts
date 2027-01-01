import type { PackAsked, PackThing, PackTold } from '../../../src/presentation/pack-told';
import { PackDrawn } from './pack-drawn';
import { PackKeys } from './pack-keys';

// What the engine says to the page: how the pack stands, and why what was asked last could not be.
export interface PackSaid { told: PackTold; not?: string }
type Press = { id: string; x: number; y: number };

// The hand on the pack (OR-14294). It lifts a thing, by a drag, by a press or by a key; where the thing could go is lit
// and the numbers say what they would be, all of it told beforehand; and where it is let go, the engine is asked.
export class PackPage {
  told?: PackTold;
  // The thing in the hand, and what follows the hand while it is dragged.
  private held?: string;
  private ghost?: HTMLElement;
  private press?: Press;
  // Dragged since the press, so that the click which ends it is none.
  private dragged = false;
  private static readonly far = 5;
  constructor(private readonly root: HTMLElement, private readonly ask: (asked: PackAsked) => void) {
    root.addEventListener('pointerdown', this.down.bind(this));
    root.addEventListener('pointerover', this.over.bind(this));
    root.addEventListener('focusin', this.over.bind(this));
    root.addEventListener('click', this.click.bind(this));
    window.addEventListener('pointermove', this.move.bind(this));
    window.addEventListener('pointerup', this.up.bind(this));
    window.addEventListener('pointercancel', this.lets.bind(this));
    window.addEventListener('keydown', e => { PackKeys.on(e, this.root, this.lets.bind(this)); });
  }
  hears({ told, not }: PackSaid): void {
    const at = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[data-nav]');
    const { cell, thing, number } = at?.dataset ?? {}, { held, press } = this, ghost = held ? this.ghost : undefined;
    if (ghost) { this.ghost = undefined; }
    this.lets();
    this.told = told;
    this.root.replaceChildren(...PackDrawn.page(told));
    // The focus stays on the thing, wherever it has gone, else on the place.
    const keys = [thing && `[data-thing="${thing}"]`, cell && `[data-cell="${cell}"]`, number && `[data-number="${number}"]`];
    const back = keys.filter(k => !!k).map(k => this.root.querySelector<HTMLElement>(k as string)).find(el => !!el);
    back?.focus({ preventScroll: true });
    // An answer to what was asked before takes nothing out of the hand.
    if (held && this.thing(held)) { this.holds(held, ghost); } else { ghost?.remove(); }
    this.press = press;
    if (not) { this.say([PackDrawn.line(not)]); }
  }
  private holds(id: string, ghost?: HTMLElement): void {
    this.lifts(id);
    this.ghost = ghost;
  }
  private thing(id?: string): PackThing | undefined { return id ? this.told?.things[id] : undefined; }
  private worn(id: string): boolean { return !this.told?.pack.includes(id); }
  private say(words: readonly Node[]): void { this.root.querySelector('.pack-says')?.replaceChildren(...words); }
  private static on(e: Event | Element | null, what: string): HTMLElement | undefined {
    const el = e instanceof Event ? e.target : e;
    return (el instanceof Element ? el.closest<HTMLElement>(what) : undefined) ?? undefined;
  }
  // Pointed at or come to by a key, with nothing in the hand: what it is, and what it would change.
  private over(e: Event): void {
    if (this.held && !this.ghost) { this.aims(PackPage.on(e, '[data-cell]')); return; }
    if (this.held || !this.told) { return; }
    const of = this.thing(PackPage.on(e, '[data-thing]')?.dataset.thing), number = PackPage.on(e, '[data-number]');
    if (of) { this.tells(of); } else {
      PackDrawn.would(this.root);
      const made = this.told.numbers.find(n => n.id === number?.dataset.number)?.made;
      if (made) { this.say([PackDrawn.line(made)]); }
    }
  }
  private tells(of: PackThing, off = of.off[0] ?? ''): void {
    const does = this.ghost ? 'Let it go' : 'Press it again', would = of.would[off] ?? {};
    const instead = this.thing(off)?.name, now = this.told!.numbers.filter(n => would[n.id]);
    const changes = now.map(n => `${n.label} ${n.value} → ${would[n.id]}`);
    const into = this.ghost ? ' in the pack' : '', [on, out] = of.at ? ['in', 'out'] : ['on', 'off'];
    this.say(PackDrawn.says(of, this.worn(of.id) ? `${does}${into} to take it ${out}.`
      : `${does} to put it ${on}${instead ? ` in place of the ${instead}` : ''}.`, changes));
    PackDrawn.would(this.root, would);
  }
  private down(e: PointerEvent): void {
    const id = PackPage.on(e, '[data-thing]')?.dataset.thing;
    this.dragged = false;
    // A finger scrolls the page, and presses; it drags nothing.
    if (id && e.button === 0 && e.pointerType !== 'touch') { this.press = { id, x: e.clientX, y: e.clientY }; }
  }
  private move(e: PointerEvent): void {
    const { press } = this, drags = !!this.held && !!this.ghost;
    const gone = press && !drags ? Math.hypot(e.clientX - press.x, e.clientY - press.y) : 0;
    if (press && gone > PackPage.far) { this.drags(press.id); }
    // What was let go waits where it is for the engine's answer.
    if (!this.held || !this.ghost) { return; }
    this.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    this.aims(PackPage.on(document.elementFromPoint(e.clientX, e.clientY), '[data-cell]'));
  }
  private drags(id: string): void {
    this.lifts(id);
    const from = this.root.querySelector(`[data-thing="${id}"] img`);
    this.ghost = document.createElement('div');
    this.ghost.className = 'pack-ghost';
    this.ghost.append(from?.cloneNode() ?? this.thing(id)!.name);
    document.body.append(this.ghost);
    this.dragged = true;
    this.tells(this.thing(id)!);
  }
  // In the hand: where it could go is lit.
  private lifts(id: string): void {
    const of = this.thing(id)!, worn = this.worn(id);
    this.lets();
    this.held = id;
    this.root.querySelector(`[data-thing="${id}"]`)?.setAttribute('data-held', '');
    this.root.toggleAttribute('data-holds', true);
    if (worn && !of.not) { this.root.querySelector('.pack-kept')?.setAttribute('data-fits', ''); }
    if (!of.not && (!worn || of.at)) { for (const cell of this.fits(of)) { cell.setAttribute('data-fits', ''); } }
    this.tells(of);
  }
  private fits(of: PackThing): HTMLElement[] {
    const { at } = of;
    if (at) {
      return [...this.root.querySelectorAll<HTMLElement>('[data-cell]')]
        .filter(el => at[el.dataset.cell!] && !at[el.dataset.cell!]!.not && el.dataset.thing !== of.id);
    }
    return [...this.root.querySelectorAll<HTMLElement>(`[data-cell][data-slot="${of.slot}"]`)]
      .filter(el => !el.dataset.thing || of.off.includes(el.dataset.thing));
  }
  // Over one place of those it could go to: what it would change there.
  private aims(cell?: HTMLElement): void {
    const of = this.thing(this.held);
    for (const el of this.root.querySelectorAll('[data-aimed]')) { el.removeAttribute('data-aimed'); }
    const place = of?.at?.[cell?.dataset.cell ?? ''];
    if (of && place?.not) { this.say(PackDrawn.says({ ...of, not: place.not }, '', [])); return; }
    if (!of || !cell?.hasAttribute('data-fits')) { return; }
    cell.setAttribute('data-aimed', '');
    if (place) { this.say(PackDrawn.says(of, place.does!, [])); return; }
    this.tells(of, cell.dataset.thing ?? '');
  }
  private up(e: PointerEvent): void {
    this.press = undefined;
    if (this.held && this.ghost) { this.puts(document.elementFromPoint(e.clientX, e.clientY)); }
  }
  // Let go somewhere: the engine is asked, where that is a place for it.
  private puts(on: Element | null): void {
    const { held } = this, cell = PackPage.on(on, '[data-cell]'), into = PackPage.on(on, '.pack-kept');
    if (held && cell?.hasAttribute('data-fits')) {
      const off = cell.dataset.thing, at = this.thing(held)?.at && cell.dataset.cell;
      this.asks({ wears: held, ...at ? { at } : off && { off } });
    } else if (held && into?.hasAttribute('data-fits')) { this.asks({ doffs: held }); } else {
      // Why it cannot go there stays said.
      const not = this.thing(held)?.at?.[cell?.dataset.cell ?? '']?.not;
      this.lets();
      if (not) { this.say([PackDrawn.line(not)]); }
    }
  }
  // What follows the hand stays where it was let go until the engine has answered.
  private asks(asked: PackAsked): void { this.held = undefined; this.ask(asked); }
  private click(e: MouseEvent): void {
    if (this.dragged) { this.dragged = false; return; }
    const { held } = this, on = PackPage.on(e, '[data-nav]'), id = on?.dataset.thing;
    if (held && on?.hasAttribute('data-fits')) { this.puts(on); return; }
    if (held && id === held) { this.again(held); return; }
    if (held && this.thing(held)?.at?.[on?.dataset.cell ?? '']) { this.puts(on!); return; }
    if (!id) { if (held) { this.puts(e.target as Element); } return; }
    this.lifts(id);
    // By a key, the hand goes to where it would be put: an empty place before a full one.
    if (!e.detail && !this.worn(id)) {
      const fits = this.thing(id)!.not ? [] : this.fits(this.thing(id)!);
      (fits.find(c => !c.dataset.thing) ?? fits[0])?.focus();
    }
  }
  // Pressed again: off, or on.
  private again(id: string): void {
    if (this.worn(id)) { this.asks({ doffs: id }); } else if (!this.thing(id)!.not) { this.asks({ wears: id }); }
  }
  private lets(): void {
    this.held = undefined;
    this.press = undefined;
    this.ghost?.remove();
    this.ghost = undefined;
    for (const mark of ['data-held', 'data-fits', 'data-aimed']) {
      for (const el of this.root.querySelectorAll(`[${mark}]`)) { el.removeAttribute(mark); }
    }
    this.root.removeAttribute('data-holds');
    PackDrawn.would(this.root);
  }
}
