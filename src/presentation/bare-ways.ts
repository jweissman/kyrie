import type { Candidate, Situation } from './promotion';

// The ways on led with where nothing else is (Promotion.bare), before their order. With someone down, or in the dark
// with nothing to see by, only the ways back, where there are any, as nothing further in is led then for a reason
// either (Promotion.allowed): a thief of s7 with her friend senseless, the way to a healer said to lie past the beetles
// by the stair, had been led on in the dark, two rooms further in, and died there (OR-8125).
// Nor back into the dark from where it can see, where that would change nothing (CompanyLight.barren).
export class BareWays {
  static of(cands: readonly Candidate[], s: Pick<Situation, 'down' | 'dark'>): Candidate[] {
    const open = cands.filter(c => !c.barred && !c.held && (c.kind === 'way' || c.kind === 'travel')
      && !c.barren);
    const back = s.down || s.dark ? open.filter(c => c.visited !== false) : [];
    return back.length ? back : open;
  }
}
