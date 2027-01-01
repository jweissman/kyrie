import type { Point, Pointed } from 'kyr-cartographer';
import { ArenaGround } from './arena-ground';
import { ArenaHands } from './arena-hands';
import { ArenaPicked } from './arena-picked';
import type { ArenaLayer } from './arena-layer';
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
  private shown?: Arena;
  private walk?: ArenaWalk;
  // Whether what is looked at is what whoever walks there stands by, the keys having walked them last.
  private byKeys = false;
  constructor(page: HTMLElement, private readonly arenas: readonly Arena[], private readonly leave: () => void,
    layers: readonly ArenaLayer[] = []) {
    const frame = document.createElement('div'), away = this.button('Back', leave);
    away.setAttribute('aria-label', 'Back to the title');
    frame.className = 'arena-frame';
    this.card.className = 'arena-card';
    this.card.setAttribute('aria-live', 'polite');
    this.choice.className = 'arena-choice';
    this.choice.setAttribute('aria-label', 'The arenas');
    away.classList.add('arena-away');
    this.choice.append(...arenas.map(a => this.button(a.name, () => { this.named(a); })));
    page.append(frame, this.choice, this.card, away);
    this.view = new ArenaView(frame, this.moved.bind(this), layers);
    this.hands = new ArenaHands(this.view, { look: this.look.bind(this), press: this.press.bind(this),
      walk: this.walked.bind(this), moved: this.fold.bind(this) });
    window.addEventListener('keydown', this.keyed.bind(this));
    // A site built without its pictures has none to show, and says so.
    if (arenas[0]) { this.show(arenas[0]); } else { this.say('No arena has been drawn here.', []); }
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
    this.words();
  }
  // Its name pressed: what it asks said again, and the whole of it seen, or whoever walks there again.
  private named(arena: Arena): void {
    if (arena !== this.shown) { this.show(arena); return; }
    this.words();
    this.view.whole();
  }
  // What an arena asks of whoever is in it, said on coming in, and again when its name is pressed, and gone in a while
  // or as the picture is moved. The corner is otherwise the walker's own: who they are, in a line.
  private static readonly lasting = 7000;
  private words(): void {
    const { shown } = this;
    if (!shown) { return; }
    this.view.point();
    this.say(shown.name, [shown.asks]);
    this.fold(false);
    clearTimeout(this.until);
    this.until = window.setTimeout(this.rest.bind(this), ArenaPage.lasting);
  }
  private until = 0;
  private rest(): void {
    clearTimeout(this.until);
    this.until = 0;
    this.say(ArenaWords.walker, []);
  }
  // On a phone the card is its title alone while the picture is gone about, and open for what is pressed (arenas.css).
  private fold(fold = true): void {
    if (fold && this.until) { this.rest(); }
    this.card.toggleAttribute('data-folded', fold);
  }
  private moved(): void { if (this.byKeys) { this.beside(); } else { this.hands.again(); } }
  private look(point: Point): void {
    this.byKeys = false;
    this.told(this.under(point));
  }
  private under(point: Point): Pointed | undefined {
    return ArenaPicked.at(this.shown?.pointed ?? [], this.view.lens.square(point), this.view.lens.scale);
  }
  // The floor pressed is walked to; a thing pressed is only looked at.
  private press(point: Point): void {
    this.look(point);
    const thing = this.under(point);
    this.fold(!thing);
    if (thing && thing.what !== 'room') { return; }
    if (this.walk?.to(this.view.lens.square(point))) { this.go(); }
  }
  private walked(to: Point): void {
    this.walk?.head(to);
    if (to[0] || to[1]) { this.byKeys = true; this.go(); }
  }
  private go(): void { this.view.lens.follow = this.walk?.at; this.view.wake(); }
  // By the keys, what they stand by is what is looked at.
  private beside(): void {
    const { walk, shown } = this;
    if (walk) { this.told(ArenaPicked.by(shown?.pointed ?? [], walk.at, walk.facing)); }
  }
  // What is looked at is outlined and said; where nothing is, the arena itself.
  private told(at?: Pointed): void {
    const { shown } = this;
    this.view.point(at);
    // The arena's own words stand their while with nothing pointed at.
    if (!at) { if (!this.until) { this.rest(); } return; }
    clearTimeout(this.until);
    this.until = 0;
    const { title, lines } = ArenaWords.of(at, shown?.pointed?.find(p => p.what === 'room' && p.name === at.room));
    this.say(title, lines);
  }
  private said = '';
  private say(title: string, lines: readonly string[]): void {
    const said = [title, ...lines].join('\n');
    if (said === this.said) { return; }
    this.said = said;
    this.card.toggleAttribute('data-quiet', title === ArenaWords.walker);
    const head = document.createElement('h1');
    head.textContent = title;
    this.card.replaceChildren(head, ...lines.map(l => {
      const p = document.createElement('p');
      p.textContent = l;
      return p;
    }));
  }
}
