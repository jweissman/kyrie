import type { PlaySession } from '../../src/session/play-session';

// The world as the company's holdings are read from it: who holds what, of what kind, and who is of the company.
export type Holdings = Pick<PlaySession['campaign']['world'], 'related' | 'one' | 'test'>;
// What the company carries, read from its holdings alone (no world started: test/small/expedition-selling).
export class QuantityHoldings {
  // How many of a kind the company carries, whoever of it carries them (OR-8016: a companion's torches, bought into
  // their pack, were not counted, and a company that wanted two bought eight).
  static count(w: Holdings, kind: string): number {
    return w.related('ownedItem').filter(r => this.ours(w, r.args[1]!) && w.one('itemKind', r.args[0]!) === kind).length;
  }
  // Whether a holder is the company or one of it (the rules' carries: memberOf).
  static ours(w: Holdings, holder: string): boolean {
    return holder === 'party' || /^region__party/.test(holder)
      || w.test({ kind: 'call', name: 'memberOf', args: [holder, 'party'] });
  }
}
