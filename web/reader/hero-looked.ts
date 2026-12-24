// Which part of someone shown is looked at now (the hand on it, a touch, a reader's focus), by its id. Kept apart from
// the page, since the page's bars stand in its head and the line that says them in its telling, two slots of the one
// frame. The id alone is kept, never the words: turned to the next of the company with the hand still on a bar, the
// line says theirs. No line left to say it, nothing is looked at.
export class HeroLooked {
  private at?: string;
  private readonly heard = new Set<() => void>();
  now = (): string | undefined => this.at;
  look(id?: string) {
    if (id === this.at) { return; }
    if (id) { this.at = id; } else { delete this.at; }
    for (const heard of this.heard) { heard(); }
  }
  subscribe = (heard: () => void): (() => void) => {
    this.heard.add(heard);
    return this.unheard.bind(this, heard);
  };
  private unheard(heard: () => void) {
    this.heard.delete(heard);
    if (!this.heard.size) { delete this.at; }
  }
}
