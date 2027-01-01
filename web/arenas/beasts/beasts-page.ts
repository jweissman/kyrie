import type { Does } from './beast-cast';
import { BeastFoot } from './beast-foot';
import { BeastHand } from './beast-hand';
import { BeastList, type Form, type Made, type Model } from './beast-list';
import { BeastSheet } from './beast-sheet';
import { BeastSide } from './beast-side';
import { BeastStage, type Place } from './beast-stage';

// Every beast and people there is a body for (DR-714, OR-14320): all of them on one sheet, whole or by their outlines
// alone; and any of them large, turned about by hand, brought near, or held at a moment of what it does, with every
// creature that is made as it is. Which one is shown is in the page's address, and so the browser's own way back leads
// to the sheet.
export class BeastsPage {
  // How long each deed is, with the time after it, in rounds of it.
  private static readonly rounds: Readonly<Record<Does, number>> = { stand: 1, walk: 1, run: 1, strike: 2, hurt: 2.6,
    fall: 2.2 };
  private readonly stage = new BeastStage();
  private readonly sheet: BeastSheet;
  private readonly side = new BeastSide(this.creature.bind(this));
  private readonly foot: BeastFoot;
  private form?: Form;
  private model: Model = {};
  private does: Does = 'stand';
  private rounds = 0;
  private facing = 0.6;
  private near = 1;
  private black = false;
  private wires = false;
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private last = 0;
  constructor(private readonly page: HTMLElement, private readonly list: BeastList,
    private readonly leave: () => void) {
    this.sheet = new BeastSheet(list, this.opens.bind(this));
    this.foot = new BeastFoot({ does: this.acts.bind(this), holds: this.holds.bind(this),
      another: this.another.bind(this),
      looks: this.looks.bind(this),
      moment: this.moment.bind(this) });
    const away = BeastFoot.button('Back', this.back.bind(this));
    away.className = 'arena-away';
    page.append(this.stage.canvas, this.sheet.panel, this.side.panel, this.foot.panel, away);
    new BeastHand(this.stage.canvas, { turns: this.turns.bind(this), nears: this.nears.bind(this) });
    window.addEventListener('keydown', this.keyed.bind(this));
    window.addEventListener('hashchange', this.shows.bind(this));
    this.shows();
    requestAnimationFrame(this.frame.bind(this));
  }
  // The one that the address names, or else the sheet, at the cell of whoever was shown last.
  private shows(): void {
    const { forms } = this.list, was = this.form, form = this.form = forms.find(f => f.id === location.hash.slice(1));
    this.near = 1;
    this.page.toggleAttribute('data-one', !!form);
    if (form) { this.side.show(form); this.seat(form); return; }
    this.stage.seat(forms);
    this.say();
    if (was) { this.sheet.focus(forms.findIndex(f => f.id === was.id)); }
  }
  private seat(model: Model): void {
    this.model = model;
    this.stage.seat([model]);
    this.side.counts(this.stage.cast.faces(0), this.stage.cast.room(0).tall / 1.42);
    this.say();
  }
  private say(): void {
    const { does, still, black, wires, form, model } = this;
    this.foot.say({ does, still, black, wires, people: !!form && !!model.people });
  }
  private creature(made: Made): void { this.seat(BeastList.model(made)); }
  private back(): void { if (this.form) { location.hash = ''; } else { this.leave(); } }
  private acts(does: Does): void { [this.does, this.rounds] = [does, 0]; this.say(); }
  private holds(): void { this.still = !this.still; this.say(); }
  private opens(form: Form): void { location.hash = form.id; }
  private looks(look: 'black' | 'wires'): void { this[look] = !this[look]; this.say(); }
  private moment(part: number): void {
    this.still = true;
    this.rounds = part * BeastsPage.rounds[this.does];
    this.say();
  }
  private turns(by: number): void { this.facing -= by; }
  private nears(by: number): void { this.near = Math.max(0.5, Math.min(5, this.near * by)); }
  // The next of a people, who is not dressed as the last was.
  private another(): void {
    const { member } = this.model;
    this.seat({ ...this.model, member: { ...member, n: (member?.n ?? 0) + 1 } });
  }
  // The one after whoever is shown, or the one before.
  private next(by: number): void {
    const { forms } = this.list, at = this.form ? forms.indexOf(this.form) : by < 0 ? 0 : -1;
    location.hash = forms[(at + by + forms.length) % forms.length]!.id;
  }
  // What a key does; gives whether it is one of the page's.
  private act(key: string): boolean {
    const does = BeastFoot.does[Number(key) - 1];
    if (does) { this.acts(does[0]); return true; }
    switch (key) {
      case 'Escape': this.back(); return true;
      case 'ArrowLeft': this.facing += Math.PI / 8; return true;
      case 'ArrowRight': this.facing -= Math.PI / 8; return true;
      case 'ArrowUp': case 'ArrowDown':
        if (this.form) { this.nears(key === 'ArrowUp' ? 1.15 : 1 / 1.15); }
        return !!this.form;
      case ' ': this.holds(); return true;
      case 'n': this.next(1); return true;
      case 'p': this.next(-1); return true;
      case 'o': this.looks('black'); return true;
      case 'w': this.looks('wires'); return true;
      default: return false;
    }
  }
  private keyed(e: KeyboardEvent): void {
    // A key pressed on a button is the button's own.
    if (e.ctrlKey || e.metaKey || e.altKey || (e.key === ' ' && e.target instanceof HTMLButtonElement)
      || this.foot.owns(e.target)) { return; }
    if (this.act(e.key)) { e.preventDefault(); }
  }
  private frame(now: number): void {
    const gap = Math.min(0.1, (now - this.last) / 1000), { stage, does } = this, all = BeastsPage.rounds[does];
    this.last = now;
    if (!this.still) {
      this.rounds += gap / stage.cast.lasts(0, does);
      if (all > 1) { this.rounds %= all; }
      this.foot.at(this.rounds % all / all);
    }
    const { facing, near, wires, black, rounds } = this;
    stage.draw(this.form ? [this.middle()] : this.sheet.places(), { does, rounds, facing, near, wires, black });
    requestAnimationFrame(this.frame.bind(this));
  }
  private static readonly edge = 20;
  // Where the one is seen: whatever of the page neither the side nor the foot lies over.
  private middle(): Place {
    const { clientWidth: wide, clientHeight: page } = this.page, side = this.side.panel.getBoundingClientRect(),
      foot = this.foot.panel.getBoundingClientRect();
    const over = side.left > 0, tall = Math.min(page, foot.top, over ? page : side.top);
    return { n: 0, left: 0, top: BeastsPage.edge, wide: over ? side.left : wide, tall: tall - 2 * BeastsPage.edge };
  }
}
