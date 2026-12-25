import type { Call, Change, Module, NumberValue, ObservationView, Operator, Person, Predicate, Value } from './module';
import { World } from './world';
import { Arithmetic } from './arithmetic';
import { Makings } from './makings';

export class ModuleWriter {
  static value(value: Value): string {
    if (value.kind === 'call') { return value.name === Arithmetic.given ? value.args[0]! : World.format(value); }
    if (value.kind === 'count') { return `count(${ModuleWriter.predicate(value.of)})`; }
    if (value.kind === 'arith' && (value.op === 'min' || value.op === 'max')) {
      return `${value.op}(${ModuleWriter.value(value.left)}, ${ModuleWriter.value(value.right)})`;
    }
    if (value.kind === 'arith') { return `(${ModuleWriter.value(value.left)} ${value.op} ${ModuleWriter.value(value.right)})`; }
    // A number below nothing has no figure in Kyr: it is written as what is taken from nothing, which reads again
    // to the same number (`Set storey(x) to -1` could not be read; OR-10486).
    if (value.kind === 'number') { return value.value < 0 ? `(0 - ${-value.value})` : String(value.value); }
    return `(${value.expression})`;
  }
  // A query as its declaration says it.
  static query(query: Module['queries'][number]): string {
    const parameters = query.parameters.map(p => `${p.name}: ${p.type}`).join(', ');
    return `Query ${query.name}(${parameters}) means ${ModuleWriter.predicate(query.body)}.`;
  }
  // A part of a view from up high, as Kyr says it (` view sight north_east near "{w2}"`, ` view way "…"`).
  static view(v: ObservationView | undefined): string {
    if (!v) { return ''; }
    const said = v.part === 'sight' ? `${v.bearing} ${v.reach} ${JSON.stringify(v.seen)}`
      : JSON.stringify(v.part === 'known' ? v.name : v.part === 'way' ? v.way : v.beyond);
    return ` view ${v.part} ${said}`;
  }
  static predicate(predicate: Predicate): string {
    switch (predicate.kind) {
      case 'call': return predicate.of ? `done(${predicate.of})` : World.format(predicate);
      case 'boolean': return String(predicate.value);
      case 'not': return `not (${ModuleWriter.predicate(predicate.value)})`;
      case 'and': case 'or':
        return `(${ModuleWriter.predicate(predicate.left)}) ${predicate.kind} (${ModuleWriter.predicate(predicate.right)})`;
      case 'compare': return `${ModuleWriter.value(predicate.left)} ${predicate.operator} ${ModuleWriter.value(predicate.right)}`;
    }
  }
  // A guarded one as it is written, its guard before it (`If lit(lamp), Assert seen(actor, door).`: Change.when).
  static change(change: Change): string {
    return change.when ? `If ${ModuleWriter.predicate(change.when)}, ${ModuleWriter.unguarded(change)}`
      : ModuleWriter.unguarded(change);
  }
  private static unguarded(change: Change): string {
    if (change.makes) { return Makings.text(change.makes, e => ModuleWriter.entity(e), c => ModuleWriter.change(c)); }
    const call = World.format(change.call);
    switch (change.kind) {
      case 'assert': return `Assert ${call}.`;
      case 'retract': return `Retract ${call}.`;
      case 'set': return `Set ${call} to ${ModuleWriter.value(change.value)}.`;
      case 'increase': return `Increase ${call} by ${ModuleWriter.value(change.value)}.`;
      case 'decrease': return `Decrease ${call} by ${ModuleWriter.value(change.value)}${change.toNothing ? ' or to nothing' : ''}.`;
    }
  }
  static write(module: Module): string {
    const lines = [`Module ${module.id} ${JSON.stringify(module.name)} {`,
      `  Description ${JSON.stringify(module.description)}.`];
    for (const kind of module.kinds) { lines.push(`  Kind ${kind}.`); }
    for (const relation of module.relations) {
      const args = relation.types.map((t, i) => relation.roles?.[i] ? `${relation.roles[i]}: ${t}` : t);
      lines.push(`  Relation ${relation.name}(${args.join(', ')})${relation.exclusive ? ' exclusive' : ''}.`);
    }
    // A Make's own count is declared with it.
    const counts = new Set(module.actions.flatMap(a => [...a.success, ...a.failure]).map(c => c.makes && c.call.name));
    for (const measure of module.measures.filter(m => !counts.has(m.name))) {
      lines.push(`  Measure ${measure.name}(${measure.types.join(', ')})${measure.most !== undefined ? ` at most ${measure.most}` : ''}.`);
    }
    for (const query of module.queries) { lines.push(`  ${ModuleWriter.query(query)}`); }
    if (module.company) {
      const c = module.company;
      lines.push(`  Company ${c.id} ${JSON.stringify(c.name)} of ${c.size} at ${c.place}.`);
    }
    for (const p of module.people ?? []) { lines.push(`  Person ${p.id} ${JSON.stringify(p.name)} ${p.place ? `at ${p.place}` : 'nowhere'} { ${ModuleWriter.person(p)} }`); }
    const declared = new Set([...(module.people ?? []).map(p => p.id), module.company?.id]);
    for (const entity of module.entities.filter(e => !declared.has(e.id))) { lines.push(ModuleWriter.entity(entity)); }
    for (const p of module.pursuits ?? []) {
      lines.push(`  Pursuit ${p.id} for ${p.actor}${p.label ? ` ${JSON.stringify(p.label)}` : ''} priority ${p.priority} when ${ModuleWriter.predicate(p.when)} seeks ${ModuleWriter.predicate(p.target)}${p.using?.length ? ` using ${p.using.join(', ')}${p.planning ? ` planning ${p.planning} steps` : ''}` : ''}.`);
    }
    for (const line of this.rules(module)) { lines.push(line); }
    for (const o of module.observations ?? []) {
      const how = `${o.aspect ? ` as ${o.aspect}` : ''}${o.sense ? ` by ${o.sense}` : ''}${o.by ? ` noticed by ${o.by}` : ''}${o.against ? ` against ${o.against}` : ''}${ModuleWriter.view(o.view)}`;
      lines.push(`  Observe ${o.id} ${o.anchor ?? 'at'} ${o.place}${o.from ? ` from ${o.from}` : ''}${o.about ? ` of ${o.about}` : ''}${how} when ${ModuleWriter.predicate(o.when)} ${JSON.stringify(o.text)}${o.teaches ? ` teaches ${o.teaches}` : ''}.`);
    }
    for (const o of module.objectives ?? []) {
      lines.push(`  Objective ${o.id} when ${ModuleWriter.predicate(o.when)} ${JSON.stringify(o.text)}.`);
    }
    for (const change of module.initial.filter(c => !(c.kind === 'assert' && c.call.name === 'doorHere'
      && module.entities.some(e => e.exit?.door === c.call.args[0]
        && [e.exit!.origin, e.exit!.destination].includes(c.call.args[1]!)))
      && !(c.kind === 'assert' && c.call.name === 'at'
      && module.people?.some(p => p.id === c.call.args[0] && p.place === c.call.args[1])))) { lines.push(`  Initially ${ModuleWriter.change(change)}`); }
    lines.push(`  Budget ${ModuleWriter.value(module.budget)}.`, `  Goal ${ModuleWriter.predicate(module.goal)}.`);
    for (const action of module.actions.filter(a => !a.movement && !a.searchPlace)) {
      lines.push('', ...ModuleWriter.action(action));
    }
    return `${lines.join('\n')}\n}\n`;
  }
  static passage(lines: readonly import('./module').EventLine[]): string {
    return lines.map(l => JSON.stringify(l.text) + (l.by ? ` said by ${l.by}` : '')).join(', ');
  }
  // A place, an exit, a hazard or a plain entity, as its own declaration.
  private static entity(entity: Module['entities'][number]): string {
    if (entity.space) {
      const grid = `${entity.space.grid ? ` at ${entity.space.grid[0]}, ${entity.space.grid[1]}` : ''}${entity.space.shelter ? ` ${entity.space.shelter}` : ''}`
        + (entity.space.depth ? ` ${entity.space.depth} down` : '');
      const alias = entity.alias ? ` seen as ${JSON.stringify(entity.alias.name)} until ${entity.alias.until}` : '';
      return `  Place ${entity.id} ${JSON.stringify(entity.name)} is ${entity.space.kind}${entity.space.parent ? ` within ${entity.space.parent}` : ''}${grid}${alias}.`;
    }
    if (entity.exit) {
      const e = entity.exit;
      return `  Exit ${entity.id} ${JSON.stringify(entity.name)} from ${e.origin} to ${e.destination} by ${e.mode}${e.door ? ` through ${e.door}` : ''}${e.knowledge ? ` known by ${e.knowledge}` : ''}.`;
    }
    if (entity.type === 'hazard' && entity.effect) {
      return `  Hazard ${entity.id} ${JSON.stringify(entity.name)} means ${JSON.stringify(entity.effect)}.`;
    }
    const name = entity.lines ? this.passage(entity.lines) : JSON.stringify(entity.name);
    return `  Entity ${entity.id}: ${entity.type} ${name}${entity.creatureId ? ` bound to ${entity.creatureId}` : ''}${entity.runs ? ` running ${entity.runs}` : ''}${this.law(entity.law)}.`;
  }
  // What a law says of the ways of its places, as it is written (LawPart).
  private static law(law: Module['entities'][number]['law']): string {
    if (!law) { return ''; }
    const { falls, needs, into, openings } = law, end = into?.to ? `going to ${into.to}` : `from ${into?.id}`;
    return [...falls ? [`one way down${falls.unless ? ` unless ${ModuleWriter.predicate(falls.unless)}` : ''}`] : [],
      ...needs ? [`needing ${needs.join(' or ')}`] : [], ...into ? [`needing ${into.needs.join(' or ')} ${end}`] : [],
      ...(openings ?? []).map(o => `opening when ${ModuleWriter.predicate(o.when)}${o.shut ? ` ${JSON.stringify(o.shut)}` : ''}`)]
      .map(part => ` ${part}`).join('');
  }
  // Write the originating declaration. A generated receipt key is never a Kyr expression.
  private static rules(module: Module): string[] {
    const lines: string[] = [];
    const arrivals = new Set(module.people?.filter(p => p.arrives).map(p => `${p.id}_arrives`));
    for (const rule of module.rules ?? []) {
      const receipt = rule.effects[0]?.call.ofRule;
      if (receipt && arrivals.has(receipt)) { continue; }
      const anchor = rule.place ? `${rule.heard ? ' heard' : ''} ${rule.anchor ?? 'at'} ${rule.place}` : '';
      if (receipt === rule.id && rule.when.kind === 'and') {
        const words = this.passage(rule.lines ?? [{ text: rule.say ?? '', by: rule.by }]);
        const teaches = rule.teaches ? ` teaches ${rule.teaches}` : '';
        const effects = rule.effects.slice(1).map(c => this.change(c)).join(' ');
        const tail = effects ? ` then { ${effects} }` : '.';
        lines.push(`  Event ${rule.id}${anchor} when ${this.predicate(rule.when.left)} ${words}${teaches}${tail}`);
        continue;
      }
      lines.push(`  Rule ${rule.id}${anchor} when ${ModuleWriter.predicate(rule.when)}${rule.say ? ` says ${this.passage([{ text: rule.say, by: rule.by }])}` : ''}${rule.again ? ` again ${JSON.stringify(rule.again)}` : ''}${(rule.then ?? []).map(t => ` then ${JSON.stringify(t)}`).join('')}${rule.teaches ? ` teaches ${rule.teaches}` : ''} {`);
      rule.effects.forEach(c => lines.push(`    ${ModuleWriter.change(c)}`));
      lines.push('  }');
    }
    return lines;
  }
  private static action(action: Operator): string[] {
    const parameters = action.parameters ? `(${action.parameters.map(p => `${p.name}: ${p.type}`).join(', ')})` : '';
    const gate = action.requires;
    const once = gate.kind === 'and' && gate.right.kind === 'not' && gate.right.value.kind === 'call'
      && gate.right.value.of === action.id && action.success.at(-1)?.call.of === action.id;
    const lines = [`  Action ${action.id}${parameters} ${JSON.stringify(action.name)}${once ? ' once' : ''} {`,
      `    Description ${JSON.stringify(action.description)}.`,
      `    Requires ${ModuleWriter.predicate(once ? gate.left : gate)}.`,
      `    Cost ${action.cost}. Time ${action.duration ? ModuleWriter.value(action.duration) : action.time}.`];
    if (action.report) { lines.push(`    Result ${JSON.stringify(action.report)}.`); }
    if (action.otherwise) { lines.push(`    Otherwise ${JSON.stringify(action.otherwise)}.`); }
    for (const t of action.told ?? []) {
      lines.push(`    ${t.failed ? 'Otherwise' : 'Result'} ${JSON.stringify(t.text)} when ${ModuleWriter.predicate(t.when)}.`);
    }
    for (const c of action.called ?? []) {
      lines.push(`    Called ${JSON.stringify(c.text)} when ${ModuleWriter.predicate(c.when)}.`);
    }
    if (action.until) { lines.push(`    Time until ${action.until.day ? `day ${action.until.day} ` : ''}hour ${action.until.hour}.`); }
    if (action.seen) { lines.push(`    Seen ${JSON.stringify(action.seen)}.`); }
    if (action.perceived) { lines.push(`    Perceived by ${action.perceived.join(' and ')}.`); }
    if (action.speaker ?? action.addressee) { lines.push(`    Speaker ${action.speaker ?? action.addressee}.`); }
    if (action.grave) { lines.push(`    Grave ${JSON.stringify(action.grave)}.`); }
    if (action.resolve) { lines.push(`    Resolve ${World.format(action.resolve)}.`); }
    if (action.interrupt) { lines.push(`    Interrupted when ${ModuleWriter.predicate(action.interrupt)}.`); }
    if (action.watchful) { lines.push('    Watchful.'); }
    if (action.meanwhile) { lines.push(`    Meanwhile ${action.meanwhile.map(c => World.format(c)).join(', ')}.`); }
    lines.push('    On success {', ...(once ? action.success.slice(0, -1) : action.success).map(change => `      ${ModuleWriter.change(change)}`), '    }');
    if (action.failure.length) {
      lines.push('    On failure {', ...action.failure.map(change => `      ${ModuleWriter.change(change)}`), '    }');
    }
    lines.push('  }');
    return lines;
  }
  // Only authored identity is written back, so a reparse cannot turn a default into an authored value.
  static person(p: Person): string {
    const authored = new Set(p.authored ?? []);
    // A species person has a kind and no class; every person of an ancestry has one (commoner by default).
    const species = authored.has('raceId') && p.classId === undefined;
    return [p.role ? `Role ${JSON.stringify(p.role)}.` : '', species ? `${p.device ? 'Device' : 'Species'} ${p.raceId}.` : '',
      p.arrives ? `Arrives at ${p.arrives.place} when ${this.predicate(p.arrives.when)}.` : '',
      p.aspect ? `Aspect ${p.aspect}.` : '', p.template ? `Undead ${p.template}.` : '',
      ...(p.variations ?? []).map(v => `Variant ${v}.`),
      p.creature ? `Creature ${Object.entries(p.creature).map(([k, v]) => `${k} ${v}`).join(', ')}.` : '',
      p.count && p.count !== 1 ? `Numbers ${p.count}.` : '',
      p.names?.length ? `Called ${p.names.map(n => JSON.stringify(n)).join(', ')}.` : '',
      ...(p.wants ?? []).map(w => `Wants ${w}.`),
      !species && authored.has('raceId') ? `Ancestry ${p.raceId}.` : '',
      !species && authored.has('classId') ? `Calling ${p.classId}.` : '', authored.has('level') ? `Level ${p.level}.` : '',
      ...(p.traits ?? []).map(t => `Trait ${t}.`), ...(p.gear ?? []).map(g => `Carries ${g}.`),
      p.professionId ? `Profession ${p.professionId}.` : '', p.backgroundId ? `Background ${p.backgroundId}.` : '',
      p.persona ? `Persona ${Object.entries(p.persona).map(([w, g]) => `${w} ${g}`).join(', ')}.` : '',
      p.actions.length ? `Uses ${p.actions.join(', ')}.` : '', p.horizon ? `Plans ${p.horizon} steps.` : '']
      .filter(Boolean).join(' ');
  }
  static call(name: string, ...args: string[]): Call { return { kind: 'call', name, args }; }
  static number(value: number): NumberValue { return { kind: 'number', value }; }
  // The same value with each measure in it read through f (bound, namespaced, imported).
  static calls(value: Value, f: (call: Call) => Call): Value {
    if (value.kind === 'call') { return f(value); }
    if (value.kind === 'arith') { return { ...value, left: this.calls(value.left, f), right: this.calls(value.right, f) }; }
    if (value.kind === 'count') { return { ...value, of: this.conditionCalls(value.of, f) }; }
    return { ...value };
  }
  // The same for a condition: each call in it, and in what it compares.
  static conditionCalls(p: Predicate, f: (call: Call) => Call): Predicate {
    switch (p.kind) {
      case 'call': return f(p);
      case 'not': return { ...p, value: this.conditionCalls(p.value, f) };
      case 'and': case 'or': return { ...p, left: this.conditionCalls(p.left, f), right: this.conditionCalls(p.right, f) };
      case 'compare': return { ...p, left: this.calls(p.left, f), right: this.calls(p.right, f) };
      default: return { ...p };
    }
  }
}
