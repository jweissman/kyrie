import type { Module } from 'kyr-lang';

// Where each person and thing begins, as its author set it, for the records of a life that follow who is where from
// there by the log (CompanyRecall, VisitedPlaces, Spent, LedAgain, Chronicle). A country is taken up as the life comes
// near it, long after such a record was begun: whoever begins there is put where they begin as it is. They had been
// nowhere, so that everyone the company stood beside in a country it had walked to was never seen by it: a heir who
// had stood at the giants' hearth was led out of the cellar toward her who sits there, and in the hall beside her told
// that nothing there bore on his aim (OR-12073).
export class Beginnings {
  // By a module, where everyone in it begins; and by a record's own map of who is where, the same of the module it was
  // last brought up to.
  private static readonly known = new WeakMap<object, ReadonlyMap<string, string>>();
  // Read once for each module.
  static of(module: Pick<Module, 'initial'>): ReadonlyMap<string, string> {
    const kept = this.known.get(module);
    if (kept) { return kept; }
    const at = new Map(module.initial.flatMap(c => c.kind === 'assert' && c.call.name === 'at'
      ? [[c.call.args[0]!, c.call.args[1]!] as const] : []));
    this.known.set(module, at);
    return at;
  }
  // A record's map brought up to the world as it now is, and whom that put in it: all of them as it is begun, and then
  // only those of what has been taken up since.
  static into(at: Map<string, string>, module: Pick<Module, 'initial'>): string[] {
    const now = this.of(module), was = this.known.get(at);
    if (now === was) { return []; }
    this.known.set(at, now);
    const fresh = [...now.keys()].filter(id => !was?.has(id));
    for (const id of fresh) { at.set(id, now.get(id)!); }
    return fresh;
  }
}
