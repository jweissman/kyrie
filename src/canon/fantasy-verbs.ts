import core from '../../data/rules/core.kyr' with { type: 'text' };
import passages from '../../data/rules/passages.kyr' with { type: 'text' };
import care from '../../data/rules/care.kyr' with { type: 'text' };
import belongings from '../../data/rules/belongings.kyr' with { type: 'text' };
import fantasy from '../../data/rules/fantasy.kyr' with { type: 'text' };
import { ModuleParser, SymbolTable, VerbIndex, VocabularyContext, type BoundVerb, type Effect, type Target,
  type VerbOperand, type VerbResolver, type SymbolSource }
  from '../lang/index';

interface BoundVerbs { resolve: VerbResolver; key: string }
// The ability verbs the fantasy rules declare (data/rules/fantasy.kyr), each read as the effect the fight and the
// world execute, by the change it lowers to (OR-1332): by the relation it writes, never by its word.
export class FantasyVerbs {
  private static readonly targets = ['dead ally', 'random enemy', 'enemies', 'allies', 'party', 'enemy', 'ally',
    'self', 'all', 'it', 'here'] as const;
  // What each kind of operand is written as: an ability or a verb by its id, a member or any entity by the role it
  // is aimed at, a place by the one it is used in.
  private static readonly operands: readonly [string, VerbOperand][] = [['ability', { kind: 'identifier' }],
    ['verb', { kind: 'identifier' }], ['member', { kind: 'choice', values: this.targets }],
    ['place', { kind: 'choice', values: ['here'] }]];
  private static readonly standard = this.fromSources([
    ...[core, passages, care, belongings, fantasy].map((text, i) => ({
      file: ['core.kyr', 'passages.kyr', 'care.kyr', 'belongings.kyr', 'fantasy.kyr'][i]!,
      module: ModuleParser.parse(text),
    })),
  ], VocabularyContext.none.fork());
  static forRules(sources: SymbolSource[], context: VocabularyContext): BoundVerbs {
    return FantasyVerbs.fromSources(sources, context);
  }
  private static fromSources(sources: SymbolSource[], context: VocabularyContext): BoundVerbs {
    const symbols = SymbolTable.of(context, { shared: sources, modules: [] });
    const units = [...new Set(symbols.declarations().filter(d => d.namespace === 'verb').map(d => d.unit))];
    const operands = new Map<string, VerbOperand>([[VerbIndex.top, { kind: 'choice', values: this.targets }]]);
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
    if (change.kind !== 'assert') { throw new Error(`Fantasy rules cannot execute verb ${text}`); }
    const [first, second] = change.call.args, target = FantasyVerbs.targets.find(t => t === first);
    if (!target || !second) { throw new Error(`Invalid operands in ${text}`); }
    return { ...FantasyVerbs.body(bound, target, second, text), lowering: change };
  }
  // The effect a lowered change is, by the relation it writes.
  private static body(bound: BoundVerb, target: Target, second: string, text: string): Effect {
    switch (bound.relation.name) {
      case 'learned': return { kind: 'learn', ability: second, target };
      case 'tried': return { kind: 'try', verb: second, target };
      default: throw new Error(`Fantasy rules cannot execute verb ${text}`);
    }
  }
  static resolve(text: string): Effect { return FantasyVerbs.standard.resolve(text); }
  static get key(): string { return FantasyVerbs.standard.key; }
}
