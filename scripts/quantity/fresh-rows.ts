import type { PlaySession } from '../../src/session/play-session';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';

// The rows the page offers below that it does not draw spent (Spent, the owner's ruling of 1 December: what has been
// done here with nothing new to give is grey and never one of the four): a careful player reading the page does not
// walk again into a room emptied on an earlier trip that leads nowhere new, nor try again what it tried there. s4's
// company had spent its fifth trip's steps going back through the haulage's emptied rooms, and never went below the
// second level.
export class QuantityFresh {
  static ids(s: Pick<PlaySession, 'campaign'>, ids: string[]): string[] {
    return this.without(ids, this.spent(s));
  }
  static without(ids: string[], spent: ReadonlySet<string>): string[] {
    return spent.size ? ids.filter(id => !spent.has(id)) : ids;
  }
  static spent(s: Pick<PlaySession, 'campaign'>): Set<string> {
    const c = s.campaign;
    return new Set(Narrator.leaf(c, ScreenModel.build(c)).glance?.spent ?? []);
  }
}
