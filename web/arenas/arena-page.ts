import type { Point, Pointed } from 'kyr-cartographer';
import { ArenaGround } from './arena-ground';
import { ArenaHands } from './arena-hands';
import { ArenaPicked } from './arena-picked';
import type { Arena } from './arena-types';
import { ArenaView } from './arena-view';
import { ArenaWalk } from './arena-walk';
import { ArenaWords } from './arena-words';

// The page behind the title's sword (DR-686, OR-14119): the arenas there are, one of them drawn large, somebody who
// walks about in it, and a card for whatever of it is pointed at. It knows of no life and touches none.
export class ArenaPage {
  private readonly view: ArenaView;
  private readonly hands: ArenaHands;
  private readonly card = document.createElement('section');
  private readonly choice = document.createElement('nav');
  private shown!: Arena;
  private walk!: ArenaWalk;
  // Whether what is looked at is what whoever walks there stands by, the keys having walked them last.
  private byKeys = false;
  constructor(page: HTMLElement, private readonly arenas: readonly Arena[], private readonly leave: () => void) {
    const frame = document.createElement('div'), away = this.button('Back', leave);
    away.setAttribute('aria-label', 'Back to the title');
    frame.className = 'arena-frame';
    this.card.className = 'arena-card';
    this.card.setAttribute('aria-live', 'polite');
    this.choice.className = 'arena-choice';
    this.choice.setAttribute('aria-label', 'The arenas');
    away.classList.add('arena-away');
    this.choice.append(...arenas.map(a => this.button(a.name, () => { this.show(a); })));
    page.append(frame, this.choice, this.card, away);
    this.view = new ArenaView(frame, this.moved.bind(this));
    this.hands = new ArenaHands(this.view, { look: this.look.bind(this), press: this.press.bind(this),
      walk: this.walked.bind(this), moved: () => { this.fold(); } });
    window.addEventListener('keydown', this.keyed.bind(this));
    this.show(arenas[0]!);
  }
  private button(label: string, press: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', press);
    return b;
  }
  private keyed(e: KeyboardEvent): void { if (e.key === 'Escape') { e.preventDefault(); this.leave(); } }
  show(arena: Arena): void {
    this.shown = arena;
    this.walk = new ArenaWalk(new ArenaGround(arena), arena.start.at);
    void this.view.show(arena, this.walk);
    for (const [i, b] of [...this.choice.children].entries()) {
      b.setAttribute('aria-pressed', String(this.arenas[i] === arena));
    }
    this.say(arena.name, [arena.asks]);
    this.fold(false);
  }
  // On a phone the card is its title alone while the picture is gone about, and open for what is pressed (arenas.css).
  private fold(fold = true): void { this.card.toggleAttribute('data-folded', fold); }
  private moved(): void { if (this.byKeys) { this.beside(); } else { this.hands.again(); } }
  private look(point: Point): void {
    this.byKeys = false;
    this.told(ArenaPicked.at(this.shown.pointed ?? [], this.view.lens.square(point), this.view.lens.scale));
  }
  // The floor pressed is walked to; a thing pressed is only looked at.
  private press(point: Point): void {
    this.look(point);
    const at = this.view.lens.square(point), thing = ArenaPicked.at(this.shown.pointed ?? [], at, this.view.lens.scale);
    this.fold(!thing);
    if (thing && thing.what !== 'room') { return; }
    if (this.walk.to(at)) { this.go(); }
  }
  private walked(to: Point): void {
    this.walk.head(to);
    if (to[0] || to[1]) { this.byKeys = true; this.go(); }
  }
  private go(): void { this.view.lens.follow = this.walk.at; this.view.wake(); }
  // By the keys, what they stand by is what is looked at.
  private beside(): void { this.told(ArenaPicked.by(this.shown.pointed ?? [], this.walk.at, this.walk.facing)); }
  // What is looked at is outlined and said; where nothing is, the arena itself.
  private told(at?: Pointed): void {
    this.view.point(at);
    if (!at) { this.say(this.shown.name, [this.shown.asks]); return; }
    const { title, lines } = ArenaWords.of(at, this.shown.pointed?.find(p => p.what === 'room' && p.name === at.room));
    this.say(title, lines);
  }
  private said = '';
  private say(title: string, lines: readonly string[]): void {
    const said = [title, ...lines].join('\n');
    if (said === this.said) { return; }
    this.said = said;
    const head = document.createElement('h1');
    head.textContent = title;
    this.card.replaceChildren(head, ...lines.map(l => {
      const p = document.createElement('p');
      p.textContent = l;
      return p;
    }));
  }
}
