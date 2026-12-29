import { Counted } from '../counted';
import { Attending } from './attending';
import type { Choice } from './choice-list';
import { NamedIn } from './named-in';
import { SceneModel } from './scene';
import type { Screen } from './screen-types';
import { Typography } from './typography';
import { Words } from './words';

// People of the place whom no row of it reaches: nothing can be done with them, and nothing said to them but goodbye,
// so that talking to them is not offered (Attending.opener; the owner, 9 November). A page had said each of them "is
// here" all the same, one in four of all it told of so, and blind players went from page to page after a row that
// was on none (DR-500). They are told of in words that promise no talk, and that say why there is none (OR-13150): who
// is kept from the company by a danger it must answer first (Screen's held), who has spoken with it and has no more to
// say, and who has never spoken with it, of whom "has nothing to say to you now" was said on the first page they were
// ever met on. While the company is at an occasion of its own (a hand of cards), when nobody but those in it can be
// spoken to, they are not told of at all.
interface Told { id: string; who: string; short: string; many: boolean; held?: boolean }
export class QuietPeople {
  static readonly none = new QuietPeople(new Set(), new Set(), new Set());
  // mute: those no row reaches; spoken: those of them who have spoken with the company; lately: those with a line of
  // their own in what has just been told, or told of in it (shown), who are not said to have nothing to say with it
  // ("When my leg mends, I go down with you," had "Nicol Rook has nothing to say to you now" after it).
  constructor(private readonly mute: ReadonlySet<string>, private readonly spoken: ReadonlySet<string>,
    private readonly lately: ReadonlySet<string>) {}
  has(id: string): boolean { return this.mute.has(id); }
  // Several are known in a row without their number: "Stand up to the robbers" is a word with "the two robbers", of
  // whom a life's first page had said that they had nothing to say to the company now.
  // spent: what the company has done here with nothing new to give for now (Spent.here), whose row is on no page.
  static of(screen: Screen, spent: ReadonlySet<string> = new Set()): ReadonlySet<string> {
    const scene = Attending.place(SceneModel.build(screen));
    const rows = Attending.all([...scene.subjects.flatMap(s => s.choices), ...scene.near, ...scene.far, ...scene.you])
      .filter(r => !!r.command && this.left(r, spent)).map(r => new NamedIn(Typography.curl(r.label)));
    return new Set(scene.subjects.filter(s => s.kind === 'person' && !s.state && !s.choices.some(c => this.left(c, spent))
      && !rows.some(r => r.says(Counted.unnumbered(s.name)))).map(s => s.id));
  }
  // Whom what just happened tells of first of all, by their name or the first of it: a sister who takes her brother's
  // face in both hands had been, on the same page, one who takes no notice (OR-13345).
  static shown({ people }: Pick<Screen, 'people'>, event?: { perceptions?: { kind: string; text: string }[] }): string[] {
    const told = (event?.perceptions ?? []).filter(p => p.kind === 'event').map(p => new NamedIn(Typography.curl(p.text)));
    return !told.length ? [] : people.filter(({ name }) => told.some(t => t.at(name) === 0
      || (/^\p{Lu}/u.test(name) && t.at(name.split(' ')[0]!) === 0))).map(p => p.id);
  }
  private static left(c: Choice, spent: ReadonlySet<string>): boolean {
    return !spent.has(c.id) && !(c.command && spent.has(c.command));
  }
  // Several by their names, one alone with what they are; each sort of them in a sentence of its own.
  said(named: readonly Told[], screen: Pick<Screen, 'engaged' | 'warned'>): string | undefined {
    const mute = named.filter(n => this.has(n.id) && !this.lately.has(n.id));
    if (!mute.length || (screen.engaged && !screen.warned)) { return undefined; }
    const by = screen.warned?.by, held = by ? mute.filter(m => m.held) : [], rest = mute.filter(m => !held.includes(m));
    const spoken = rest.filter(m => this.spoken.has(m.id)), strange = rest.filter(m => !this.spoken.has(m.id));
    return [held.length ? `There is no stopping to talk to ${QuietPeople.listed(held)} while ${by} would have you gone.` : '',
      QuietPeople.each(spoken, ['has', 'have'], 'nothing more to say to you now'),
      QuietPeople.each(strange, ['takes', 'take'], 'no notice of you')].filter(Boolean).join(' ');
  }
  private static each(mute: readonly Told[], [one, several]: [string, string], what: string): string {
    if (!mute.length) { return ''; }
    return `${Words.upper(this.listed(mute))} ${mute.length > 1 || mute[0]!.many ? several : one} ${what}.`;
  }
  private static listed(mute: readonly Told[]): string {
    const [one] = mute;
    return mute.length > 1 ? Words.listed(mute.map(m => m.short)) : `${one!.who}${one!.who.includes(', ') ? ',' : ''}`;
  }
}
