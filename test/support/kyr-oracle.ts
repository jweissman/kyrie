import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KyrInterpreter, ModuleCompiler, ModuleParser, VocabularyContext, type Module, type World,
  type WorldState } from '../../src/lang/index';

// Kyr's reference interpreter beside Kyrie's runtime over the fragment corpus (OR-2561): with KYR_ORACLE set to a
// file, every tiny world a spec starts (Tiny) is begun on the reference too, among the kernel's declarations (its
// kinds, relations, measures and queries; none of its rules), and after each step the spec plays, the facts and
// measures of the fragment's own are compared. Each fragment's verdict is a line of the file: outside the reference's
// semantics (and why), agreeing so far, or differing (and where), written again after each step (the last line of each
// is its verdict). Read by scripts/kyr-oracle.ts. Off, it does nothing.
type Verdict = { n: number; spec: string; module: string; verdict: 'outside' | 'agree' | 'differ'; why?: string;
  steps: number };
export class KyrOracle {
  private static kernel?: Module[];
  private static count = 0;
  private steps = 0;
  private differs?: string;
  private constructor(private readonly at: { out: string; spec: string; n: number }, private readonly module: Module,
    private run: KyrInterpreter) {}
  // Begun beside a tiny world, where KYR_ORACLE names a file; outside the reference's semantics, said so and not
  // begun.
  static begin(text: string, world: World): KyrOracle | undefined {
    const out = process.env.KYR_ORACLE;
    if (!out) { return undefined; }
    const kyr = /^\s*(\/\/[^\n]*\n\s*)*Module\s/.test(text) ? text : `Module t "A world of one module" {\n${text}\n}`;
    const spec = this.spec(), n = ++this.count, verdict = (why: string, module = '?') =>
      appendFileSync(out, `${JSON.stringify({ n, spec, module, verdict: 'outside', why, steps: 0 } satisfies Verdict)}\n`);
    let module: Module;
    try { module = this.joined(ModuleParser.parse(kyr)); } catch (e) {
      verdict(this.reason((e as Error).message)); return;
    }
    const why = this.outside(module);
    if (why) { verdict(why, module.id); return; }
    try { new ModuleCompiler().validate(module); } catch (e) {
      verdict(this.reason((e as Error).message), module.id); return;
    }
    const oracle = new KyrOracle({ out, spec, n }, module, KyrInterpreter.start(module, this.state(module, world)));
    oracle.compare(world, 'the start');
    return oracle;
  }
  // A step played on the host, taken on the reference where it is the fragment's own act (by its words); another (the
  // host's wait, a way of the kernel's) is the host's alone.
  step(label: string, world: World) {
    if (this.differs) { return; }
    const act = this.run.offered().find(a => a.label === label);
    try {
      if (act) { this.run = this.run.take(act.id).next; }
      else if (this.module.actions.some(a => a.name === label)) {
        this.differs = `${label}: offered by the host, not by the reference`;
      }
    } catch (e) { this.differs = `${label}: ${KyrOracle.reason((e as Error).message)}`; }
    this.steps++;
    this.compare(world, label);
  }
  private compare(world: World, after: string) {
    if (!this.differs) { this.differs = this.difference(world, after); }
    const v: Verdict = { n: this.at.n, spec: this.at.spec, module: this.module.id, verdict: this.differs ? 'differ' : 'agree',
      steps: this.steps, ...this.differs ? { why: this.differs } : {} };
    appendFileSync(this.at.out, `${JSON.stringify(v)}\n`);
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
    const plain = (s: string) => prefix && s.startsWith(`${prefix}own_`) ? s.slice(prefix.length + 4)
      : prefix && s.startsWith(prefix) ? s.slice(prefix.length) : s;
    const m = this.module, own = new Set(m.entities.filter(e => !KyrOracle.kernelNames().entities.has(e.id))
      .map(e => e.id));
    const names = new Set([...m.relations, ...m.measures].map(s => s.name)
      .filter(n => !KyrOracle.kernelNames().functions.has(n)));
    const { relations, measures } = world.snapshot;
    return [...relations.map(r => ({ name: plain(r.name), args: r.args.map(plain) }))
      .filter(r => names.has(r.name) || (r.name === 'at' && own.has(r.args[0]!)))
      .map(r => `${r.name}(${r.args.join(', ')})`),
    ...measures.map(x => ({ name: plain(x.call.name), args: x.call.args.map(plain), value: x.value }))
      .filter(x => names.has(x.name)).map(x => `${x.name}(${x.args.join(', ')})=${x.value}`)].sort();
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
    if (m.actions.some(a => a.resolve)) { return 'an act resolved by a check'; }
    if (m.actions.some(a => a.topic || a.speaker)) { return 'talk'; }
    if ((m.observations ?? []).some(o => o.teaches)) { return 'an observation that teaches'; }
    if ((m.people ?? []).length) { return 'people'; }
    if ((m.pursuits ?? []).length) { return 'pursuits'; }
    if (m.entities.some(e => e.exit || e.type === 'passage')) { return 'ways'; }
    // A parameter the host grounds in what it makes (the company's members, their things), which the module does not
    // declare.
    if (m.actions.some(a => (a.parameters ?? []).some(p => p.type !== 'entity'
      && !m.entities.some(e => e.type === p.type)))) { return 'a parameter only the host grounds'; }
    if ((m.rules ?? []).some(r => r.anchor || r.place || r.held || r.teaches)) { return 'a rule heard or placed'; }
    if (m.actions.some(a => a.duration || a.until || a.interrupt)
      || JSON.stringify([m.rules ?? [], m.actions.map(a => a.requires)]).includes('"clock"')) { return 'time'; }
    return undefined;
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
  private static kernelModules(): Module[] {
    const root = join(import.meta.dir, '../../data/rules');
    const names = (JSON.parse(readFileSync(join(root, 'packages.json'), 'utf8')) as { kernel: string[] }).kernel;
    return this.kernel ??= names.map(n => ModuleParser.parseWithin(VocabularyContext.none.fork(),
      readFileSync(join(root, `${n}.kyr`), 'utf8')));
  }
  private static names?: { entities: Set<string>; functions: Set<string> };
  private static kernelNames() {
    const k = this.kernelModules();
    return this.names ??= { entities: new Set(k.flatMap(m => m.entities.map(e => e.id))),
      functions: new Set(k.flatMap(m => [...m.relations, ...m.measures].map(s => s.name))) };
  }
  // The spec file that began it.
  private static spec(): string {
    return /\/(test\/[^:)]+\.test\.ts)/.exec(new Error().stack ?? '')?.[1] ?? '?';
  }
}
