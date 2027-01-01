import type { BeastList, Form } from './beast-list';
import type { Place } from './beast-stage';

// All of them at once, each in a cell with its name and how many creatures are made as it is, under the name of its
// kind; and at the foot those that have no body yet.
export class BeastSheet {
  readonly panel = Object.assign(document.createElement('div'), { className: 'beasts-sheet' });
  private readonly cells: readonly HTMLElement[];
  constructor(list: BeastList, private readonly press: (form: Form) => void) {
    const told = BeastSheet.told('p', [[false, 'of the books’'], [true, 'of the game’s own']].map(([own, whose]) =>
      `${list.count(!!own).join(` ${String(whose)} `)}`).join(' and ')
      + ' creatures are made as one of these. The number by each is how many.');
    this.panel.append(told);
    const cells: HTMLElement[] = [];
    for (const { name, forms } of list.kinds) {
      const grid = Object.assign(document.createElement('div'), { className: 'beasts-grid' });
      grid.append(...forms.map(f => this.cell(f)));
      for (const cell of grid.children) { cells.push(cell as HTMLElement); }
      this.panel.append(BeastSheet.told('h2', name), grid);
    }
    this.cells = cells;
    const wanting = document.createElement('dl');
    for (const [what, names] of list.wanting) {
      wanting.append(BeastSheet.told('dt', `${names.length} for want of ${what}`),
        BeastSheet.told('dd', names.join('; ')));
    }
    this.panel.append(BeastSheet.told('h2', 'Not made yet'), wanting);
  }
  static told(tag: string, text: string): HTMLElement {
    return Object.assign(document.createElement(tag), { textContent: text });
  }
  private cell(form: Form): HTMLElement {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'beasts-cell' }),
      name = BeastSheet.told('span', form.name);
    name.append(BeastSheet.told('b', form.made.length ? String(form.made.length) : ''));
    b.append(name);
    b.addEventListener('click', () => { this.press(form); });
    return b;
  }
  focus(n: number): void { this.cells[n]?.focus(); }
  // Where on the page those are who can be seen now, over their names.
  places(): Place[] {
    const all = this.panel.getBoundingClientRect(), out: Place[] = [];
    for (const [n, cell] of this.cells.entries()) {
      const { left, top, width, height } = cell.getBoundingClientRect(), tall = height - 32;
      if (top < all.bottom && top + tall > all.top) { out.push({ n, left, top, wide: width, tall }); }
    }
    return out;
  }
}
