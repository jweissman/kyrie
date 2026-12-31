// The places within so many ways of some others, whatever the ways are and whoever may go by them: for a graph and for
// a form alike.
export class GraphReach {
  static near(ways: readonly { a: string; b: string }[], from: Iterable<string>, most = Infinity): Map<string, number> {
    const next = new Map<string, string[]>(), near = new Map([...from].map(id => [id, 0]));
    for (const { a, b } of ways) {
      next.set(a, [...next.get(a) ?? [], b]);
      next.set(b, [...next.get(b) ?? [], a]);
    }
    for (const [id, n] of near) {
      if (n >= most) { continue; }
      for (const to of next.get(id) ?? []) { if (!near.has(to)) { near.set(to, n + 1); } }
    }
    return near;
  }
}
