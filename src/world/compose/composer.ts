import type { DeemValue } from 'deem';
import type { BundleSource } from '../../campaign/bundle-source';
import type { BundleRequest } from '../../campaign/module-bundle';
import { ModuleParser, type Call } from 'kyr-lang';
import { Geography } from './geography';
import type { Ledger } from './ledger';
import type { Kit, KitModule } from './kit';
import { KitWord } from './kit-word';
import { Planner, type Plan } from './planner';
import { Trace } from './trace';

// Asks for one placement of a kit: an installation id, and any slots or dimensions its author fixes.
export interface KitRequest { kit: string; id: string; fix?: Record<string, string> }
export interface Placement {
  kit: string; id: string; bindings: Record<string, string>; choices: Record<string, string>;
  entities: Record<string, string>; modules: BundleRequest[];
  // The links of an expedition its kit declines, with why (KitManifest.declines).
  declines?: Record<string, string>;
  // What an innkeeper's count of the old places says of the place it claims (KitManifest.told).
  told?: { place: string; says: string };
  // Whether its kit lets it wait until the company nears it (KitManifest.lazy).
  lazy?: true | 'frame';
  // How long it waits past the first act where it lies near (KitManifest.due): a day, or 'neared'.
  due?: number | 'neared';
  // What it has settled that stands in the world while it waits (KitManifest.settles).
  settles?: Call[];
  // Those who tell of it (its word's tellers, KitWord), each of which may wait apart from it until the company nears
  // them: they hold no one and nothing of theirs is read but in their own inn (OR-7850).
  tellers?: string[];
}

// Places kits into a world being assembled. For each request: plan it (Planner), then establish what the placement
// provides and install its modules against the bound places, with word of it as its hooks say. A request that cannot
// be met is refused with the reason; what is already committed is never changed to make room for it.
export class Composer {
  readonly trace = new Trace();
  private readonly planner: Planner;
  private readonly word: KitWord;
  constructor(readonly ledger: Ledger, private readonly options: { seed: string; source: BundleSource;
    context: Record<string, string> }) {
    this.planner = new Planner(ledger, this.trace, options.seed);
    this.word = new KitWord(ledger, options.source);
  }
  place(kit: Kit, request: KitRequest): Placement | undefined {
    const step = `${request.kit}#${request.id}`;
    const planned = this.planner.plan(kit, { step, fix: request.fix ?? {}, context: this.options.context });
    if (!planned) { return undefined; }
    const { bindings: named, choices } = planned;
    const entities = { ...Object.fromEntries(this.minted(kit).map(name => [name, `${request.id}__${name}`])) };
    this.establish(kit, { step, id: request.id, planned, entities });
    const modules = kit.manifest.modules.filter(m => Composer.chosen(m.when, choices))
      .map(m => this.request(m, { kit, request, bindings: named, choices }));
    const word = this.hooks(kit, { id: request.id, bindings: named, choices });
    modules.push(...word);
    const tellers = word.filter(m => this.word.tells(m)).map(m => m.id);
    for (const m of modules) { this.trace.add({ step, kind: 'module', id: m.id, bundle: m.bundle }); }
    const says = kit.manifest.told?.find(t => Composer.chosen(t.when, choices))?.says;
    const place = named[kit.manifest.claims?.[0] ?? ''];
    return { kit: kit.manifest.id, id: request.id, bindings: named, choices, entities, modules,
      ...kit.manifest.declines ? { declines: kit.manifest.declines } : {},
      ...says && place ? { told: { place, says } } : {}, ...Composer.waits(kit),
      ...Composer.settled(kit, request.id, { named, choices }), ...tellers.length ? { tellers } : {} };
  }
  // Whether a placement of its kit may wait, and how long where it lies near (KitManifest.lazy, KitManifest.due).
  private static waits(kit: Kit): Pick<Placement, 'lazy' | 'due'> {
    const { lazy, due } = kit.manifest;
    if (!lazy) { return {}; }
    return { lazy: lazy === 'frame' ? 'frame' : true, ...due ? { due: due === 'neared' ? due : due.day } : {} };
  }
  // What it settles, of its own people as they will be named once installed and of what it is bound to.
  private static settled(kit: Kit, id: string,
    { named, choices }: { named: Record<string, string>; choices: Record<string, string> }): Pick<Placement, 'settles'> {
    const { lazy, settles } = kit.manifest;
    const facts = (settles ?? []).flatMap(s => typeof s === 'string' ? [s] : Composer.chosen(s.when, choices) ? [s.fact] : []);
    if (!lazy || !facts.length) { return {}; }
    return { settles: facts.map(text => {
      const fact = ModuleParser.predicate(Composer.exports(id, text)
        .replace(/\?(\w+)/g, (_, slot: string) => named[slot]!));
      if (fact.kind !== 'call') { throw new Error(`Kit ${kit.manifest.id} settles ${text}, which is no fact`); }
      return fact;
    }) };
  }
  // $module.export, as what one of a placement's modules exports is known once installed.
  private static exports(id: string, text: string): string {
    return text.replace(/\$(\w+)\.(\w+)/g, (_, m: string, e: string) => Geography.id(Composer.install(id, m), e));
  }
  // A kit module's installation id: the placement's id and the module's (knot and hold make knotHold).
  static install(placement: string, module: string): string {
    return `${placement}${module.charAt(0).toUpperCase()}${module.slice(1)}`;
  }
  // What one of a placement's modules exports (folk.chief), as an import names it once installed (knotFolk.chief).
  static exported(placement: string, value: string): string {
    const [module, name] = value.split('.') as [string, string];
    return `${Composer.install(placement, module)}.${name}`;
  }
  // Whether what a kit's module or hook is installed `when` is what Deem proposed.
  private static chosen(when: Record<string, string> | undefined, choices: Record<string, string>): boolean {
    return Object.entries(when ?? {}).every(([d, v]) => choices[d] === v);
  }
  // Word of the placement, one hook at a time: heard where the hook says, and leading to the place the kit claims.
  private hooks(kit: Kit, at: { id: string; bindings: Record<string, string>; choices: Record<string, string> }):
    BundleRequest[] {
    const there = at.bindings[kit.manifest.claims?.[0] ?? '']!;
    return (kit.manifest.hooks ?? []).filter(h => Composer.chosen(h.when, at.choices)).flatMap((hook, i) => {
      const heard = at.bindings[hook.heard];
      if (!heard) { throw new Error(`Kit ${kit.manifest.id} hooks word to ${hook.heard}, which it did not bind`); }
      return this.word.requests({ id: Composer.install(at.id, `word${i + 1}`), heard, there,
        fact: Composer.exported(at.id, hook.fact), topic: hook.topic });
    });
  }
  // The kit's own entities (@band, @chief...) named in what it provides.
  private minted(kit: Kit): string[] {
    return [...new Set(kit.manifest.provides.flatMap(p => [...p.matchAll(/@(\w+)/g)].map(m => m[1]!)))];
  }
  private establish(kit: Kit, at: { step: string; id: string; planned: Plan; entities: Record<string, string> }) {
    const facts = [...kit.manifest.provides, ...(kit.manifest.claims ?? []).map(s => `taken(?${s}, ${kit.manifest.id})`)];
    // $module.export names something one of the kit's own modules exports, as the ledger knows it once installed.
    this.planner.establish(facts.map(text => Composer.exports(at.id, text.replace(/@(\w+)/g,
      (_, n: string) => at.entities[n]!))), at.planned, { step: at.step, by: { by: `kit:${at.step}` } });
  }
  private request(m: KitModule, at: { kit: Kit; request: KitRequest; bindings: Record<string, string>;
    choices: Record<string, string> }): BundleRequest {
    const { kit, request, bindings, choices } = at;
    const party = this.ledger.solve(ModuleParser.predicate('company(?p)'))[0]?.['?p'];
    const region = this.ledger.solve(ModuleParser.predicate('region(?r)'))[0]?.['?r'];
    const imports = Object.fromEntries(Object.entries(m.imports).map(([name, value]) => {
      if (value === '@party') { return [name, Geography.ref(party!)]; }
      if (value === '@region') { return [name, Geography.ref(region!)]; }
      if (value.startsWith('?')) { return [name, Geography.ref(bindings[value.slice(1)]!)]; }
      return [name, Composer.exported(request.id, value)];
    }));
    return { id: Composer.install(request.id, m.id), bundle: this.options.source.resolve(m.bundle, kit.path), imports,
      context: { ...this.options.context, ...choices } as Record<string, DeemValue> };
  }
}
