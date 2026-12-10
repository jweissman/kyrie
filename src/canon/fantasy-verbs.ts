import core from '../../data/rules/core.kyr' with { type: 'text' };
import passages from '../../data/rules/passages.kyr' with { type: 'text' };
import care from '../../data/rules/care.kyr' with { type: 'text' };
import belongings from '../../data/rules/belongings.kyr' with { type: 'text' };
import fantasy from '../../data/rules/fantasy.kyr' with { type: 'text' };
import fight from '../../data/rules/fantasy-fight.kyr' with { type: 'text' };
import { Caches, ModuleParser, SymbolTable, VerbIndex, VocabularyContext, type Amount, type Change, type Effect,
  type ReadAmong, type SymbolSource, type Target, type Value, type VerbOperand, type VerbResolver } from 'kyr-lang';

interface BoundVerbs { resolve: VerbResolver; key: string }
// The verbs bound for one set of rules: the modules and the kind of vocabulary they were bound in, and each binding
// with the kinds it read (see forRules).
interface Bound { modules: readonly unknown[]; ground: object; variants: ReadAmong<BoundVerbs>[] }
// The ability verbs the fantasy rules declare, each read as the effect the fight and the world execute, by the change
// it lowers to (OR-1332): by the relation or measure it writes, never by its word. A verb of the world's rules
// (data/rules/fantasy.kyr: Teach, Try) carries its change for the forecast and the world to read; a verb of the
// fight's (data/rules/fantasy-fight.kyr: Deal, Kill, Heal, Grant) changes what only the fight keeps, and is the
// fight's to execute.
export class FantasyVerbs {
  private static readonly targets = ['dead ally', 'random enemy', 'enemies', 'allies', 'party', 'enemy', 'ally',
    'self', 'all', 'it', 'here'] as const;
  private static readonly resources = ['gold', 'experience', 'mana', 'slots', 'uses'] as const;
  // What each kind of operand is written as: an ability or a verb by its id, a member or any entity by the role it
  // is aimed at, a place by the one it is used in.
  private static readonly operands: readonly [string, VerbOperand][] = [['ability', { kind: 'identifier' }],
    ['verb', { kind: 'identifier' }], ['damagekind', { kind: 'identifier' }],
    ['member', { kind: 'choice', values: this.targets }],
    ['place', { kind: 'choice', values: ['here'] }], ['resource', { kind: 'choice', values: this.resources }]];
  // The fight's rules and the standard verbs, each read when first asked for, not as the module is loaded: six rule
  // files parsed at the engine's start had been 0.17 s of the worker's before the title's first question (OR-1138).
  private static read?: SymbolSource;
  private static get fight(): SymbolSource {
    return FantasyVerbs.read ??= { file: 'fantasy-fight.kyr', module: ModuleParser.parse(fight) };
  }
  private static bound?: BoundVerbs;
  private static get standard(): BoundVerbs {
    return FantasyVerbs.bound ??= FantasyVerbs.fromSources([
      ...[core, passages, care, belongings, fantasy].map((text, i) => ({
        file: ['core.kyr', 'passages.kyr', 'care.kyr', 'belongings.kyr', 'fantasy.kyr'][i]!,
        module: ModuleParser.parse(text),
      })),
    ], VocabularyContext.none.fork());
  }
  // The verbs a bundle's rules bind, made once for the same rules read in the same vocabulary: every bundle a start
  // loads had bound them again (a symbol table of the shared rules declared afresh, about 250 ms of a fresh start's
  // 4 s, the owner's startup lever, 13 December). The rules are kept parses (ModuleBundle.kept: the same modules for
  // the same text), so a module's identity says its rules; the kinds they bind, what the binding read of the
  // vocabulary (VocabularyContext.reading), as a parse is kept. Kept by the whole vocabulary's fingerprint, they had
  // been bound twelve times a fresh start, once for each bundle, as each installed the country's own items.
  private static readonly made = Caches.make<string, Bound>({
    name: 'rules bound to verbs', layer: 'setting', scope: 'process', weigh: FantasyVerbs.weighed,
    most: 32 });
  // Its weight: the key's words, and the verbs' index (a few kilobytes) for each reading kept.
  private static weighed(this: void, key: string, bound: Bound): number {
    return Caches.text(key) + 4096 * bound.variants.length;
  }
  static forRules(sources: SymbolSource[], context: VocabularyContext): BoundVerbs {
    const key = sources.map(s => s.file).join('\u0000'), had = FantasyVerbs.made.get(key);
    const same = had && had.ground === context.ground && had.modules.length === sources.length
      && had.modules.every((m, i) => m === sources[i]!.module);
    const kept = same ? context.kept(had.variants) : undefined;
    if (kept) { return kept.value; }
    const reading = context.reading(() => FantasyVerbs.fromSources(sources, context));
    FantasyVerbs.made.set(key, { modules: sources.map(s => s.module), ground: context.ground,
      variants: context.keep(same ? had.variants : undefined, reading) });
    return reading.value;
  }
  private static fromSources(sources: SymbolSource[], context: VocabularyContext): BoundVerbs {
    const symbols = SymbolTable.of(context, { shared: [...sources, FantasyVerbs.fight], modules: [] });
    const units = [...new Set(symbols.declarations().filter(d => d.namespace === 'verb').map(d => d.unit))];
    const operands = new Map<string, VerbOperand>([[VerbIndex.top, { kind: 'choice', values: this.targets }],
      [VerbIndex.number, { kind: 'amount' }]]);
    for (const unit of units) {
      for (const [name, syntax] of this.operands) {
        const binding = symbols.resolve(unit, name, 'kind');
        if (binding.status === 'bound') { operands.set(binding.to.id, syntax); }
      }
    }
    const index = VerbIndex.of(symbols, units, operands);
    return { key: index.key(), resolve: FantasyVerbs.effect.bind(null, index) };
  }
  static effect(index: VerbIndex, text: string): Effect {
    const bound = index.match(text), { change } = bound;
    const target = FantasyVerbs.targets.find(t => t === change.call.args[0]);
    if (!target) { throw new Error(`Invalid target in ${text}`); }
    if (bound.relation.module === FantasyVerbs.fight.module.id) { return FantasyVerbs.fought(change, target, text); }
    const second = change.call.args[1];
    if (change.kind !== 'assert' || !second) { throw new Error(`Fantasy rules cannot execute verb ${text}`); }
    switch (bound.relation.name) {
      case 'learned': return { kind: 'learn', ability: second, target, lowering: change };
      case 'tried': return { kind: 'try', verb: second, target, lowering: change };
      default: throw new Error(`Fantasy rules cannot execute verb ${text}`);
    }
  }
  // The effect the fight executes, by the change of its hit points a verb lowers to: none left, or so many more.
  private static fought(change: Change, target: Target, text: string): Effect {
    const amount = 'value' in change ? FantasyVerbs.amount(change.value) : undefined;
    if (change.call.name === 'hp' && amount) {
      if (change.kind === 'set' && amount.kind === 'literal' && amount.value === 0) { return { kind: 'kill', target }; }
      if (change.kind === 'increase') { return { kind: 'heal', amount, target }; }
    }
    const second = change.call.args[1], resource = FantasyVerbs.resources.find(r => r === second);
    if (change.call.name === 'damageTaken' && change.kind === 'increase' && amount && second) {
      return { kind: 'damage', amount, damageType: second, target };
    }
    if (change.call.name === 'resourceHeld' && change.kind === 'increase' && amount && resource) {
      return { kind: 'gain', amount, resource, target };
    }
    throw new Error(`The fight cannot execute verb ${text}`);
  }
  private static amount(value: Value): Amount | undefined {
    return value.kind === 'number' ? { kind: 'literal', value: value.value }
      : value.kind === 'deem' ? { kind: 'deem', expression: value.expression } : undefined;
  }
  static resolve(text: string): Effect { return FantasyVerbs.standard.resolve(text); }
  static get key(): string { return FantasyVerbs.standard.key; }
}
