import type { ConditionInstance } from '../creature';
import type { Fighter } from '../model';

// What can lie on a body and wait there (DR-737, OR-14341, OR-14368), each by the condition that it is: oil; threads
// of a web; and rime. Whatever lays it, and whatever sets it off, is known by its substance and never by its name, so
// that a flask, a spell and a foe's own pot all lay the same oil.
export const substanceNames = ['oiled', 'strung', 'rimed'] as const;
export type Substance = typeof substanceNames[number];
// most: how much there can be of it. laid: the harm that lays it, where some does. sets: the harms that set it off, and
// so use it up. lifts: those that take it away, and nothing comes of it. stirs: any other harm works it further in.
// apart: what laid it does not set it off. burns: whoever it lay on burns on.
// harm: what it does as it goes off, in dice of so many sides, one for each that was laid; far: how far about, and
// more: how much further for each.
interface Kind { most: number; lasts: number; laid?: string; sets: readonly string[]; lifts?: readonly string[];
  stirs?: true; apart?: true; burns?: true; harm: string; die: number; far: number; more: number }
// How much of it lies on somebody, and what laid it first.
export interface Coat { of: Substance; laid: number; from: string }
// What has come of it that a harm met one: it was worked in, or is gone, or has gone off, and then does this.
export type Came = { coat: Coat; does: 'stirs' | 'lifts'; blast?: undefined }
  | { coat: Coat; does: 'sets'; blast: Blast };
export interface Blast { harm: string; dice: string; far: number; burns?: true }

export interface Blow { blow?: boolean; deep?: number }

export class Coats {
  // A blow that throws whoever it falls on, which is a kind of harm to what is brittle, and to nothing else.
  static readonly thrown = 'thrown';
  static readonly kinds: Readonly<Record<Substance, Kind>> = {
    oiled: { most: 4, lasts: 12, sets: ['fire'], stirs: true, burns: true, harm: 'fire', die: 6, far: 1, more: 0.3 },
    strung: { most: 2, lasts: 8, sets: ['fire'], harm: 'fire', die: 4, far: 0.8, more: 0.3 },
    rimed: { most: 3, lasts: 9, laid: 'cold', apart: true, sets: ['sonic', 'bludgeoning', this.thrown], lifts: ['fire'],
      harm: 'cold', die: 8, far: 1, more: 0.25 },
  };
  private static held(f: Fighter, of: Substance): ConditionInstance | undefined {
    return f.statuses.find(s => s.id === of);
  }
  static on(f: Fighter, of: Substance): number { return this.held(f, of)?.amount ?? 0; }
  static all(f: Fighter): Coat[] {
    return substanceNames.flatMap(of => {
      const s = this.held(f, of);
      // A half of one is not seen yet, and nothing comes of it.
      return s && (s.amount ?? 1) >= 1 ? [{ of, laid: s.amount ?? 1, from: s.source ?? of }] : [];
    });
  }
  // So much more of it, which begins its time again. What is laid on somebody who has some is still whose it was first.
  static lays(f: Fighter, { of, laid, from }: Coat): Coat {
    const { most, lasts } = this.kinds[of], s = this.held(f, of);
    const amount = Math.min(most, (s?.amount ?? 0) + laid);
    if (s) { Object.assign(s, { amount, remaining: lasts }); } else {
      f.statuses.push({ id: of, remaining: lasts, clock: 'owner-turn', amount, source: from });
    }
    return { of, laid: amount, from: s?.source ?? from };
  }
  // It wears off by so much as leaves that.
  static thins(f: Fighter, of: Substance, to: number): void {
    const s = this.held(f, of);
    if (s && to > 0) { s.amount = to; } else { this.wipes(f, of); }
  }
  static wipes(f: Fighter, of: Substance): void { f.statuses = f.statuses.filter(s => s.id !== of); }
  // A harm of a kind, or a throw, has met somebody. by: what did it, by which what it lays is known. blow: whether it
  // was struck or cast, and not a wound or a fire that goes on, which works nothing in. deep: how much such a harm
  // lays.
  static meets(f: Fighter, harm: string, by: string, { blow = true, deep = 1 }: Blow = {}): Came[] {
    const out: Came[] = [];
    for (const coat of this.all(f)) {
      const { sets, lifts, stirs, laid, apart } = this.kinds[coat.of];
      if (sets.includes(harm) && !(apart && coat.from === by)) { out.push({ coat, does: 'sets', blast: this.blast(coat) }); this.wipes(f, coat.of); }
      else if (lifts?.includes(harm)) { out.push({ coat, does: 'lifts' }); this.wipes(f, coat.of); }
      else if (blow && stirs && !laid && harm !== this.thrown && coat.laid < this.kinds[coat.of].most) {
        out.push({ coat: this.lays(f, { ...coat, laid: 1 }), does: 'stirs' });
      }
    }
    for (const of of substanceNames) {
      if (this.kinds[of].laid !== harm) { continue; }
      out.push({ coat: this.lays(f, { of, laid: deep, from: by }), does: 'stirs' });
    }
    return out;
  }
  private static blast({ of, laid }: Coat): Blast {
    const { harm, die, far, more, burns } = this.kinds[of], many = Math.floor(laid);
    return { harm, dice: `${many}d${die}`, far: far + more * many, ...burns && { burns } };
  }
  // What is carried on from one to the next by whatever goes on from them: of each, a half, and one at the least.
  static carried(f: Fighter): Coat[] {
    return this.all(f).map(c => ({ ...c, laid: Math.max(1, Math.floor(c.laid / 2)) }));
  }
}
