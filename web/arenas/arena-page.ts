import type { Point } from 'kyr-cartographer';
import type { Arena } from './arena-types';
import { ArenaHands } from './arena-hands';
import { ArenaView } from './arena-view';
import { ArenaWords } from './arena-words';
import { Pointing } from './pointing';

// The page behind the title's sword (DR-686, OR-14119): the arenas there are, one of them drawn large, and a card for
// whatever of it is pointed at. It knows of no life and touches none.
export class ArenaPage {
  private readonly view: ArenaView;
  private readonly hands: ArenaHands;
  private readonly card = document.createElement('section');
  private readonly choice = document.createElement('nav');
  private shown!: Arena;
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
    this.view = new ArenaView(frame, () => { this.hands.again(); });
    this.hands = new ArenaHands(this.view, this.look.bind(this));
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
    void this.view.show(arena);
    for (const [i, b] of [...this.choice.children].entries()) {
      b.setAttribute('aria-pressed', String(this.arenas[i] === arena));
    }
    this.say(arena.name, [arena.asks]);
  }
  // What is at a point of the view is outlined and said; where nothing is, the arena itself.
  private look(point: Point): void {
    const all = this.shown.pointed ?? [], at = Pointing.at(all, this.view.lens.square(point));
    this.view.point(at);
    if (!at) { this.say(this.shown.name, [this.shown.asks]); return; }
    const { title, lines } = ArenaWords.of(at, all.find(p => p.what === 'room' && p.name === at.room));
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
