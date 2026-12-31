import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CampaignAssembly } from '../../src/campaign/campaign-assembly';
import { KyrInterpreter, type KyrAct, type KyrDice, ModuleCompiler, ModuleParser, VocabularyContext, type Module,
  type World, type WorldRule, type WorldState } from 'kyr-lang';

// Kyr's reference interpreter beside Kyrie's runtime over the fragment corpus (OR-2561): with KYR_ORACLE set to a
// file, every tiny world a spec starts (Tiny) is begun on the reference too, among the kernel's declarations (its
// kinds, relations, measures and queries; none of its rules) and what it reads of the other shared packages' (OR-8591),
// and after each step the spec plays, the facts and measures of the fragment's own are compared. Each fragment's
// verdict is a line of the file: outside the reference's semantics (and why), agreeing so far, or differing (and
// where), written again after each step (the last line of each is its verdict). Read by scripts/kyr-oracle.ts. Off,
// it does nothing.
type Verdict = { n: number; spec: string; module: string; verdict: 'outside' | 'agree' | 'differ'; why?: string;
  steps: number };
export class KyrOracle {
  private static kernel?: Module[];
  private static count = 0;
  private steps = 0;
  private differs?: string;
  // The host's own act this step (not the fragment's, and no walk), and whether it took the fragment outside.
  private hosted = false;
  private left = false;
  private constructor(private readonly at: { out: string; spec: string; n: number }, private readonly module: Module,
    private run: KyrInterpreter, private readonly host: { came?: boolean }) {}
  // Asked before a tiny world starts, where KYR_ORACLE names a file: the host keeps the world each game began in.
  static ready() {
    KyrOracle.before = undefined;
    if (process.env.KYR_ORACLE) { CampaignAssembly.begun ??= before => { KyrOracle.before = before; }; }
  }
  private static before?: World;
  // Begun beside a tiny world, where KYR_ORACLE names a file; outside the reference's semantics, said so and not
  // begun.
  static begin(text: string, world: World): KyrOracle | undefined {
    const out = process.env.KYR_ORACLE;
    if (!out) { return undefined; }
    const kyr = /^\s*(\/\/[^\n]*\n\s*)*Module\s/.test(text) ? text : `Module t "A world of one module" {\n${text}\n}`;
    const spec = this.spec(), n = ++this.count, verdict = (why: string, module = '?') =>
      appendFileSync(out, `${JSON.stringify({ n, spec, module, verdict: 'outside', why, steps: 0 } satisfies Verdict)}\n`);
    let parsed: Module;
    try { parsed = this.joined(ModuleParser.parse(kyr)); } catch (e) {
      verdict(this.reason((e as Error).message)); return;
    }
    const why = this.outside(this.withMembers(parsed, world));
    if (why) { verdict(why, parsed.id); return; }
    // A way of the fragment's is walked by the kernel's own act (data/rules/passages.kyr's go), which is Kyr, and a
    // company has been where it stands, which the engine writes (CommittedWorld.been) and the reference has a rule for.
    const walked = !parsed.entities.some(e => e.type === 'passage') ? parsed : { ...parsed,
      actions: [...parsed.actions, this.walking()],
      rules: [...parsed.rules ?? [], this.been()] };
    // Checked as the compiler checks a module, before the host's members are joined to it (the compiler binds a
    // member to a creature, which the reference has none of).
    let declared: Module;
    try { declared = this.declared(walked); } catch (e) {
      verdict(this.reason((e as Error).message), parsed.id); return;
    }
    const module = this.withMembers(declared, world);
    // Begun in the world the host began in, before its rules (CampaignAssembly.begin): the reference fires them itself.
    const begun = this.before ?? world;
    // A check comes off on the reference as it came off on the host (OR-8592): the host's draw for the act, keyed by
    // its identity, given as the reference's dice.
    const host = { came: undefined as boolean | undefined };
    const dice: KyrDice = { check: act => {
      if (host.came === undefined) { throw new Error(`${act}: a check the host did not make`); }
      return host.came;
    } };
    let run: KyrInterpreter;
    try { run = KyrInterpreter.start(module, this.state(module, begun), dice); } catch (e) {
      verdict(this.reason((e as Error).message), parsed.id); return;
    }
    const oracle = new KyrOracle({ out, spec, n }, module, run, host);
    oracle.compare(world, 'the start');
    return oracle;
  }
  // Asked before each step: where the fragment's facts are no longer as the last step left them, the spec has put them
  // so itself (Journey.assert, Campaign.commitWorld), which the reference has no act for: outside it from then on.
  before(world: World) {
    if (this.differs || !this.difference(world, 'the spec')) { return; }
    this.differs = "the spec's own hand on the world"; this.left = true;
    this.compare(world, 'the spec');
  }
  // A step played on the host, taken on the reference where it is the fragment's own act (by its words); another (the
  // host's wait, a way of the kernel's) is the host's alone.
  // came: whether the host's act came off (its event's result), which a check of the reference's is drawn as.
  step(label: string, world: World, came?: boolean) {
    if (this.differs) { return; }
    this.host.came = came;
    const act = this.run.offered().find(a => a.label === label);
    try {
      if (act) { this.take(act); }
      else if (this.module.actions.some(a => a.name === label && (a.topic || a.speaker))) {
        // A topic is asked within the talk the host opens (who is spoken with), which the reference has not.
        this.differs = 'talk the host opens'; this.left = true;
      }
      else if (this.module.actions.some(a => a.name === label)) {
        this.differs = `${label}: offered by the host, not by the reference`;
      }
      else { this.walk(world, label); }
    } catch (e) { this.differs = `${label}: ${KyrOracle.reason((e as Error).message)}`; }
    this.steps++;
    this.compare(world, label);
  }
  // A command the host performed (as the page sends it): the fragment's act where it is one, by its id as the
  // reference names it; else a walk, as a step's.
  performed(command: string, world: World, came?: boolean) {
    if (this.differs) { return; }
    this.host.came = came;
    const plain = command.replaceAll(`${this.module.id}__own_`, '').replaceAll(`${this.module.id}__`, '');
    try {
      // By its bound id, or by its name alone where the host grounds an act of one binding so (t__take_bell).
      const offered = this.run.offered(), named = offered.filter(a => a.action === plain);
      const act = offered.find(a => a.id.replaceAll(' ', '') === plain) ?? (named.length === 1 ? named[0] : undefined);
      if (act) { this.take(act); } else { this.walk(world, command); }
    } catch (e) { this.differs = `${command}: ${KyrOracle.reason((e as Error).message)}`; }
    this.steps++;
    this.compare(world, command);
  }
  // The fragment's act taken on the reference. A topic is asked within the talk the host opens (who is spoken with,
  // met: the kernel's), which the reference has not: where what it did differs, that is why.
  private take(act: KyrAct) {
    const declared = this.module.actions.find(a => a.id === act.action);
    this.talked = !!(declared?.topic || declared?.speaker);
    this.run = this.run.take(act.id).next;
  }
  private talked = false;
  // A step the host took that is not the fragment's act: where it moved one of the fragment's companies (a way, or
  // several on one itinerary), the reference walks it there by the kernel's go, the fewest ways first; where none
  // takes it there, the two differ. A step that moves nobody (the host's wait) is the host's alone.
  // One that no way takes there is asked again once the others are walked: the fragment's own rule may have put it
  // there as they came in (Rook, brought up to the yard by the company's coming to the vault, and written before it in
  // the file: OR-12936).
  private walk(world: World, label: string) {
    this.hosted = true;
    const groups = this.module.entities.filter(e => e.type === 'group').map(e => e.id);
    for (const g of groups.filter(x => this.astray(world, x))) {
      const there = this.astray(world, g);
      if (!there) { continue; }
      if (this.unseen(label)) { this.differs = "the host's own act"; this.left = true; return; }
      this.differs = `${label}: the host took ${g} to ${there}, which no way of the reference reaches`; return;
    }
  }
  // Where the host has a company that the reference has elsewhere and walks there by no way; none where it stands there
  // already, or is walked there now.
  private astray(world: World, g: string): string | undefined {
    const there = this.where(this.own(world, `${this.module.id}__`), g), here = this.where(this.own(this.run.world), g);
    if (!there || there === here) { return undefined; }
    this.hosted = false;
    const path = this.path(g, there);
    if (path) { this.run = path; }
    return path ? undefined : there;
  }
  // Whether a company taken where no way of the reference reaches was taken by what the reference cannot see: a host's
  // act that is no way's walk (a talk that brings someone in), or a way opened by an earlier act of the host's alone
  // (a wheel turned by the kernel's change, whose facts are the kernel's and not compared). A walk by the kernel's go
  // with nothing of the host's before it differs.
  private unseen(label: string): boolean {
    return this.hostedBefore || /^\w+\(/.test(label) && !label.startsWith('go(');
  }
  // Whether a step before this one was the host's alone (no act of the fragment's, no company moved).
  private hostedBefore = false;
  private where(facts: string[], g: string): string | undefined {
    return facts.find(f => f.startsWith(`at(${g}, `))?.slice(`at(${g}, `.length, -1);
  }
  // The reference walked by go, breadth first, to where a company is to be; none past eight ways.
  private path(g: string, to: string): KyrInterpreter | undefined {
    let frontier = [this.run];
    const seen = new Set([this.where(this.own(this.run.world), g)]);
    for (let depth = 0; depth < 8 && frontier.length; depth++) {
      const next: KyrInterpreter[] = [];
      for (const run of frontier) {
        for (const act of run.offered().filter(a => a.action === 'go' && a.binding.actor === g)) {
          const after = run.take(act.id).next, at = this.where(this.own(after.world), g);
          if (at === to) { return after; }
          if (!seen.has(at)) { seen.add(at); next.push(after); }
        }
      }
      frontier = next;
    }
    return undefined;
  }
  // After a step, the two compared. Where the host's own act (a blow in a fight, a hand hired: no act of the
  // fragment's, no way walked) changed the fragment's facts, the fragment is outside the reference from then on, which
  // cannot say what a host's act does; any other difference is one.
  private compare(world: World, after: string) {
    const hosted = this.hosted, talked = this.talked;
    this.hostedBefore ||= hosted;
    this.hosted = this.talked = false;
    if (!this.differs) {
      this.differs = this.difference(world, after);
      if (this.differs && hosted) { this.differs = "the host's own act"; this.left = true; }
      if (this.differs && (talked || this.put(world))) { this.differs = 'talk the host opens'; this.left = true; }
    }
    this.parted ||= !this.left && this.ruled(world);
    if (this.differs && !this.left && this.parted) { this.differs = "a shared package's rule"; this.left = true; }
    const verdict = this.left ? 'outside' : this.differs ? 'differ' : 'agree';
    const v: Verdict = { n: this.at.n, spec: this.at.spec, module: this.module.id, verdict, steps: this.steps,
      ...this.differs ? { why: this.differs } : {} };
    appendFileSync(this.at.out, `${JSON.stringify(v)}\n`);
  }
  // Whether all that differs is a question put on the host by whoever came with it (Comers), who opens the talk
  // themselves: the reference has no talk to be opened, whoever opens it.
  private put(world: World): boolean {
    const ours = this.own(this.run.world), host = this.own(world, `${this.module.id}__`);
    const { actions, id } = this.module, asked = actions.filter(a => a.topic && a.speaker
      && actions.some(b => b.answers === a.id)).map(a => `receipt(${id}:act:${a.id})`);
    const more = host.filter(x => !ours.includes(x));
    return !!more.length && ours.every(x => host.includes(x)) && more.every(x => asked.includes(x));
  }
  // Whether the shared packages' rules had, at this step or one before it, a hand in what the fragment reads.
  private parted = false;
  // Whether what the two differ in came of the shared packages' own rules, which the host fires and the reference has
  // not: a fact those rules write and a rule or an act of the fragment's asks for, true of one and not of the other
  // (sentBack, taken back once the company is told of it); or one of the fragment's own people stood elsewhere, of
  // whom a package that moves people says something (a messenger, once sent).
  private ruled(world: World): boolean {
    const { written, moving } = KyrOracle.sharedRules(), prefix = `${this.module.id}__`;
    const asked = JSON.stringify([this.module.rules ?? [], this.module.actions.map(a => a.requires)]);
    const names = new Set([...written].filter(n => asked.includes(`"name":"${n}"`)));
    const host = this.facts(world, prefix), ours = this.facts(this.run.world), of = (facts: string[]) =>
      facts.filter(f => names.has(f.slice(0, f.indexOf('(')))).sort().join(' ');
    if (of(host) !== of(ours)) { return true; }
    const at = (own: string[], g: string) => this.where(own, g);
    return this.module.entities.some(e => e.type === 'group' && at(host, e.id) !== at(ours, e.id)
      && host.some(f => moving.has(f.slice(0, f.indexOf('('))) && f.slice(f.indexOf('(') + 1).startsWith(`${e.id}, `)));
  }
  private facts(world: World, prefix = ''): string[] {
    const plain = (s: string) => KyrOracle.plain(s, prefix);
    return world.snapshot.relations.map(r => `${plain(r.name)}(${r.args.map(plain).join(', ')})`);
  }
  private difference(world: World, after: string): string | undefined {
    const host = this.own(world, `${this.module.id}__`), ours = this.own(this.run.world);
    const only = (a: string[], b: string[]) => a.filter(x => !b.includes(x));
    const [h, r] = [only(host, ours), only(ours, host)];
    return h.length || r.length
      ? `after ${after}: host ${h.slice(0, 4).join(' ') || '-'}; reference ${r.slice(0, 4).join(' ') || '-'}` : undefined;
  }
  // The fragment's own facts and measures, and where its own entities are, as the reference names them.
  private own(world: World, prefix = ''): string[] {
    const plain = (s: string) => KyrOracle.plain(s, prefix);
    const m = this.module, own = new Set(m.entities.filter(e => !KyrOracle.sharedNames().entities.has(e.id))
      .map(e => e.id));
    const names = new Set([...m.relations, ...m.measures].map(s => s.name)
      .filter(n => !KyrOracle.sharedNames().functions.has(n)));
    const { relations, measures } = world.snapshot;
    return [...relations.map(r => ({ name: plain(r.name), args: r.args.map(plain) }))
      .filter(r => names.has(r.name) || (r.name === 'at' && own.has(r.args[0]!)))
      .map(r => `${r.name}(${r.args.join(', ')})`),
    ...measures.map(x => ({ name: plain(x.call.name), args: x.call.args.map(plain), value: x.value }))
      .filter(x => names.has(x.name)).map(x => `${x.name}(${x.args.join(', ')})=${x.value}`)].sort();
  }
  // A name of the host's as the reference has it.
  private static plain(s: string, prefix: string): string {
    return prefix && s.startsWith(`${prefix}own_`) ? s.slice(prefix.length + 4)
      // What an act made is named for what it was made with (WorldMade), each named by the host within it too.
      : prefix && s.startsWith(prefix) ? s.slice(prefix.length).replaceAll(`__${prefix}`, '__') : s;
  }
  // The host's world as it begins, as the reference names it: each fact and measure of a name the module (or the
  // kernel) declares, the host's own (able, company, what is known) with the fragment's.
  private static state(m: Module, world: World): WorldState {
    const prefix = `${m.id}__`, plain = (s: string) => s.startsWith(`${prefix}own_`) ? s.slice(prefix.length + 4)
      : s.startsWith(prefix) ? s.slice(prefix.length) : s;
    const relations = new Set(m.relations.map(r => r.name)), measures = new Set(m.measures.map(r => r.name));
    const ids = new Set(m.entities.map(e => e.id));
    const known = (args: string[]) => args.every(a => ids.has(a) || /^-?\d/.test(a));
    const { relations: facts, measures: values } = world.snapshot;
    return { relations: facts.map(r => ({ ...r, name: plain(r.name), args: r.args.map(plain) }))
      .filter(r => relations.has(r.name) && known(r.args)),
    measures: values.map(x => ({ call: { ...x.call, name: plain(x.call.name), args: x.call.args.map(plain) },
      value: x.value })).filter(x => measures.has(x.call.name) && known(x.call.args)) };
  }
  // What the reference cannot say of a module: what only a host does.
  private static outside(m: Module): string | undefined {
    // An act resolved by a check is the reference's (its dice the host's draw); by anything else (a fight, a purchase,
    // a spell), the host's.
    const hosted = m.actions.find(a => !KyrInterpreter.offers(a));
    if (hosted) { return `an act resolved by ${hosted.resolve!.name}`; }
    // Talk is the fragment's acts (its topics), the host's opening of it a step of its own.
    if ((m.observations ?? []).some(o => o.teaches)) { return 'an observation that teaches'; }
    // A person is an entity where it stands, its facts the module's; a staging (a situation of the library installed
    // beside) is the host's.
    // What the host's own acts do to them (a blow, a hire) takes the fragment outside where it does (see compare).
    if ((m.stagings ?? []).length) { return 'a staging'; }
    if ((m.pursuits ?? []).length) { return 'pursuits'; }
    // A way the kernel's go walks is the reference's; an exit (the host's own way out), and a way that needs
    // something carried or known of the company's members, are the host's.
    if (m.entities.some(e => e.exit)) { return 'an exit'; }
    if (m.initial.some(c => c.kind === 'assert' && ['needs', 'needsInto'].includes(c.call.name))) {
      return 'a way that needs something';
    }
    // A parameter the host grounds in what it makes (the company's members, their things), which the module does not
    // declare.
    if (m.actions.some(a => (a.parameters ?? []).some(p => p.type !== 'entity'
      && !m.entities.some(e => e.type === p.type)))) { return 'a parameter only the host grounds'; }
    if ((m.rules ?? []).some(r => r.anchor || r.place || r.held || r.teaches)) { return 'a rule heard or placed'; }
    // The company's members are the host's (made of its party, not declared): what reads them (memberOf, awake, a
    // calling) is the host's to say.
    if (m.actions.some(a => a.duration || a.until || a.interrupt)
      || JSON.stringify([m.rules ?? [], m.actions.map(a => a.requires)]).includes('"clock"')) { return 'time'; }
    return undefined;
  }
  // The host's members of the fragment's companies, and what their facts name besides (a calling), as the reference's
  // entities: the host makes them of its party, and the fragment's acts and rules read them (memberOf, awake,
  // hasCalling, an act's member).
  private static withMembers(m: Module, world: World): Module {
    const prefix = `${m.id}__`, plain = (s: string) => s.startsWith(prefix) ? s.slice(prefix.length) : s;
    const groups = new Set(m.entities.filter(e => e.type === 'group').map(e => e.id));
    const facts = world.snapshot.relations;
    const members = new Set(facts.filter(r => r.name === 'memberOf' && groups.has(plain(r.args[1]!))).map(r => plain(r.args[0]!)));
    const types = new Map(m.relations.map(s => [s.name, s.types]));
    const made = new Map<string, string>([...members].map(id => [id, 'member']));
    for (const r of facts.filter(f => members.has(plain(f.args[0] ?? '')))) {
      r.args.slice(1).forEach((a, i) => { const t = types.get(r.name)?.[i + 1];
        if (t && t !== 'entity' && !m.entities.some(e => e.id === plain(a))) { made.set(plain(a), t); } });
    }
    const named = (id: string) => world.module.entities.find(e => e.id === id || plain(e.id) === id)?.name ?? id;
    return { ...m, entities: [...m.entities, ...[...made].filter(([id]) => !m.entities.some(e => e.id === id))
      .map(([id, type]) => ({ id, type, name: named(id) }))] };
  }
  private static reason(message: string): string {
    return message.split('\n')[0]!.replace(/Line \d+, col \d+: /, '').replace(/\b[a-z]\w*__\w+/g, '…').slice(0, 80);
  }
  // A fragment's module with the kernel's declarations beside its own (its own first, where a name is both).
  private static joined(m: Module): Module {
    const kernel = this.kernelModules(), mine = new Set([...m.relations, ...m.measures, ...m.queries].map(s => s.name));
    const pick = <T extends { name: string }>(own: T[], of: (k: Module) => T[]) =>
      [...own, ...new Map(kernel.flatMap(of).filter(s => !mine.has(s.name)).map(s => [s.name, s])).values()];
    return { ...m, kinds: [...new Set([...m.kinds, ...kernel.flatMap(k => k.kinds)])],
      relations: pick(m.relations, k => k.relations), measures: pick(m.measures, k => k.measures),
      queries: pick(m.queries, k => k.queries),
      entities: [...m.entities, ...kernel.flatMap(k => k.entities).filter(e => !m.entities.some(x => x.id === e.id))] };
  }
  // The kernel's walking (passages.kyr's go: its words the reference's, its time the host's).
  private static walking(): Module['actions'][number] {
    return this.kernelModules().flatMap(m => m.actions).find(a => a.id === 'go')!;
  }
  private static been(): WorldRule {
    return ModuleParser.parse(`Module standing "Where a company stands" {
      Relation company(group). Relation been(group, place).
      Rule been_there when company(?c) and at(?c, ?p) and not been(?c, ?p) { Assert been(?c, ?p). }
    }`).rules![0]!;
  }
  private static kernelModules(): Module[] {
    const root = join(import.meta.dir, '../../data/rules');
    const names = (JSON.parse(readFileSync(join(root, 'packages.json'), 'utf8')) as { kernel: string[] }).kernel;
    return this.kernel ??= names.map(n => ModuleParser.parseWithin(VocabularyContext.none.fork(),
      readFileSync(join(root, `${n}.kyr`), 'utf8')));
  }
  // A fragment checked as the compiler checks a module, with what it reads of the shared rules beyond the kernel
  // declared beside it (OR-8591: `sells` and the kind `service` are services.kyr's, `temperament` inhabitants.kyr's,
  // `looking` probing.kyr's): each name the check finds unknown that a package declares, its kind, relation, measure,
  // query or entity joined, and checked again, as the runtime installs them. A name its horizon does not install fails
  // on the host before the oracle begins, so whatever the fragment reads of them is installed. Their rules are not the
  // reference's (the host fires them, as the kernel's), and their facts are not compared (own).
  private static declared(m: Module): Module {
    for (let tries = 0; ; tries++) {
      try { new ModuleCompiler(KyrInterpreter.capabilities).validate(m); return m; } catch (e) {
        const message = (e as Error).message, name = KyrOracle.unknown.exec(message)?.slice(1).find(Boolean);
        const found = name && tries < 24 ? this.sharedDeclaration(name, m) : undefined;
        if (!found) { throw e; }
        m = found;
      }
    }
  }
  private static readonly unknown = /Unknown kind (\w+)|Unknown function or arity: (\w+)|Invalid argument (\w+)/;
  // The module with a shared package's declaration of a name joined, where one declares it and the module has not.
  private static sharedDeclaration(name: string, m: Module): Module | undefined {
    for (const k of this.sharedModules()) {
      if (k.kinds.includes(name) && !m.kinds.includes(name)) { return { ...m, kinds: [...m.kinds, name] }; }
      const of = <T extends { name: string }>(own: T[], theirs: T[]) => !own.some(s => s.name === name)
        && theirs.find(s => s.name === name);
      const r = of(m.relations, k.relations), x = of(m.measures, k.measures), q = of(m.queries, k.queries);
      if (r) { return { ...m, relations: [...m.relations, r] }; }
      if (x) { return { ...m, measures: [...m.measures, x] }; }
      if (q) { return { ...m, queries: [...m.queries, q] }; }
      const e = !m.entities.some(e => e.id === name) && k.entities.find(e => e.id === name);
      if (e) { return { ...m, entities: [...m.entities, e] }; }
    }
    return undefined;
  }
  // Every package of the shared rules, the kernel's first, in the order packages.json names them.
  private static shared?: Module[];
  private static sharedModules(): Module[] {
    if (this.shared) { return this.shared; }
    const root = join(import.meta.dir, '../../data/rules');
    const declared = JSON.parse(readFileSync(join(root, 'packages.json'), 'utf8')) as
      { kernel: string[]; packages: Record<string, unknown> };
    const others = Object.keys(declared.packages).filter(n => !declared.kernel.includes(n));
    return this.shared = [...this.kernelModules(), ...others.map(n => ModuleParser.parseWithin(
      VocabularyContext.none.fork(), readFileSync(join(root, `${n}.kyr`), 'utf8')))];
  }
  // The facts the shared packages' own rules write, the kernel's apart; and the relations of each package that has a
  // rule which puts somebody somewhere.
  private static rules?: { written: Set<string>; moving: Set<string> };
  private static sharedRules() {
    const writes = (m: Module) => [...JSON.stringify((m.rules ?? []).map(r => r.effects))
      .matchAll(/"kind":"(?:assert|retract)","call":\{"kind":"call","name":"(\w+)"/g)].map(x => x[1]!);
    const kernel = new Set(this.kernelModules().flatMap(m => m.relations.map(r => r.name)));
    const others = this.sharedModules().filter(m => !this.kernelModules().includes(m));
    return this.rules ??= { written: new Set(others.flatMap(writes).filter(n => !kernel.has(n))),
      moving: new Set(others.filter(m => writes(m).includes('at')).flatMap(m => m.relations.map(r => r.name))) };
  }
  private static names?: { entities: Set<string>; functions: Set<string> };
  private static sharedNames() {
    const k = this.sharedModules();
    return this.names ??= { entities: new Set(k.flatMap(m => m.entities.map(e => e.id))),
      functions: new Set(k.flatMap(m => [...m.relations, ...m.measures].map(s => s.name))) };
  }
  // The spec file that began it.
  private static spec(): string {
    return /\/(test\/[^:)]+\.test\.ts)/.exec(new Error().stack ?? '')?.[1] ?? '?';
  }
}
