import { Bearing } from './bearing';
import type { Module } from './module';
import { QueryIndex } from './query-index';
import type { Predicate, WorldDefinition } from './world-definition';

// A condition with its names said out, for whoever reads one by its shape (what it costs, who refuses it, where it
// holds the company): named or written out, it reads the same (OR-13927), whom it was asked of in the place of the
// name's parameters, its alternatives and its nots as they are (Bearing.opened). To be read, never tested.
export class SaidOut {
  // An author's own names alone. A word all share (holding, dark, able) is nobody's short for something: it stays the
  // word its readers look for.
  static own(module: WorldDefinition, p: Predicate): Predicate {
    return Bearing.opened(p, name => name.includes('__') ? QueryIndex.of(module, name) : undefined);
  }
  // The shared words with them, for a reader that looks for one fact or measure whoever asks it.
  static every(module: WorldDefinition, p: Predicate): Predicate {
    return Bearing.opened(p, name => QueryIndex.of(module, name));
  }
  // A module as a lint reads it: every condition of its rules, acts and words with its author's own names said out.
  static module(m: Module): Module {
    return { ...m, actions: m.actions.map(a => ({ ...a, requires: this.own(m, a.requires) })),
      ...m.rules ? { rules: m.rules.map(r => ({ ...r, when: this.own(m, r.when) })) } : {},
      ...m.observations ? { observations: m.observations.map(o => ({ ...o, when: this.own(m, o.when) })) } : {} };
  }
}
