import type { Why } from './glance-types';
import { LedAgain } from './led-again';

interface Row { c: { subject?: string | undefined; gives?: true }; whys: readonly Why[]; best: Why }
// Adrift: nothing the page could lead with here serves any aim, followed or held. Then whoever has something to tell
// comes before what there is to do or look at, as the next aim is theirs to give. In kite's market-place a notice,
// three oranges, an arm-wrestle, a dog, a kite and a conker had led a life for twelve pages before the one who had work
// for it (OR-11710). What is to be done for one of them comes just before the talk with them, one row being all a
// person has: the wagoner's wheel in the ditch, before asking him about the mill. And of those with something to tell,
// whoever has an undertaking to give comes first (Givers, OR-11795).
export class Adrift {
  private readonly so: boolean;
  private readonly gives: ReadonlySet<string | undefined>;
  private readonly tells: ReadonlySet<string | undefined>;
  // before: the rank whoever has something to tell comes just before.
  constructor(rows: readonly Row[], private readonly before: number) {
    this.so = !rows.some(x => x.whys.some(w => LedAgain.aimed.has(w)));
    this.gives = this.whose(rows.filter(x => x.c.gives));
    this.tells = this.whose(rows.filter(x => x.best === 'asked'));
  }
  private whose(rows: readonly Row[]): Set<string> { return new Set(rows.flatMap(x => x.c.subject ?? [])); }
  // A row's rank here, of the one it has.
  rank(x: Row, own: number): number {
    if (!this.so) { return own; }
    const who = x.c.subject, deed = x.best === 'own' ? 0.1 : 0;
    const step = x.c.gives || (deed && this.gives.has(who)) ? 0.5 : x.best === 'asked' || (deed && this.tells.has(who)) ? 0.25 : 0;
    return step ? Math.min(this.before - step - deed, own) : own;
  }
}
