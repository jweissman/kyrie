// Whoever a fact names, as a placement not yet in the world has them. own: somebody or something of its own, whom
// nobody else can have yet. lent: one of the world's, bound to the placement as it is placed, and so any of its kind.
// said: one the whole world knows by that name (kept: never lent). any: not known until it is played.
export type Term = { is: 'own' | 'said' | 'lent'; id: string; type?: string; kept?: true } | { is: 'any' };
export type Bound = ReadonlyMap<string, Term>;
// Whoever reads a name: a question's asker, or a part of a placement.
export interface Naming { term(x: string): Term }
export interface Told { name: string; args: readonly Term[] }

export class Terms {
  static readonly any: Term = { is: 'any' };
  // Somebody or something of the placement's, whichever it is.
  static readonly own: Term = { is: 'own', id: '*' };
  static of(x: string, bound: Bound, names: Naming): Term { return bound.get(x) ?? names.term(x); }
  // Two that may be the same one, and the more that is then known of it; none where they cannot be.
  static met(a: Term, b: Term): Term | undefined {
    if (a.is === 'any') { return b; }
    if (b.is === 'any') { return a; }
    if (a.is === 'own' || b.is === 'own') {
      return a.is !== b.is ? undefined : a.id === '*' ? b : a.id === b.id || b.id === '*' ? a : undefined;
    }
    if (a.is === 'said' && b.is === 'said') { return a.id === b.id ? a : undefined; }
    if (a.type && b.type && a.type !== b.type) { return undefined; }
    return a.kept || b.kept ? undefined : a.is === 'said' ? a : b;
  }
}
