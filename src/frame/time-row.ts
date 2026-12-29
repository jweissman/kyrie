import type { Choice } from '../presentation/choice-list';
import { ChoiceKind } from '../presentation/choice-kind';
import { Attending } from '../presentation/attending';
import type { MenuNode } from './menu-tree';

type Scened = Pick<MenuNode, 'scene'>;
// The time mark (OR-8658; the owner, 15 December: "'waiting' doesn't count as 'yourself' (there should be a separate
// 'time' lens)"; OR-13284): letting time pass is one row of a place, Wait…, which asks for how long in place of the
// four (focus:ask, the session's own, no time). The four or five ways to do it had been rows of every place, and a
// third of what a reader turned pages for in a town.
export class TimeRow {
  static readonly id = 'place:time';
  // The three most asked for, on one page: no turn behind it.
  static readonly most = 3;
  private static readonly sleeps = new Set(['rest', 'camp', 'rest_unfed']);
  // What each is for, the most asked for first. A few minutes only where no hour can be sat out (a foe not let be is
  // there). By day until something changes, and until dark; by night the sky, once, and until first light, which is as
  // long as nothing changes (wait_watch ends with the night). The turn of the day last, for where one can sleep a rest
  // is as long.
  private static readonly order = ['rest', 'camp', 'rest_unfed', 'wait_hour', 'watch_sky', 'wait_for_light',
    'wait_watch', 'wait_for_dark', 'wait'];
  // The rows of a place that let time pass, as the one row they are; a lone one stands for itself.
  static of(rows: readonly Choice[]): Choice[] {
    const ways = this.asked(rows);
    if (ways.length < 2) { return ways; }
    const sleeps = ways.some(c => this.sleeps.has(c.does ?? ''));
    return [{ id: this.id, label: sleeps ? 'Wait or rest…' : 'Wait…', tone: 'company', command: `focus:ask:${this.id}` }];
  }
  // What asks for how long, wherever time can be let pass more ways than one. spent: what is done with here, its place
  // another's (the sky, watched once a night).
  static opener(menu: Scened, spent: ReadonlySet<string>): Choice | undefined {
    const children = this.asked(this.all(menu).filter(c => !spent.has(c.command!) && !spent.has(c.id)));
    return children.length < 2 ? undefined
      : { id: this.id, label: 'Wait…', tone: 'company', focus: 'For how long?', children };
  }
  // Every way to let time pass here, those the row does not ask among them: what a client lists by commands.
  static all(menu: Scened): Choice[] {
    return Attending.all(menu.scene.you).filter(c => !!c.command && ChoiceKind.time.has(c.does ?? ''))
      .map(c => (c.alone ? { ...c, label: c.alone } : c));
  }
  // Whether a row lets time pass, or asks for how long.
  static is(c: Choice): boolean { return c.id === this.id || ChoiceKind.time.has(c.does ?? ''); }
  // Those it asks for, of these, in their order.
  static asked(rows: readonly Choice[]): Choice[] {
    return this.order.flatMap(does => rows.filter(c => !c.disabled && c.does === does)).slice(0, this.most);
  }
}
