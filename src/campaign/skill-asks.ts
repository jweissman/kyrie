import type { Operator, Predicate, World } from 'kyr-lang';

interface Asked { name: string; args: string[]; refused: boolean }
// What a module's acts ask a skill for: read by what tells the player who does each and what they lack (SkillReading),
// and by what a spell of theirs would answer (SpellAnswers); kept by its operators (Operators.asks).
export class SkillAsks {
  // The skills a schema names outright (capable(actor, lore)), each with the schemas that do; and the schemas that ask
  // for whatever a thing or a way needs (equippedFor, meets): a change that needs lockwork, a way that needs climbing.
  readonly named: ReadonlyMap<string, ReadonlySet<string>>;
  readonly needing: ReadonlySet<string>;
  // And by the skill each check is made of, the schemas that make it, whether or not they ask for it besides.
  readonly checked: ReadonlyMap<string, ReadonlySet<string>>;
  // And the skills a schema will not have in whoever does it (not capable(actor, rites): a song, sung as no priest
  // would), by the schema.
  readonly refused: ReadonlyMap<string, ReadonlySet<string>>;
  private readonly length: number;
  // What each act asks for, of skills: carried to the next reading, which is of the same acts and those of a place
  // joined to them.
  private readonly each: ReadonlyMap<Operator, Asked[]>;
  // Read once for a module's actions, and again where they grow; was: what was read before.
  static of(actions: readonly Operator[], was?: SkillAsks): SkillAsks {
    return was?.actions === actions && was.length === actions.length ? was : new SkillAsks(actions, was?.each);
  }
  private constructor(private readonly actions: readonly Operator[], was?: ReadonlyMap<Operator, Asked[]>) {
    const named = new Map<string, Set<string>>(), needing = new Set<string>(), checked = new Map<string, Set<string>>();
    const refused = new Map<string, Set<string>>(), each = new Map<Operator, Asked[]>();
    for (const a of actions) {
      if (a.resolve?.name === 'check' && a.resolve.args[1]) { SkillAsks.put(checked, a.resolve.args[1], a.id); }
      const asked = was?.get(a) ?? SkillAsks.calls(a.requires).filter(c => SkillAsks.skilled.has(c.name));
      each.set(a, asked);
      if (!asked.length) { continue; }
      const params = new Set((a.parameters ?? []).map(p => p.name));
      for (const c of asked) {
        if (c.name === 'capable' && c.args[1] && !params.has(c.args[1])) {
          SkillAsks.put(named, c.args[1], a.id);
        }
        if (c.name === 'capable' && c.args[1] && c.refused) { SkillAsks.put(refused, a.id, c.args[1]); }
        if (c.name !== 'capable' && a.id !== 'go') { needing.add(a.id); }
      }
    }
    this.each = each; this.named = named; this.needing = needing; this.checked = checked; this.refused = refused;
    this.length = actions.length;
  }
  private static readonly skilled: ReadonlySet<string> = new Set(['capable', 'equippedFor', 'meets']);
  private static put(of: Map<string, Set<string>>, key: string, id: string) {
    (of.get(key) ?? of.set(key, new Set()).get(key)!).add(id);
  }
  // refused: read under a "not", as what must not be so.
  private static calls(p: Predicate | undefined, out: Asked[] = [], refused = false): Asked[] {
    if (!p) { return out; }
    const node = p as unknown as { kind: string; name?: string; args?: string[]; left?: Predicate; right?: Predicate;
      value?: Predicate };
    if (node.kind === 'call' && node.name) { out.push({ name: node.name, args: node.args ?? [], refused }); }
    if (node.kind === 'and' || node.kind === 'or') {
      this.calls(node.left, out, refused); this.calls(node.right, out, refused);
    }
    if (node.kind === 'not') { this.calls(node.value, out, !refused); }
    return out;
  }
  // What the things near the company need, each need its thing and its kind.
  // Only needs of what is near the company count: the things here, the ways out, and what stands on them.
  needs(world: World, actor: string): readonly { args: readonly string[] }[] {
    if (!world.relates('needs')) { return []; }
    const near = SkillAsks.near(world, actor);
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
