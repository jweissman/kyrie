// Which part of someone shown is looked at now (the hand on it, a touch, a reader's focus), by its id: of a fight's
// cards, what they are under (FightWorn). Kept apart from the page, since the part and the line that says it stand in
// two places of it. The id alone is kept, never the words. No line left to say it, nothing is looked at.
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
