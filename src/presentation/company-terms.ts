import { Counted } from '../counted';
import { Calendar, FictionalTime } from '../time';
import type { Bargain } from './campaign-reading';
import { Words } from './words';

// On what terms somebody goes with the company (DR-673; people.kyr's hiredUntil, onShare), as their page says it: until
// when, for what, and what it would cost to leave them here or to part with them, before either is pressed. Said of
// what the world has of it (CampaignReading.bargain), so that no page keeps an account of its own.
export interface Terms {
  // Who they are to the world, whom the acts and a talk with them name.
  who: string;
  // Their terms in a sentence; and, on the page the two acts are on, what comes of each.
  said: string; waits: string; parts: string;
  // Beside each act, what it costs.
  wait: string; part: string;
  // Why the company cannot part with them now, where it cannot.
  owing?: string;
}
export class CompanyTerms {
  // A week's wage, which whoever is on a share has at parting (people.kyr's pay_off).
  static readonly wage = 6;
  static readonly weekly = 'for a week';
  static of(b: Bargain, name: string): Terms {
    const left = b.owed ? undefined : this.left(b);
    return { who: b.who, said: this.said(b), wait: b.bad ? 'a bad place to be left in' : 'costs nothing',
      part: b.owed ? `${this.wage} coin` : left ? 'costs no coin' : 'costs nothing',
      waits: this.waits(b, Words.given(name)), parts: this.parts(b, left),
      ...b.owed && b.coin < this.wage ? { owing: `${this.wage} coin at parting, and you have ${b.coin}` } : {} };
  }
  private static waits(b: Bargain, first: string): string {
    const { he, him, many } = this.called(b);
    return `If ${first} waits, ${he} ${many ? 'stay' : 'stays'} here${this.until(b)}, and you can come back for ${him}.`
      + (b.bad ? ` ${Words.upper(he)} would be alone here.` : '');
  }
  private static parts(b: Bargain, left?: string): string {
    const { he, many } = this.called(b), [keeps, leaves, carries, is] = many
      ? ['keep', 'leave', 'carry', 'are'] : ['keeps', 'leaves', 'carries', 'is'];
    return `If you part, ${he} ${left ? `${keeps} the coin for the ${left} left, ` : ''}${this.off(b, many)}, and `
      + `${leaves} you what ${he} ${carries} of yours.${b.owed ? ` On a share, ${he} ${is} owed a week’s wage, ${this.wage} coin.` : ''}`;
  }
  // What a hire buys, beside its coin on the row that pays it.
  static asked(b: Pick<Bargain, 'andShare' | 'weekly'>): string | undefined {
    return b.andShare ? 'and a share' : b.weekly ? this.weekly : undefined;
  }
  // The terms alone: "With you until 7 Harvest, for 6 coin."
  static said(b: Bargain): string {
    if (b.onShare) { return 'On a share: an equal part of all the coin you come by.'; }
    const paid = b.hire ? `for ${b.hire} coin` : 'for nothing but the company';
    if (b.until > 0) {
      if (b.until <= b.now) { return 'The week is out, and the next town is where you part.'; }
      return [`With you until ${this.day(b)}, ${paid}.`, ...b.until - b.now <= 144 ? ['This is the last day of it.'] : [],
        ...b.asks ? ['Has asked you for a share, and waits to be answered.'] : []].join(' ');
    }
    return b.hire ? `With you ${paid}, for as long as you go on.`
      : `Here for ${this.called(b).his} own reason, and owed nothing.`;
  }
  // Where one left waiting is, and until when: "waiting at the inn until 7 Harvest".
  static waiting(b: Bargain): string { return `waiting${b.at ? ` at ${b.at.label}` : ''}${this.until(b)}`; }
  private static until(b: Bargain): string {
    return !b.onShare && b.until > b.now ? ` until ${this.day(b)}` : '';
  }
  // How much of their week is left, in days, after "the": "three days", and "day" of the last.
  private static left(b: Bargain): string | undefined {
    if (b.onShare || b.until <= b.now) { return undefined; }
    const days = Math.ceil((b.until - b.now) / 144);
    return days === 1 ? 'day' : `${Counted.words[days] ?? days} days`;
  }
  private static off({ home, here }: Bargain, many: boolean): string {
    const goes = many ? 'go' : 'goes';
    return !home ? `${goes} no further with you` : home.id === here ? `${many ? 'stay' : 'stays'} here`
      : `${goes} back to ${home.label}`;
  }
  private static day(b: Bargain): string {
    return b.start ? Calendar.short(b.start, b.until) : `day ${FictionalTime.day(b.until)}`;
  }
  private static called({ pronoun }: Bargain): { he: string; him: string; his: string; many: boolean } {
    const [he, him, his] = pronoun === 'he' ? ['he', 'him', 'his'] : pronoun === 'she' ? ['she', 'her', 'her']
      : pronoun === 'it' ? ['it', 'it', 'its'] : ['they', 'them', 'their'];
    return { he: he!, him: him!, his: his!, many: he === 'they' };
  }
}
