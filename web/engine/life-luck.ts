// The dice of a life (OR-12674). A world is the same whenever it is come into, and its draws are keyed by its seed; so
// whoever fell there and began again as the same person missed the same beast with the same ten blows. The first life a
// page begins in a world has the world's own dice; each after it has others, and so has every life in a world the site
// made ahead, where many begin.
export class LifeLuck {
  private readonly begun = new Map<string, number>();
  private readonly shared = new Set<string>();
  // A seed the site made ahead, given to a new life.
  share(seed: string): void { this.shared.add(seed); }
  of(seed: string): string | undefined {
    const before = this.begun.get(seed) ?? 0;
    this.begun.set(seed, before + 1);
    if (this.shared.has(seed)) { return `${seed}:${crypto.getRandomValues(new Uint32Array(2)).join('-')}`; }
    return before ? `${seed}:${before}` : undefined;
  }
}
