import { ModuleParser, type Call } from 'kyr-lang';
import { Geography } from './compose/geography';

// What a scenario's placement that may wait has settled beforehand (ScenarioManifest.settles), as a kit's does
// (Composer.settled): facts the rest of the world asks after while it waits, standing from the world's start, each
// place and person in them written as the manifest's imports name them (`staged(@road, drover.missing)`).
export class ScenarioSettles {
  // ref: what a name of the manifest's is in this placement, "module.export" (WorldAssembler.ref).
  // And the kinds of thing its modules declare (ScenarioManifest.kinds), as they are written.
  static of({ kinds, settles }: { kinds?: string[]; settles?: string[] }, ref: (value: string) => string):
    { settles?: Call[]; kinds?: string[] } {
    return { ...kinds ? { kinds } : {}, ...settles?.length ? { settles: this.facts(settles, ref) } : {} };
  }
  private static facts(settles: readonly string[], ref: (value: string) => string): Call[] {
    return settles.map(text => {
      const fact = ModuleParser.predicate(text.replace(/@?\w+\.\w+|@\w+/g, name => {
        const [module, own] = ref(name).split('.') as [string, string];
        return Geography.id(module, own);
      }));
      if (fact.kind !== 'call') { throw new Error(`A scenario settles ${text}, which is no fact`); }
      return fact;
    });
  }
}
