// A line to write a note in, put in the card (ArenaNotes): Enter keeps what is written, Escape leaves it, and so does
// whoever turns to something else with nothing written. While it is there, no key does anything else.
export class ArenaNoteLine {
  private readonly line = document.createElement('input');
  private open = true;
  constructor(card: HTMLElement, title: string, private readonly done: (word?: string) => void) {
    const { line } = this, head = document.createElement('h1');
    head.textContent = title;
    Object.assign(line, { type: 'text', className: 'arena-note', maxLength: 300 });
    line.setAttribute('aria-label', 'Your note');
    line.addEventListener('keydown', this.keyed.bind(this));
    line.addEventListener('blur', () => { this.ends(line.value.trim()); });
    card.replaceChildren(head, line);
    line.focus();
  }
  private keyed(e: KeyboardEvent): void {
    e.stopPropagation();
    if (e.key === 'Enter') { this.ends(this.line.value.trim()); }
    if (e.key === 'Escape') { e.preventDefault(); this.ends(); }
  }
  // Once: put away, the line is left as well.
  private ends(word?: string): void {
    if (!this.open) { return; }
    this.open = false;
    this.done(word);
  }
}
