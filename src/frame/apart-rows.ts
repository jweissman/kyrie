import type { Choice } from '../presentation/choice-list';
import { Lights } from '../process';

// The four are four different things to do (doc/design/menu-items.md, rule 5): of two rows of one intention, one gives
// its place where something of another intention has a reason to be offered. At the adit's mouth the orrery's gear and
// a topaz were both to be collected, and the way out its companion asked for was nowhere on the page (OR-11322).
export class ApartRows {
  // What a row intends: the act its command is of, whoever and whatever it is done to. A way, a person talked with or
  // asked to come are each their own (two ways to two places are two things to do), as is a thing's own change (reading
  // a tablet, shouldering a trapdoor), and a journey or a page turned, which are no act; lighting is one, by whatever
  // light, a spell of light among them.
  static intention(c: Pick<Choice, 'id' | 'command' | 'binds'>): string {
    const said = c.command ?? c.id, act = /^(\w+)\(/.exec(said)?.[1];
    return !act || this.own.has(act) ? said : this.lights.has(act) || this.shines(c) ? 'light' : act;
  }
  private static shines(c: Pick<Choice, 'binds'>): boolean {
    return !!c.binds?.technique && Lights.shines(c.binds.technique);
  }
  // Two rows are one intention where they are one act, or two tries on one thing: "push and pull at the padlock on the
  // adit gate" and "listen at the gated adit" had been two of the four, beside the way through it (OR-12909).
  private static same(a: Choice, b: Choice): boolean {
    return this.intention(a) === this.intention(b) || (!!this.tried(a) && this.tried(a) === this.tried(b));
  }
  // What a row tries by hand or ear (data/rules/probing.kyr).
  private static readonly tries = new Set(['look_closely', 'prod', 'pry', 'push', 'listen']);
  private static tried(c: Choice): string | undefined {
    return this.tries.has(c.does ?? '') ? c.binds?.target : undefined;
  }
  private static readonly own = new Set(['go', 'travel', 'talk_to', 'recruit', 'follow', 'change_thing']);
  private static readonly lights = new Set(['light_item', 'light_lamp', 'light_fire']);
  // The rows led, the page having room for so many, the second of an intention put after the row that takes its place:
  // the next of the led of another, or else the first of these others. Never one that stays (the aim's gold, a danger).
  static of(rows: Choice[], others: readonly Choice[],
    { room, stays }: { room: number; stays: (c: Choice) => boolean }): Choice[] {
    const four = rows.slice(0, room);
    const gives = four.findLastIndex(c => !stays(c) && four.some(o => o !== c && this.same(o, c)));
    const had = new Set(four.flatMap(c => [c.id, c.command ?? '']));
    const next = gives < 0 ? undefined : [...rows.slice(room), ...others]
      .find(c => !four.some(o => this.same(o, c)) && !had.has(c.id) && !had.has(c.command ?? c.id));
    return !next ? rows : [...four.filter((_, i) => i !== gives), next, four[gives]!,
      ...rows.slice(room).filter(c => c !== next)];
  }
}
