import { ModuleLine, type Module } from 'kyr-lang';

// The parts of a module that can wait on something (a module, as the language makes it: read for its shape alone).
interface Parts { goal?: unknown; rules?: unknown; actions?: unknown; queries?: unknown; objectives?: unknown;
  pursuits?: unknown; observations?: unknown }
// Whether a module waits on a band's fall: names it, by its id, in whether it is dead or able, or felled (a rule's
// condition, an action's requirement, the goal, a told line's, an objective's). Morale by default had been tried for
// every band and taken out (the cold review's REV-16): authored fights wait on a band's fall (the corn-store rats
// paid for once not able, Skell's sons fallen), and a band that ran stood able where it was, so that what waited on it
// never came. A band its module names so fights on; any other thinking band may lose heart (see Morale.shaken).
// Nor is a band's fall waited on where its rout is waited on too (routed, said as it holds): the module meets it put to
// flight as it meets it dead (OR-1864: the deep renewed, whose newcomers had moved in only where the dwellers died, so
// that the first bands of every level fought to the last).
// How far into a module's parts, and whether under a not.
interface Walk { depth: number; not?: boolean }
// The bands a module names in their fall, and in their rout.
interface Read { named: Set<string>; routed: Set<string> }
export class FallAwaited {
  private static readonly read = ['dead', 'able'];
  private static readonly kept = new WeakMap<Parts, Read>();
  static of(module: Parts, band: string): boolean {
    let read = this.kept.get(module);
    if (!read) {
      read = this.carried(module) ?? this.whole(module);
      this.kept.set(module, read);
    }
    return read.named.has(band) && !read.routed.has(band);
  }
  // Read whole: every part a module can wait in.
  static whole(module: Parts): Read {
    const read = { named: new Set<string>(), routed: new Set<string>() };
    this.walk(this.parts(module), read, { depth: 0 });
    return read;
  }
  // A module joined from one already read (ModuleLine: an installation's join appends to its lists, its goal the
  // join's own): that one's with what the join appended to each part, read alone (OR-127: each module a placement
  // joined had walked the whole module again, 25–37 ms, as the first fight after it was reckoned). Sets, so the same
  // as read whole (test/small/fall-awaited-joined).
  private static carried(module: Parts): Read | undefined {
    const near = ModuleLine.nearest(module as Module, m => this.kept.get(m as Parts));
    const from = near?.from as Parts | undefined;
    // A join's goal is its own (a plain false): carried only where the goal joined from named no band either.
    const goal = { named: new Set<string>(), routed: new Set<string>() };
    if (from && from.goal !== module.goal) { this.walk(from.goal, goal, { depth: 1 }); }
    if (!near || !from || goal.named.size || goal.routed.size) { return undefined; }
    const added = this.lists.map(k => {
      const [was, is] = [this.list(from[k]), this.list(module[k])];
      return was && is ? ModuleLine.added(was, is) : undefined;
    });
    if (added.some(a => a === undefined)) { return undefined; }
    const read = { named: new Set(near.was.named), routed: new Set(near.was.routed) };
    // Each part as read whole: a part at depth one, a list's entries at two.
    for (const part of [module.goal, ...added]) { this.walk(part, read, { depth: 1 }); }
    return read;
  }
  private static readonly lists = ['rules', 'actions', 'queries', 'objectives', 'pursuits', 'observations'] as const;
  private static list(part: unknown): readonly unknown[] | undefined {
    return Array.isArray(part) ? part : part === undefined ? [] : undefined;
  }
  // What can wait on a band: never what the world begins with (its facts, its people and places).
  private static parts(module: Parts): unknown[] {
    return [module.goal, module.rules, module.actions, module.queries, module.objectives, module.pursuits,
      module.observations];
  }
  // Its fall is waited on where something holds once it has fallen (not able, dead, felled). What holds while it is
  // there and able (the deep's sounds and spoor, "when able(rats) and at(rats, crossing)", a band's wandering) says
  // only that it is there, and had kept every band of the deep from ever losing heart (OR-1855).
  private static walk(value: unknown, read: Read, at: Walk) {
    if (!value || typeof value !== 'object' || at.depth > 64) { return; }
    const deeper = { ...at, depth: at.depth + 1 };
    if (Array.isArray(value)) { for (const v of value) { this.walk(v, read, deeper); } return; }
    const o = value as { kind?: unknown; name?: unknown; args?: unknown };
    if (o.kind === 'call' && typeof o.name === 'string' && Array.isArray(o.args)) {
      const into = this.reads(o.name) && (at.not || o.name !== 'able') ? read.named
        : o.name === 'routed' && !at.not ? read.routed : undefined;
      for (const a of o.args) { if (typeof a === 'string') { into?.add(a); } }
    }
    const under = o.kind === 'not' ? { ...deeper, not: !at.not } : deeper;
    for (const v of Object.values(value)) { this.walk(v, read, under); }
  }
  private static reads(name: string): boolean {
    return this.read.includes(name) || name === 'felled' || name.endsWith('__felled');
  }
}
