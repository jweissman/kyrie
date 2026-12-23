import { ComputedRelations, KeyedReads, Stamps, WorldReads, type Call, type Module, type Predicate, type World,
  type WorldRule, type Picks } from 'kyr-lang';

// What a rule found idle is held on (see CampaignTick.instances), in keyed reads (KeyedReads): the part of its
// condition that keeps it from holding at all, read longest ago, where one does; else all its condition reads, each by
// what it asks of one thing where it asks of one. A sale cried at the drove, waiting on the reeve being sent, is not
// asked again every watch because it also asks the hour (AX-10); a keeper's remark on the company's coming to a room
// with them, waiting on their travelling with it, is not asked again whenever anyone anywhere walks (OR-1436: some
// three hundred remarks, each woken by every step of every resident).
export interface Held { reads: string[]; part: Predicate }
export class RuleHolds {
  // The part of a rule's condition that keeps it from holding, read longest ago, and its keys; none where no part
  // fails alone (see blocks). One that reads the clock only where no other does: its hour comes, whenever it was last
  // written, and the rest may never (newcomers no one had met, held to the watch, were asked again as it came).
  static stays(rule: WorldRule, world: World): Held | undefined {
    let best: (Held & { at: number }) | undefined;
    for (const part of this.parts(rule)) {
      const reads = this.blocks(world, part);
      if (!reads) { continue; }
      const at = reads.some(k => Stamps.of(k, 'clock')) ? Infinity : Math.max(0, ...reads.map(n => world.stamp(n)));
      if (!best || at < best.at) { best = { reads, part, at }; }
    }
    return best && { reads: best.reads, part: best.part };
  }
  // Whether the part a rule was held on keeps it from holding still, and on what keys: a rule woken by a write to
  // what that part reads is asked that part again first, and held again on it where it still fails, its other parts
  // not read (a timer's rule woken every watch by the clock it waits on, a resident's evening by every hour).
  static still(part: Predicate, world: World): string[] | undefined { return this.blocks(world, part); }
  // All a rule's condition reads, keyed (held on where no part fails alone), once a rule and module.
  // Kept by module first, weakly: a rule kept with the module it was read in had kept that module, and every index
  // made of it, alive for the rest of the game once a module was joined and the rule not read again (OR-2401).
  private static readonly all = new WeakMap<Module, WeakMap<WorldRule, string[]>>();
  // Or, where it was solved and found nothing, what the solve read, keyed (OR-2070: KeyedReads.read, the keyed reads a
  // kept grounding is filed by): the ?variables it bound read by what they were bound to, so that a rule asking where
  // the company stands (at(?c, ?p) once company(?c) has given ?c, or a query's body through it) is woken by the company
  // moving, not by anyone anywhere. A solve that read everything, or none, is held on all its condition reads.
  static read(rule: WorldRule, module: Module, solved?: { reads?: readonly string[]; picks?: Picks }): string[] {
    return (solved && KeyedReads.read(solved)) ?? this.keyed(rule, module);
  }
  static keyed(rule: WorldRule, module: Module): string[] {
    return this.once(this.all, module, rule, () => KeyedReads.of(module, rule.when));
  }
  private static once<K extends object>(memo: WeakMap<Module, WeakMap<K, string[]>>, module: Module, key: K,
    make: () => string[]): string[] {
    let by = memo.get(module);
    if (!by) { by = new WeakMap(); memo.set(module, by); }
    let keys = by.get(key);
    if (!keys) { keys = make(); by.set(key, keys); }
    return keys;
  }
  // The keys a part holds a rule idle on, where it holds of no binding of the whole: one that asks of no variable and
  // does not hold; a fact of a relation asked with ?variables of which the world holds none that fits (granted(?c, ?k),
  // nothing yet granted anyone); an or each branch of which fails so (held on what each branch is held on); an and
  // one part of which does. A fact compared, or computed (distinct), or a query's, is not read so.
  private static blocks(world: World, part: Predicate): string[] | undefined {
    if (this.isClosed(part)) { return this.failed(world, part); }
    if (part.kind === 'call') { return this.none(world, part) ? this.keys(world.module, part) : undefined; }
    if (part.kind === 'and') { return this.blocks(world, part.left) ?? this.blocks(world, part.right); }
    if (part.kind !== 'or') { return undefined; }
    const left = this.blocks(world, part.left), right = left && this.blocks(world, part.right);
    return right && this.either(part, left!, right);
  }
  // A part that asks of no variable, where it fails: held on what its test read (KeyedReads.read: a guard asked through
  // a query, faced()'s at(?g, ?p), read where the company stands, not wherever anyone does: OR-2070), else on all it
  // reads.
  private static failed(world: World, part: Predicate): string[] | undefined {
    const tested = WorldReads.of(() => world.test(part));
    return tested.value ? undefined : KeyedReads.read(tested) ?? this.keys(world.module, part);
  }
  // A part's keys, made once a part and module (a rule woken every watch asks its part again every watch).
  private static readonly parted = new WeakMap<Module, WeakMap<Predicate, string[]>>();
  private static keys(module: Module, part: Predicate): string[] {
    return this.once(this.parted, module, part, () => KeyedReads.of(module, part));
  }
  // The keys of an or each branch of which fails alone, once a part and module and the branches' keys.
  private static readonly ors = new WeakMap<Predicate, { left: string[]; right: string[]; keys: string[] }>();
  private static either(part: Predicate, left: string[], right: string[]): string[] {
    const had = this.ors.get(part);
    if (had?.left === left && had.right === right) { return had.keys; }
    const keys = [...new Set([...left, ...right])].sort();
    this.ors.set(part, { left, right, keys });
    return keys;
  }
  // Whether the world holds no fact of a relation that fits a part asking of it with ?variables.
  private static none(world: World, atom: Call): boolean {
    return world.relates(atom.name) && !ComputedRelations.has(atom.name) && !!world.solve(atom, {}).next().done;
  }
  // A condition's parts joined by and, those that name no variable anywhere in them first (not even one compared:
  // price(?ware) > 1, which World.variables does not see), then the rest, once a rule.
  private static readonly conjoined = new WeakMap<WorldRule, Predicate[]>();
  private static parts(rule: WorldRule): Predicate[] {
    let parts = this.conjoined.get(rule);
    if (!parts) {
      const all = this.conjuncts(rule.when);
      parts = [...all.filter(p => this.isClosed(p)), ...all.filter(p => !this.isClosed(p))];
      this.conjoined.set(rule, parts);
    }
    return parts;
  }
  private static readonly closedness = new WeakMap<Predicate, boolean>();
  private static isClosed(p: Predicate): boolean {
    let closed = this.closedness.get(p);
    if (closed === undefined) { closed = !JSON.stringify(p).includes('"?'); this.closedness.set(p, closed); }
    return closed;
  }
  private static conjuncts(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
}
