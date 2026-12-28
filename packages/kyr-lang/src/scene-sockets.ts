// What a script needs from where it stands, said in its front matter (`bound:`), and what kind of brick it is
// (OR-11104; DR-396). A brick is a situation of the library written as a script:
//   order: situation                       (a complication, a situation or a frame: it holds bricks of a lower order)
//   stakes: livelihood, legitimacy         (what may be lost or won in it: SceneSockets.stakes, DR-323's list)
//   bound:
//     home: the house, a place
//     keeper: the keeper
//     near: somebody in the town, or nobody
//     snag: a complication of belonging
// Each entry is a socket: its name, what it is called until it is filled, and its kind, a person where none is said.
// `an item` is a thing that can be carried. `or nobody` may be left empty. `a mark` is a relation of whoever stages it,
// which it makes so. `never literate` keeps out whoever the rules call that, whose own words would deny it (asker:
// somebody who goes with you, never literate). A brick's socket for another brick is a staging of its own (Stage … of
// any complication about belonging), at its first place.
export interface Socket {
  id: string; name: string; type: string; optional?: true; never?: string; any?: { order: string; about: string };
}
export interface Brick { order: string; stakes: string[] }
export class SceneSockets {
  static readonly orders: readonly string[] = ['complication', 'situation', 'frame'];
  static readonly stakes: readonly string[] = ['subsistence', 'safety', 'liberty', 'belonging', 'livelihood',
    'possession', 'passage', 'legitimacy', 'truth', 'preservation', 'transformation', 'discovery'];
  private static readonly kinds: Record<string, string> = { 'a person': 'group', 'a place': 'place', 'a way': 'passage',
    'a thing': 'thing', 'an item': 'item', 'a mark': 'relation' };
  // The sockets of a front matter's `bound:` line, in the order written.
  static of(words: string | undefined): Socket[] {
    return [...(words ?? '').matchAll(/([\w-]+)\s*\(([^)]*)\)/g)].map(m => this.socket(m[1]!, m[2]!.trim()));
  }
  private static socket(id: string, words: string): Socket {
    const brick = /^an?\s+(\w+)\s+of\s+(\w+)$/.exec(words);
    if (brick && this.orders.includes(brick[1]!)) {
      return { id, name: words, type: 'brick', any: { order: brick[1]!, about: brick[2]! } };
    }
    const parts = words.split(/,\s*/), optional = parts.length > 1 && parts.at(-1) === 'or nobody' && !!parts.pop();
    const never = parts.length > 1 ? /^never (\w+)$/.exec(parts.at(-1)!)?.[1] : undefined;
    if (never) { parts.pop(); }
    const type = parts.length > 1 ? this.kinds[parts.at(-1)!] : undefined;
    if (type) { parts.pop(); }
    return { id, name: parts.join(', '), type: type ?? 'group', ...optional ? { optional } : {},
      ...never ? { never } : {} };
  }
  // The brick a front matter says its script is, and nothing where it says no order.
  static brick(front: Record<string, string>): Brick | undefined {
    return front.order ? { order: front.order.trim(), stakes: this.list(front.stakes) } : undefined;
  }
  static list(words = ''): string[] { return words.split(',').map(w => w.trim()).filter(Boolean); }
  // Whether a brick of one order may hold one of another.
  static holds(order: string, inner: string | undefined): boolean {
    return !!inner && this.orders.indexOf(inner) < this.orders.indexOf(order);
  }
  // The first thing a front matter says wrongly of its brick or its sockets, the key it says it under, and the socket.
  static wrong(front: Record<string, string>): { key: string; name?: string; said: string } | undefined {
    const brick = this.brick(front), sockets = this.of(front.bound), inner = sockets.filter(s => s.any);
    if (brick && !this.orders.includes(brick.order)) {
      return { key: 'order', said: `${brick.order}: no order of brick (${this.orders.join(', ')})` };
    }
    const asked = [...(brick?.stakes ?? []).map(stake => ({ key: 'stakes', name: stake, stake })),
      ...inner.map(s => ({ key: 'bound', name: s.id, stake: s.any!.about }))];
    const odd = asked.find(a => !this.stakes.includes(a.stake));
    if (odd) { return { key: odd.key, name: odd.name, said: `${odd.stake}: no stake (${this.stakes.join(', ')})` }; }
    if (brick && !brick.stakes.length) { return { key: 'order', said: 'a brick says its stakes (stakes: livelihood)' }; }
    const high = inner.find(s => !brick || !this.holds(brick.order, s.any!.order));
    if (high) {
      return { key: 'bound', name: high.id, said: `${high.id} (${high.name}): ${brick
        ? `a ${brick.order} holds only bricks of a lower order`
        : 'a script holds a brick only where it says its own order (order: situation)'}` };
    }
    return inner.length && !this.place(sockets) ? { key: 'bound', name: inner[0]!.id,
      said: `${inner[0]!.id}: a brick stands at a place, and this script is bound to none (home (the house, a place))` }
      : undefined;
  }
  // Where it stands: the first of its places.
  static place(sockets: readonly Socket[]): string | undefined { return sockets.find(s => s.type === 'place')?.id; }
  // The staging that fills a socket for a brick.
  static staging(socket: Socket, place: string): string {
    const { order, about } = socket.any!;
    return `Stage ${socket.id} ${JSON.stringify(socket.name)} of any ${order} about ${about} at ${place} { }`;
  }
}
