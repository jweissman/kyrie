import type { Why } from './glance-types';
import { LedAgain } from './led-again';

interface Row { c: { subject?: string | undefined }; whys: readonly Why[]; best: Why }
// Adrift: nothing the page could lead with here serves any aim, followed or held. Then whoever has something to tell
// comes before what there is to do or look at, as the next aim is theirs to give. In kite's market-place a notice,
// three oranges, an arm-wrestle, a dog, a kite and a conker had led a life for twelve pages before the one who had work
// for it (OR-11710). What is to be done for one of them comes just before the talk with them, one row being all a
// person has: the wagoner's wheel in the ditch, before asking him about the mill.
export class Adrift {
  private readonly so: boolean;
  private readonly tells: ReadonlySet<string | undefined>;
  // before: the rank whoever has something to tell comes just before.
  constructor(rows: readonly Row[], private readonly before: number) {
    this.so = !rows.some(x => x.whys.some(w => LedAgain.aimed.has(w)));
    this.tells = new Set(rows.flatMap(x => x.best === 'asked' && x.c.subject ? [x.c.subject] : []));
  }
  // A row's rank here, of the one it has.
  rank(x: Row, own: number): number {
    const deed = x.best === 'own' && this.tells.has(x.c.subject);
    return this.so && (deed || x.best === 'asked') ? Math.min(this.before - (deed ? 0.5 : 0.25), own) : own;
  }
}
