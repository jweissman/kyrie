import { type Call, type Module, type Objective, type World, Bearing, EntityIndex, ModuleWriter, ObservationText,
  QueryIndex, Spatial } from 'kyr-lang';
import { ProcessMemo } from './process-memo';
import type { ProcessNames, ProcessSource, ProcessTarget } from './process-view';

// Whom and what a process names, and what of that it is about.
export class ProcessNaming {
  // What it is about: what its words name, or its condition when its words name nothing, at its most particular.
  // A place named only as where something else it names is ("the cellar, under the old corn-store at Fearnmaere";
  // "Lothar at Brockfield") is that thing's address, not the aim (see addresses): the corn-store above the cellar
  // and every lane of Brockfield had been "your aim", and the page had led out of the cellar and about the town (the
  // owner, 9 November: aims that lead out of the structure the goal is in, every route lit gold). What its condition
  // holds of is what it waits on, not what it is about once its words say (the rats' run stopped had stayed "your
  // aim" after it was packed).
  // Where its author says what it is pursued toward (Objective … toward keeper), that, and nothing else it names: "You
  // owe Tuck … ask Aiden at the inn" is Aiden's, not the creditor's whose yard the page had led back to.
  static about(module: Module, world: World, o: Objective): ReadonlySet<string> {
    if (o.toward?.length) { return new Set(o.toward); }
    const said = this.said(module, o), addresses = this.addresses(module, world, said);
    return new Set([...said].filter(id => !addresses.has(id)));
  }
  // Someone it waits on to come home is first to come along: until they do it is about them and not their home, and
  // about their home and not them once they go with the company. A shepherd's boy untied in the hobs' pit, to be taken
  // home: he beside them, the aim had been here wherever they stood; he left behind, out of the pit toward home and
  // back down to him (OR-11106).
  static escorted({ world: w, module, playerActor }: ProcessSource, named: ReadonlySet<string>, calls: readonly Call[]):
    ReadonlySet<string> {
    const who = [...new Set(calls.filter(c => c.name === 'cameHome' && !c.args[0]!.startsWith('?')).map(c => c.args[0]!))];
    if (!who.length) { return named; }
    const along = new Set(who.filter(id => w.test(ModuleWriter.call('following', id, playerActor ?? 'party'))));
    const homes = who.flatMap(id => w.related('home', id).map(r => r.args[1]!)), waiting = along.size < who.length;
    const byId = EntityIndex.of(module.entities).byId;
    const off = new Set([...along, ...waiting ? homes.flatMap(h => Spatial.ancestry(byId, h).map(e => e.id)) : []]);
    const rest = [...named].filter(id => !off.has(id));
    return rest.length ? new Set(rest) : waiting ? named : new Set(homes);
  }
  // The places named only as where something else named stands: those holding another thing named, or the place
  // someone named is at.
  private static addresses(module: Module, world: World, said: ReadonlySet<string>): Set<string> {
    const byId = EntityIndex.of(module.entities).byId;
    return new Set([...said].flatMap(id => {
      const at = byId.get(id)?.space ? id : world.one('at', id);
      return at ? Spatial.ancestry(byId, at).filter(e => e.id !== id).map(e => e.id) : [];
    }).filter(id => said.has(id)));
  }
  // Everything its words name (or its condition, when its words name nothing): what the company has been told. Read
  // once for each process of a module: the page asks it at every glance.
  static said(module: Module, o: Objective): ReadonlySet<string> {
    return ProcessMemo.of(module, `said|${o.id}`, () => this.reading(module, o));
  }
  private static reading(module: Module, o: Objective): Set<string> {
    const ids = new Set<string>();
    ObservationText.map(o.text, call => { call.args.forEach(a => ids.add(a)); return ''; }, id => { ids.add(id); return ''; });
    if (!ids.size) {
      Bearing.asked(o.when, 'up', name => QueryIndex.of(module, name)).forEach(c => { c.args.forEach(a => ids.add(a)); });
    }
    return ids;
  }
  // Those named, the places apart from whoever and whatever is not one.
  static apart(module: Module, ids: Iterable<string>): ProcessNames {
    const byId = EntityIndex.of(module.entities).byId, all = [...ids];
    return { participants: all.filter(id => !byId.get(id)?.space), places: all.filter(id => byId.get(id)?.space) };
  }
  // What it is pursued toward (see ProcessTarget).
  static target(module: Module, o: Objective, names: ProcessNames, player?: string): ProcessTarget {
    const byId = EntityIndex.of(module.entities).byId, { participants, places } = names;
    // The most particular of the places: one that no other named place lies within.
    const inner = places.filter(p => !places.some(q => q !== p && Spatial.ancestry(byId, q).some(e => e.id === p)));
    const actionAt = inner[0], subject = participants.find(id => id !== player && id !== 'party');
    const routeTo = o.route ?? actionAt;
    return { ...subject ? { subject } : {}, ...actionAt ? { actionAt } : {}, ...routeTo ? { routeTo } : {},
      source: o.toward?.length ? 'authored' : 'legacy',
      ...!o.toward?.length && inner.length > 1 ? { ambiguous: true } : {} };
  }
}
