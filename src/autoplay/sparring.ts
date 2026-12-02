import type { Reading, Strength, Weakness } from './yard';

// What a master-at-arms would make of a build read by the yard's ladder (Yard.read), in three sentences at most: how
// far up the ladder it stands, how a win goes, and what it is strong in and weak to. A spec-level reading for now (the
// owner, 1 December: the analysis waits on fights fast enough to run it as an act; OR-6305 is its act and its page).
export class Sparring {
  // The reading in words, by the one who made it.
  static words(r: Reading, master: string): string {
    return [this.standing(r, master), this.way(r), this.verdict(r.strengths, r.weaknesses)].filter(Boolean).join(' ');
  }
  private static standing(r: Reading, master: string): string {
    if (r.stands < 0) { return `${master} stops after the first bout: even ${this.rung(r, 0)} would give you trouble.`; }
    return r.falls !== undefined
      ? `${master} reckons you would see off ${this.rung(r, r.stands)}, but not ${this.rung(r, r.falls)}.`
      : `${master} reckons you would see off ${this.rung(r, r.stands)}, and has nothing worse to set against you.`;
  }
  private static rung(r: Reading, i: number): string { return r.ladder.rungs[i]!.says; }
  private static said(kind: string): string { return this.harms[kind] ?? kind; }
  private static up(t: string): string { return t.replace(/^./, ch => ch.toUpperCase()); }
  private static way(r: Reading): string {
    if (r.rounds === undefined) { return ''; }
    const dealt = this.most(r.dealt), taken = this.most(r.taken), rounds = Math.max(1, Math.round(r.rounds));
    const how = `A win takes you ${rounds === 1 ? 'a single round' : `about ${this.number(rounds)} rounds`}`;
    if (dealt && dealt === taken) { return `${how}, giving and taking mostly ${this.said(dealt)}.`; }
    return `${how}${dealt ? `, mostly by ${this.said(dealt)}` : ''}`
      + `${taken ? `; ${this.said(taken)} hurt you most` : ''}.`;
  }
  // What it is strong in, then weak to, in one sentence: "Hard to strike, but no answer to armour."
  private static verdict(s: Strength[], w: Weakness[]): string {
    const strong = this.list(s.map(x => this.strengths[x])), weak = this.list(w.map(x => this.weaknesses[x]));
    if (strong && weak) { return `${this.up(strong)}, but ${weak}.`; }
    return strong ? `${this.up(strong)}; no weakness shows yet.` : weak ? `${this.up(weak)}.` : 'No weakness shows yet.';
  }
  private static list(said: string[]): string {
    return said.length < 2 ? said[0] ?? '' : `${said.slice(0, -1).join(', ')} and ${said.at(-1)!}`;
  }
  private static most(by: Record<string, number>): string | undefined {
    return Object.entries(by).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))[0]?.[0];
  }
  static readonly strengths: Record<Strength, string> = { hard: 'hard to strike', quick: 'quick to act',
    swift: 'quick to finish a foe' };
  static readonly weaknesses: Record<Weakness, string> = { armour: 'no answer to armour',
    many: 'too many at once', slow: 'slow to act', soft: 'easily struck', slight: 'slow to finish a foe' };
  static readonly harms: Record<string, string> = { slashing: 'cuts', piercing: 'thrusts and bites',
    bludgeoning: 'blows', bleed: 'bleeding', fire: 'fire', cold: 'cold', lightning: 'lightning', acid: 'acid',
    poison: 'poison', necrotic: 'withering', radiant: 'holy light', thunder: 'thunder', psychic: 'the mind',
    force: 'force', true: 'harm' };
  private static number(n: number): string {
    return ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
      'twelve'][n] ?? String(n);
  }
}
