import type { Act } from './screen-types';
import type { Choice } from './choice-list';

// What an act is, what it is done to and where it goes, carried onto the choice drawn for it whole: a field copied one
// by one had been left behind (Act.binds, mend-binds-1226), and every reader of the choice had read nothing.
export class ChoiceKind {
  static of(a: Act): Pick<Choice, 'does' | 'targets' | 'binds' | 'to'> {
    return { ...a.does ? { does: a.does } : {}, ...a.targets ? { targets: a.targets } : {},
      ...a.binds ? { binds: a.binds } : {}, ...a.to ? { to: a.to } : {} };
  }
}
