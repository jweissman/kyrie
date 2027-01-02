import type { ArenaPerson } from './arena-person';
import { ArenaWords } from './arena-words';

// verb: what E does there, or a press of the word itself (goes), for whoever has no keys. ways: what may be answered,
// each by its number too.
interface Offered { verb?: string; goes?: () => void; quiet?: boolean;
  ways?: readonly (readonly [string, () => void])[] }

// The card in the corner of an arena: of whatever is looked at, or of whoever walks there.
export class ArenaCard {
  readonly box = document.createElement('section');
  private said = '';
  // pressed: told as its word is, before what the word does.
  constructor(private readonly person: ArenaPerson, private readonly pressed: () => void) {
    this.box.className = 'arena-card';
    this.box.setAttribute('aria-live', 'polite');
  }
  static button(label: string, press: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', press);
    return b;
  }
  get life(): string { const { left, figures: { hp } } = this.person; return ArenaWords.left(left, hp); }
  // On a phone it is its title alone while the picture is gone about, and open for what is pressed (arenas.css).
  folds(fold: boolean): void { this.box.toggleAttribute('data-folded', fold); }
  // Said anew the next time, though it is the same.
  again(): void { this.said = ''; }
  // Whoever is hurt has that said under anything else.
  say(title: string, lines: readonly string[], { verb, goes, quiet = false, ways = [] }: Offered = {}): void {
    const { person } = this, hurt = !quiet && person.left < person.figures.hp;
    const said = [title, ...lines, verb, ...ways.map(w => w[0]), hurt && this.life].join('\n');
    if (said === this.said) { return; }
    this.said = said;
    this.box.toggleAttribute('data-quiet', quiet);
    const head = document.createElement('h1');
    head.textContent = title;
    this.box.replaceChildren(head, ...lines.map(l => ArenaCard.line(l)), ...verb ? [this.used(verb, goes)] : [],
      ...ways.map(([label, goes]) => ArenaCard.button(label, goes)),
      ...hurt ? [ArenaCard.line(`${person.name}, ${this.life}`, 'arena-life')] : []);
  }
  private used(verb: string, goes?: () => void): HTMLElement {
    const press = ArenaCard.button(verb, () => { this.pressed(); goes?.(); });
    press.className = 'arena-use';
    return press;
  }
  private static line(text: string, kind = ''): HTMLElement {
    return Object.assign(document.createElement('p'), { textContent: text, className: kind });
  }
}
