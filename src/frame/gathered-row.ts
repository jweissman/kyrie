import type { Choice } from '../presentation/choice-list';
import { Typography } from '../presentation/typography';
import { LockRow } from './lock-row';
import { WaysRow } from './ways-row';

// A row of a place that asks, in place of the four, for one of several rows it stands for (Gathering): one of the ways,
// one of the company to talk to, one of several acts alike, or one of what else there is to do. Each names what is
// behind it, and is said in one form, by its id: how it is called, and what it asks.
export class GatheredRow {
  // What else there is to do here (OR-13261), as More ways… is for the ways.
  static readonly things = 'place:things';
  // Whoever goes with the company, a row each at every place it came to.
  static readonly company = 'place:company';
  // Acts that differ in whom or what they are done for, one row by the act.
  private static readonly like = 'place:like:';
  private static readonly said: Record<string, { label: string; asks: string; tone: Choice['tone'] }> = {
    [this.things]: { label: 'More to do here…', asks: 'What do you do here?', tone: 'thing' },
    [this.company]: { label: 'Talk among yourselves…', asks: 'Who do you talk to?', tone: 'person' } };
  static is(id: string): boolean { return id === WaysRow.id || id in this.said || id.startsWith(this.like)
    || LockRow.is(id); }
  static alike(does: string): string { return `${this.like}${does}`; }
  static row(id: string, of: readonly Choice[]): Choice {
    if (id === WaysRow.id) { return WaysRow.row(of); }
    const { label, tone } = this.said[id] ?? { label: `${this.shared(of)}…`, tone: of[0]!.tone };
    return { id, label, tone, command: `focus:ask:${id}`, note: of.map(c => this.named(id, c, of)).join(', '),
      ...id.startsWith(this.like) ? this.acting(of[0]!) : {} };
  }
  // Of the kind that its acts are, on the same page as they would be.
  private static acting({ does, binds }: Choice): Pick<Choice, 'does' | 'binds'> {
    return { ...does ? { does } : {}, ...binds ? { binds } : {} };
  }
  static opener(id: string, of: readonly Choice[] = []): Choice | undefined {
    return id === WaysRow.id ? WaysRow.opener(of) : !of.length ? undefined
      : { ...this.row(id, of), focus: this.said[id]?.asks ?? 'Which is it to be?', children: [...of] };
  }
  // The words these acts all begin with ("Leave an offering, and ask the god's favour for…"); none where fewer than two
  // of them say anything ("Talk to…").
  static shared(of: readonly Choice[]): string {
    const [first, ...others] = of.map(c => this.act(c).split(' ')) as [string[], ...string[][]];
    const to = first.findIndex((w, i) => others.some(o => o[i] !== w)), same = to < 0 ? first : first.slice(0, to);
    return same.filter(w => !this.leading.has(w)).length < 2 ? '' : same.join(' ').replace(/([\s,:—·]| (a|an|the))+$/, '');
  }
  // An act's own words, without the thing they are said of ("The standing stone of Lugh: leave an offering").
  private static act(c: Choice): string {
    return Typography.plain(c.label).replace(/^[^:]+: (?=[a-z])/, '').replace(/^[a-z]/, x => x.toUpperCase());
  }
  private static readonly leading: ReadonlySet<string> = new Set(['a', 'an', 'the', 'for', 'to', 'on', 'of', 'with',
    '—', '·']);
  // Whoever it is, by name; what an act alike others differs from them in; anything else by its words.
  private static named(id: string, c: Choice, of: readonly Choice[]): string {
    const said = Typography.plain(c.label);
    if (id === this.company) { return said.replace(/^Talk to /, ''); }
    if (id !== this.things) {
      return this.act(c).slice(this.shared(of).length).replace(/^([\s,:—·]|(a|an|the) )+/, '');
    }
    const act = said.split(' — ')[0]!;
    return c === of[0] ? act : act.replace(/^[A-Z](?=[a-z])/, x => x.toLowerCase());
  }
}
