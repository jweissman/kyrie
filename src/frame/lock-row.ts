import type { Choice } from '../presentation/choice-list';
import type { ExitRow, Screen } from '../presentation/screen-types';
import { Typography } from '../presentation/typography';
import { Words } from '../presentation/words';
import type { Seats } from './four-seats';
import type { RestingPage } from './resting-page';

// A way that something bars, and all that can be done to it there, as one row that names the door and asks for one of
// them: two of the four in Porthalen's market street got one door open, "Wrench the padlock's hasp out of the old
// door" and "Push and pull at the corn-store padlock" (OR-13762). The lock and its door are one thing, as the scene
// has them: each act on either is offered under the way.
export class LockRow {
  private static readonly prefix = 'place:lock:';
  static is(id: string): boolean { return id.startsWith(this.prefix); }
  private static row(exit: ExitRow, of: readonly Choice[]): Choice {
    const name = Typography.plain(exit.way ?? exit.via ?? exit.name), id = `${this.prefix}${exit.id}`;
    return { id, label: `${Words.upper(name)}…`, tone: 'way', command: `focus:ask:${id}`,
      note: of.map(c => this.act(c)).map((t, i) => (i ? t.replace(/^[A-Z](?=[a-z])/, x => x.toLowerCase()) : t)).join(', ') };
  }
  // What it asks, over the acts: how the way is barred, as the scene says it.
  static opener(id: string, of: readonly Choice[] | undefined, { exits }: Pick<Screen, 'exits'>): Choice | undefined {
    const exit = exits.find(e => `${this.prefix}${e.id}` === id);
    return !exit || !of?.length ? undefined
      : { ...this.row(exit, of), focus: Words.upper(exit.blocked ?? 'It is shut.'), children: [...of] };
  }
  // An act's own words, without the way they are said of ("To the old corn-store — wrench …").
  private static act(c: Choice): string {
    return Words.upper(Typography.plain(c.label).split(' — ').at(-1)!);
  }
  // Each barred way of the place with several such acts that no claim holds to a row of its own (the aim's gold, the
  // act that takes an aim up, what is begun here) behind its one row, where the first of them stood; and the places
  // it leaves among the four, to the first of those put off.
  static folded(at: Seats, page: RestingPage): Seats {
    const { screen } = page.frame;
    if (screen.engaged && !screen.warned) { return at; }
    return screen.exits.filter(e => !!e.blocked).reduce((to, e) => this.fold(to, e, page), at);
  }
  private static fold(at: Seats, exit: ExitRow, page: RestingPage): Seats {
    const of = [...at.four, ...at.bumped, ...at.kept].filter(c => c.id.startsWith(`${exit.id}/`)
      && /^\w+\(/.test(c.command ?? '') && !page.stays(c) && !this.takes(c, page) && !at.held.includes(c));
    if (of.length < 2) { return at; }
    const row = this.row(exit, of);
    const [four, bumped, kept] = [at.four, at.bumped, at.kept].map(rows => rows.flatMap(c =>
      (c === of[0] ? [row] : of.includes(c) ? [] : [c]))) as [Choice[], Choice[], Choice[]];
    const next = bumped.splice(0, at.four.length - four.length);
    const first = at.four.findIndex(c => of.includes(c));
    return { ...at, four: [...four, ...next], bumped, kept, asks: { ...at.asks, [row.id]: of },
      promoted: first < 0 ? at.promoted : Math.min(at.promoted, first) };
  }
  // Whether it is what an aim is taken up by, called by the aim ("Set out to get into the corn-store": HeldWay).
  private static takes(c: Choice, { frame: { leaf } }: RestingPage): boolean {
    return !!leaf.glance?.acts.some(a => !!a.takes && (a.choice === c.id || a.command === c.command));
  }
}
