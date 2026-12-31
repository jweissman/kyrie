import { AimBesides } from './aim-besides';
import type { Promoted } from './glance-types';
import type { Stop } from './led-again';
import type { Turning } from './outing';
import { Promotion, type Candidate, type Situation } from './promotion';

// How the aim followed goes on from here (the owner's trust contracts, 18 November, B: "Gold must not vanish silently
// because the route planner and local opportunity projection interpret an objective differently"). One of four is
// always so, said with the glance (Glance.continuance):
//   step:     an act of the four is the step, gold (Promotion.continued);
//   gilded:   none was, but one offered here acts on the lead's step: it is led with, gold;
//   led:      the step is here and grave (a fight, a trap, a one-way drop): led with, never gold (PB-16b), and said;
//   frontier: nothing offered acts on it: what stands is said (what bars the way, that the place has given what it
//             had), never a silent nothing; need: said with the needs too (a keeper beyond the way: Guarded).
// need: said with the needs as well, where what stands is the company's own need (AimWaits: a bed, weary).
// risk: what is led with is the aim's way on, at a risk (AimAside.led).
// was: what the page said before what is asked of the company was said after it (AimAsked): its row is known by that
// (OR-13680).
export type Continuance = { kind: 'step' | 'gilded' | 'led'; witness: string; said?: string; need?: true; risk?: true;
  was?: string } | { kind: 'frontier'; said: string; need?: true; was?: string };

// What stands where the aim's way comes to a stop further on, said from here; hands: that more of them would do;
// through: that all of its site has been seen (Stop).
export type Ended = Pick<Stop, 'said' | 'hands' | 'through'>;

// What was led with, what could be, and, where the aim's fight would end the one who goes alone, who to take along.
// out: the ways out of what the aim is about (Threshold.leaving), each a retreat; ended: what stands where its way
// comes to a stop (AimStops); risked: what holds its end across the hex already said (AimBarred.far); turn: why the
// company should turn back, and by which row (Outing).
export type Led = { acts: Promoted[]; cands: Candidate[]; s: Situation; aside?: string; out?: Set<string>;
  risked?: true; ended?: Ended; turn?: Turning | undefined };
// stop: where the aim goes no further from here, that it does not, and why (AimStops).
export type Said = { acts: Promoted[]; continuance: Continuance; stop?: Stop };
export type Aimed = { acts: Promoted[]; continuance?: Continuance; stop?: Stop };
// What a rule of the aim's order (AimOrder) says: its answer, or that the case is to be asked again as it changes it
// (a gold that is no step taken off).
export type Answer = Aimed | { again: Led };

// An answer made: the one place a row is turned gold, or what stands is said in its stead.
export class AimAnswer {
  // The marks never led in gold.
  static readonly grave: readonly string[] = ['grave', 'fight', 'trap', 'one-way'];
  // At a place where the aim may be ended one way or another (OR-11112): no act is gold, and none is recommended. And
  // where each way of ending it is to be had somewhere else (OR-13863).
  static readonly forked = 'This is where your aim is. How it ends is yours to choose.';
  static readonly either = 'How it ends is yours to choose.';
  static open(said: string): boolean { return said === this.forked || said === this.either; }
  static risky(c: Pick<Candidate, 'marks'>): boolean { return c.marks.some(m => this.grave.includes(m.kind)); }
  // Whether an act here moves the aim on, now and at no danger, and is no way or journey.
  static atHand(cands: readonly Candidate[]): boolean {
    return cands.some(c => !c.exit && c.kind !== 'travel' && c.whys.includes('advance') && !this.risky(c)
      && !c.barred && !c.held && !c.spent);
  }
  // An act gold and first, what else led after it, with what is said beside it. walk: the walk it begins, which is gold
  // in its place (AimStride).
  static gold(acts: Promoted[], step: Candidate, said?: string, walk: Candidate = step): Said {
    return this.first(Promotion.gild(walk), acts.filter(a => a.choice !== step.choice), said);
  }
  // The same of a step of the aim's between now and its own, the rest plain.
  static interim(acts: Promoted[], step: Candidate, said?: string): Said {
    return this.first(Promotion.gild(step), this.plain(acts, step.choice), said);
  }
  static first(step: Promoted, rest: Promoted[], said?: string): Said {
    return { acts: Promotion.continued([step, ...rest.filter(a => a.choice !== step.choice)].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: step.choice, ...said ? { said } : {} } };
  }
  // The row that takes up another aim, or one again, before anything else, and why: the one gold, drawn as it (its own
  // reason promises nothing, and it had been drawn plain, whoever the aim followed is to be asked of gold beside it).
  static taking(row: Promoted, rest: Promoted[], said: string): Said {
    return this.needed(this.first({ ...row, aspects: ['undertaking'] }, this.plain(rest, row.choice), said));
  }
  // What the company needs before any step of its aim: gold and first, what leads besides the aim after it, and why.
  static before(acts: Promoted[], step: Candidate, said: string): Said {
    return this.needed(this.first(Promotion.gild(step), AimBesides.of(acts), said));
  }
  // What an answer says, drawn on the page with what is wanted.
  static needed(said: Said): Said { return { ...said, continuance: { ...said.continuance, need: true } }; }
  // None gold, and why. stop: that the aim goes no further from here, held or not (AimStops).
  static stands(acts: Promoted[], said: string,
    on: { need?: true; stop?: Omit<Stop, 'said'> & Partial<Stop> } = { need: true }): Said {
    return { acts, continuance: { kind: 'frontier', said, ...on.need ? { need: true } : {} },
      ...on.stop ? { stop: { said, ...on.stop } } : {} };
  }
  // None of them gold, but for one left out.
  static plain(acts: Promoted[], but?: string): Promoted[] {
    return acts.filter(a => a.choice !== but).map(a => AimBesides.plain(a));
  }
  // The gold taken off where it is, the rest as they are; only: off that one alone.
  static ungilded(acts: Promoted[], only?: Promoted): Promoted[] {
    return acts.map(a => (only ? a === only : a.continues) ? AimBesides.plain(a) : a);
  }
}
