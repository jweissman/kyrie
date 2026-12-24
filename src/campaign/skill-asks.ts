import type { Module, Operator, Predicate, World } from 'kyr-lang';

interface Call { kind: 'call'; name: string; args: string[] }
// Which schemas name a skill outright, and which ask for whatever a thing or a way needs.
export interface Asks { named: ReadonlyMap<string, ReadonlySet<string>>; needing: ReadonlySet<string> }
// What a world's acts ask a skill for: read by what tells the player who does each and what they lack (SkillReading),
// and by what a spell of theirs would answer (SpellAnswers).
export class SkillAsks {
  // Read once for a module's actions (and again if they grow), not for every screen.
  private static readonly kept = new WeakMap<readonly Operator[], { length: number; asks: Asks }>();
  static of(module: Pick<Module, 'actions'>): Asks {
    const { actions } = module, kept = this.kept.get(actions);
    if (kept?.length === actions.length) { return kept.asks; }
    const asks = this.read(actions);
    this.kept.set(actions, { length: actions.length, asks });
    return asks;
  }
  // The skills a schema names outright (capable(actor, lore)), and the schemas that ask for whatever a thing or a
  // way needs (equippedFor, meets): a change that needs lockwork, a way that needs climbing.
  private static read(actions: readonly Operator[]): Asks {
    const named = new Map<string, Set<string>>(), needing = new Set<string>();
    for (const a of actions) {
      const params = new Set((a.parameters ?? []).map(p => p.name));
      for (const c of this.calls(a.requires)) {
        if (c.name === 'capable' && c.args[1] && !params.has(c.args[1])) {
          (named.get(c.args[1]) ?? named.set(c.args[1], new Set()).get(c.args[1])!).add(a.id);
        }
        if (['equippedFor', 'meets'].includes(c.name) && a.id !== 'go') { needing.add(a.id); }
      }
    }
    return { named, needing };
  }
  private static calls(p: Predicate | undefined, out: Call[] = []): Call[] {
    if (!p) { return out; }
    const node = p as unknown as { kind: string; name?: string; args?: string[]; left?: Predicate; right?: Predicate;
      value?: Predicate };
    if (node.kind === 'call' && node.name) { out.push(node as Call); }
    if (node.kind === 'and' || node.kind === 'or') { this.calls(node.left, out); this.calls(node.right, out); }
    if (node.kind === 'not') { this.calls(node.value, out); }
    return out;
  }
  // What the things near the company need, each need its thing and its kind.
  // Only needs of what is near the company count: the things here, the ways out, and what stands on them.
  static needs(world: World, actor: string): readonly { args: readonly string[] }[] {
    if (!world.relates('needs')) { return []; }
    const near = this.near(world, actor);
    return world.related('needs').filter(r => near.has(r.args[0]!));
  }
  // The things at the company's place, the ways out of it and what is on or guards them, and their changes.
  // Read by each relation's index, not by going through every fact the world holds.
  private static near(world: World, actor: string): Set<string> {
    const here = world.one('at', actor);
    if (here === undefined) { return new Set(); }
    const ways = new Set(this.firsts(world, 'connects', here));
    const things = new Set([...this.firsts(world, 'at', here),
      ...[...ways].flatMap(w => [...this.firsts(world, 'on', w), ...this.firsts(world, 'guards', w)])]);
    const changes = [...things].flatMap(t => this.firsts(world, 'changeOf', t));
    return new Set([...ways, ...things, ...changes]);
  }
  // Whatever stands in a relation to this one (on(?, way)).
  private static firsts(world: World, name: string, second: string): string[] {
    return world.relatedTo(name, second).map(r => r.args[0]!);
  }
}
