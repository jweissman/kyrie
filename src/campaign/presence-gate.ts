import { type Call, type Operator, type Predicate, type World, ModuleWriter } from 'kyr-lang';

// Who must be with the actor for an action to be possible at all, read from its precondition (Mission 21: a campaign
// of 1 292 actions, two in three a word with someone, grounded every one at every step, the speakers nearly all
// elsewhere: a third of an hour's waiting in the Book of Faces). An action is gated on someone S where its
// precondition, a conjunction at its top, holds at(actor, site) and, beside it, a part every branch of which holds
// at(S, site) or travelsWith(S, actor); then the action is grounded only where S is where the actor is, or travels
// with it. Nothing else is assumed: an action not of that shape is not gated, and grounded as before.
// And an action done at one place (its precondition, at its top, holds at(actor, P) for a place P named: a town's
// "Lend a hand" on its own green, a rented room's letter) is shut wherever else the actor stands: every town's had been
// grounded at every step, in every other town, to find it was not there (the golden walk's five greens, 28 times each).
export class PresenceGate {
  // Each action's gate, read once: who it needs beside the actor, and the place it is done at.
  private static readonly gates = new WeakMap<Operator, { who?: string; site?: string }>();
  // Whether an action may be possible for an actor in this world, by who it needs beside the actor.
  static open(world: World, schema: Operator, actor: string): boolean {
    const who = this.gate(schema), site = this.site(schema);
    if (!who && !site) { return true; }
    const here = world.one('at', actor);
    if (site && here !== site) { return false; }
    if (!who) { return true; }
    return (here !== undefined && world.one('at', who) === here)
      || world.test(ModuleWriter.call('travelsWith', who, actor));
  }
  // Everyone who may be with an actor in this world, found once for all its actions (see bars): those where it is, and
  // those who travel with it. As many or more than open admits, never fewer: a gate it leaves open is still tested.
  static with(world: World, actor: string): Set<string> {
    const out = new Set<string>(), here = world.declares('at') ? world.one('at', actor) : undefined;
    if (here !== undefined) { for (const fact of world.relatedTo('at', here)) { out.add(fact.args[0]!); } }
    if (!world.declares('travelsWith')) { return out; }
    for (const fact of world.relatedTo('travelsWith', actor)) { out.add(fact.args[0]!); }
    return out;
  }
  // What shuts an action for an actor: who it needs, where they are not among those with it (with), or the place it is
  // done at, where the actor stands at another (here); none where neither does. Shut by one, it stays so till that one
  // is among them, or the actor stands there (KeptGroundings files it by what is given here).
  static bars(schema: Operator, present: ReadonlySet<string>, here?: string): string | undefined {
    const who = this.gate(schema), site = this.site(schema);
    return who && !present.has(who) ? who : site && site !== here ? site : undefined;
  }
  // The place an action is done at, named at the top of its precondition (at(actor, P), P no parameter), if one is.
  static site(schema: Operator): string | undefined { return this.gated(schema).site; }
  private static placed(schema: Operator): string | undefined {
    const names = new Set((schema.parameters ?? []).map(p => p.name));
    return this.conjuncts(schema.requires).filter((p): p is Call => p.kind === 'call')
      .find(p => p.name === 'at' && p.args[0] === 'actor' && p.args[1] !== undefined
        && this.constant(p.args[1], names))?.args[1];
  }
  static gate(schema: Operator): string | undefined { return this.gated(schema).who; }
  private static gated(schema: Operator): { who?: string; site?: string } {
    let g = this.gates.get(schema);
    if (!g) {
      const who = this.read(schema), site = this.placed(schema);
      g = { ...who ? { who } : {}, ...site ? { site } : {} };
      this.gates.set(schema, g);
    }
    return g;
  }
  private static read(schema: Operator): string | undefined {
    const parts = this.conjuncts(schema.requires);
    const site = parts.filter((p): p is Call => p.kind === 'call')
      .find(p => p.name === 'at' && p.args[0] === 'actor')?.args[1];
    if (!site || !(schema.parameters ?? []).some(p => p.name === site)) { return undefined; }
    const names = new Set((schema.parameters ?? []).map(p => p.name));
    for (const part of parts) {
      const who = this.needs(part, site, names);
      if (who) { return who; }
    }
    return undefined;
  }
  // The constant every branch of a part needs beside the actor (at the site, or travelling with it), if one does.
  private static needs(part: Predicate, site: string, names: Set<string>): string | undefined {
    const branches = this.branches(part), found = branches.map(b => this.beside(this.conjuncts(b), site, names));
    const first = found[0];
    return first && found.every(f => f === first) ? first : undefined;
  }
  private static beside(atoms: Predicate[], site: string, names: Set<string>): string | undefined {
    for (const a of atoms) {
      if (a.kind !== 'call') { continue; }
      const c = a as Call, who = c.args[0];
      if (who === undefined || !this.constant(who, names)) { continue; }
      if ((c.name === 'at' && c.args[1] === site) || (c.name === 'travelsWith' && c.args[1] === 'actor')) { return who; }
    }
    return undefined;
  }
  // One named, not a parameter of the action nor an unknown of its rule.
  private static constant(arg: string, names: Set<string>): boolean { return !arg.startsWith('?') && !names.has(arg); }
  private static conjuncts(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
  private static branches(p: Predicate): Predicate[] {
    return p.kind === 'or' ? [...this.branches(p.left), ...this.branches(p.right)] : [p];
  }
}
