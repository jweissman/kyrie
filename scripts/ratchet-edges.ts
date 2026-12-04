export class RatchetEdges {
  static measure(kept: Record<string, number>, edges: readonly string[]): Record<string, number> {
    const present = new Set(edges);
    const added = edges.filter(edge => !(edge in kept) || kept[edge] !== 1);
    if (added.length) { throw new Error(`New forbidden edges: ${added.join(', ')}`); }
    return Object.fromEntries(Object.keys(kept).map(edge => [edge, present.has(edge) ? 1 : 0]));
  }
  static present(kept: Record<string, number>): string[] {
    return Object.entries(kept).filter(([, value]) => value === 1).map(([edge]) => edge);
  }
}