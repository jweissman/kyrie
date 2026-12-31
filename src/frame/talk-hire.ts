import type { CampaignView } from '../campaign-view';
import type { Talk } from '../presentation/attending';
import type { Leaf } from '../presentation/fold';
import type { Choice } from '../presentation/choice-list';
import { RecruitSaid } from '../presentation/recruit-said';
import { SpeechOwed } from '../presentation/speech-owed';
import type { Owed } from '../presentation/speech-turns';
import { Typography } from '../presentation/typography';
import { Words } from '../presentation/words';
import type { TalkLine } from './talk-lines';
import { TalkPages, type Ordered } from './talk-pages';

// The talk of somebody who would come along, as the question asks it (OR-13996): the rows that take them on lead what
// can be said, and what they have yet to say waits behind (at 390 the card of all they can do, and "Ask Caradoc to go
// on", had been the whole of the page; "Ask Caradoc to join the company" was found by scrolling). Who they are, their
// terms and what they are good at are told over the rows (RecruitSaid.card); the rest of it is a page of the talk's
// own, behind a row.
export class TalkHire {
  static readonly brings = 'talk:brings';
  static readonly command = `focus:ask:${this.brings}`;
  // The rules they raise it by (data/rules/bonds.kyr), told with who raised it: raises_share@giles,party.
  private static readonly raises: readonly string[] = ['raises_share', 'raises_share_home'];
  private static readonly taking: readonly string[] = ['recruit', 'offer_share'];
  // The rows that take them on: for a week, and on a share.
  static rows(all: Choice[], { subject }: Talk): Choice[] {
    return subject.recruit ? this.taking.flatMap(does => all.find(c => c.does === does) ?? []) : [];
  }
  // The one of them that gives its place to nothing: the first that can be done. Where the aim's step has a row of the
  // page too, both had stood before the one question that bears a colour, a page on (OR-14163).
  // (others: what else there keeps its place.)
  static kept(taking: Choice[], ...others: Choice[][]): Choice[] {
    return [...taking.filter(c => !c.disabled).slice(0, 1), ...others.flat()];
  }
  static owed(owed: Owed | undefined, who: string, taking: Choice[]): { on?: Choice; past: Choice[] } {
    const { on, past } = SpeechOwed.rows(owed, who);
    return on && !taking.length ? { on, past } : { past: [...on ? [on] : [], ...past] };
  }
  // What can be said, the rows that take them on first of it, and the page of what they can do after them; only what
  // the aim followed asks of them stands before.
  static ordered(said: Ordered, taking: Choice[], { subject }: Talk, replies: Record<string, Leaf[]>): Ordered {
    if (!taking.length) { return said; }
    const rest = said.order.filter(c => c === 'trade' || !taking.some(t => t.id === c.id));
    const aimed = rest.filter(c => c !== 'trade' && TalkPages.hues(replies[c.id]).includes('undertaking'));
    return { own: said.own, order: [...aimed, ...taking, { id: this.brings, label: `What ${Words.given(subject.name)} can do`,
      tone: 'person', command: this.command }, ...rest.filter(c => !aimed.includes(c))] };
  }
  // What one who goes with the company has asked of it, in their words again, where nothing has passed in the talk
  // since: turned to a while after, two answers had stood on the page and no question (OR-13996).
  static put(campaign: CampaignView | undefined, who: string, all: Choice[]): TalkLine[] {
    if (!all.some(c => c.does === 'grant_share')) { return []; }
    const text = campaign?.history.flatMap(e => e.perceptions ?? [])
      .findLast(p => this.raisedBy(who, p.id))?.text;
    return text ? [{ kind: 'telling', text: Typography.curl(text) }] : [];
  }
  private static raisedBy(who: string, id: string): boolean {
    const [rule, by] = id.split('@');
    return this.raises.includes(rule!) && by?.split(',')[0] === who;
  }
  // What that page tells, a line each.
  static told({ subject: { recruit } }: Talk): TalkLine[] {
    return recruit ? RecruitSaid.whole(recruit).map(text => ({ kind: 'telling', text })) : [];
  }
}
