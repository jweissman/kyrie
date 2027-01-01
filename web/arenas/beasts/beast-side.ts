import type { Form, Made } from './beast-list';
import { BeastSheet } from './beast-sheet';

// Beside the one who is shown: its name, what there is to it in numbers, and every creature made as it is, each to be
// seen as it is made itself.
export class BeastSide {
  readonly panel = Object.assign(document.createElement('aside'), { className: 'beasts-side' });
  private readonly numbers = BeastSheet.told('p', '');
  private readonly rows = document.createElement('div');
  constructor(private readonly press: (made: Made) => void) {}
  show({ name, made }: Form): void {
    this.rows.replaceChildren();
    for (const [own, title] of [[false, 'Of the books'], [true, 'The game’s own']] as const) {
      const some = made.filter(m => m.own === own);
      if (some.length) { this.rows.append(BeastSheet.told('h2', `${title}, ${some.length}`),
        ...some.map(m => this.row(m))); }
    }
    if (!made.length) { this.rows.append(BeastSheet.told('p',
      'Met in the game, and not one of the books’ creatures.')); }
    this.panel.replaceChildren(BeastSheet.told('h1', name), this.numbers, this.rows);
    this.panel.scrollTop = 0;
  }
  counts(faces: number, tall: number): void {
    const times = tall.toFixed(1);
    this.numbers.textContent = `${faces} triangles, ${times === '1.0' ? '' : `${times} times `}as tall as a person`;
  }
  // What is not drawn of it yet, or that it is made as the nearest to it there is.
  private row(made: Made): HTMLElement {
    const b = Object.assign(document.createElement('button'), { type: 'button' }), { how, lacks } = made;
    b.append(BeastSheet.told('span', made.name));
    if (how === 'passably') {
      b.append(BeastSheet.told('small', lacks.length ? `without ${lacks.join(', ')}` : 'the nearest to it'));
    }
    b.addEventListener('click', () => {
      for (const other of this.rows.querySelectorAll('button')) { other.setAttribute('aria-pressed',
        String(other === b)); }
      this.press(made);
    });
    return b;
  }
}
