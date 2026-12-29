import { ModuleWriter } from 'kyr-lang';
import type { ProcessSource } from './process-view';

// Whether the company stands in a contested opening, not yet released into the town (StockOpenings: its rooms are
// contested(room)): there the opening's own drama is the aim, and the origin's errand is neither offered nor headed
// (the oubliette's pit had been headed "The brothers' errand" and offered "Take up this aim" from the flint on).
export class ContestedOpening {
  static holds(campaign: Pick<ProcessSource, 'world'>): boolean { return !!this.room(campaign); }
  // Whether the life began in a contested opening (its rooms asserted contested at the start), held or let go of.
  static began(campaign: Pick<ProcessSource, 'module'>): boolean {
    return campaign.module.initial.some(c => c.kind === 'assert' && c.call.name === 'contested');
  }
  // The rooms held against the company.
  static rooms(campaign: Pick<ProcessSource, 'world'>): ReadonlySet<string> {
    const w = campaign.world;
    return new Set(w.relates('contested') ? w.related('contested').map(r => r.args[0]!) : []);
  }
  // The contested room the company stands in, if any.
  static room(campaign: Pick<ProcessSource, 'world'>): string | undefined {
    const w = campaign.world;
    if (!w.relates('contested') || !w.relates('company')) { return undefined; }
    // Asked of the place it stands in, never by going through every room held against it (OR-13451).
    return w.related('company').map(c => w.one('at', c.args[0]!) ?? '')
      .find(p => w.test(ModuleWriter.call('contested', p)));
  }
  // The opening's own title, which heads its first page in place of the origin's chapter (its rooms are the town's,
  // the opening's and their own: region__s1_oubliette_pit).
  static title(campaign: Pick<ProcessSource, 'world' | 'installations'>): string | undefined {
    return this.installed(campaign)?.name;
  }
  // The opening's installation, whose own aims are the company's while it stands in it.
  static installed(campaign: Pick<ProcessSource, 'world' | 'installations'>) {
    const room = this.room(campaign);
    return room ? campaign.installations.find(i => room.includes(`_${i.id}_`)) : undefined;
  }
}
