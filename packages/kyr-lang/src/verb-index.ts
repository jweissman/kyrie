import { Arithmetic } from './arithmetic';
import type { Call, Change, NumberValue, Value, VerbDeclaration } from './module';
import { ModulePositions } from './module-positions';
import { SymbolTable, type SymbolDeclaration } from './symbol-table';
import { TextHash } from './text-hash';

type Token = string | null;
type Measured = Extract<Change, { value: Value }>;
interface Pattern {
  declaration: SymbolDeclaration; verb: VerbDeclaration; relation: SymbolDeclaration;
  expression: RegExp; slots: string[]; forms: Token[][]; kinds: string[];
}
// relation: the relation or the measure the verb's lowering changes.
export interface BoundVerb { declaration: SymbolDeclaration; relation: SymbolDeclaration; change: Change }
// amount: a number, written as a figure or as a Deem expression in parentheses ("(1d8 + 2)").
export type VerbOperand = { kind: 'identifier' } | { kind: 'choice'; values: readonly string[] } | { kind: 'amount' };

// Each installation compiles its own phrases against its own declarations. A verb lowers to one change: a fact
// asserted or retracted, or a measure set, increased or decreased by a number it is given or a figure (Heal:
// `Increase hp(target) by amount`).
export class VerbIndex {
  // The language's own top kind, which every kind is (an entity: a place, a thing, a person), so that a relation of
  // any entity (tried(entity, verb)) takes an operand of any declared kind; and its value type, a number.
  static readonly top = 'entity';
  static readonly number = 'number';
  private readonly heads = new Map<string, Pattern[]>();
  static of(symbols: SymbolTable, units: readonly string[], operands: ReadonlyMap<string, VerbOperand>): VerbIndex {
    const index = new VerbIndex();
    for (const unit of units) {
      for (const declaration of symbols.declarations(unit).filter(d => d.namespace === 'verb')) {
        index.add(symbols, declaration, operands);
      }
    }
    return index;
  }
  key(): string {
    return TextHash.of(JSON.stringify([...this.heads.values()].flat().map(p => [
      p.declaration.id, p.verb, p.kinds, p.relation.id, p.relation.scope, p.relation.types, p.expression.source,
    ])));
  }
  private add(symbols: SymbolTable, declaration: SymbolDeclaration, operands: ReadonlyMap<string, VerbOperand>): void {
    const verb = declaration.verb!, sought = VerbIndex.measured(verb.lowering) ? 'measure' : 'relation';
    const binding = symbols.resolve(declaration.unit, verb.lowering.call.name, 'function');
    if (binding.status !== 'bound' || binding.to.namespace !== sought) {
      throw new Error(ModulePositions.message(declaration.span, `Verb ${verb.name} has no bound ${sought}`));
    }
    const types = this.types(symbols, declaration, binding.to, operands);
    const { expression, slots, forms } = VerbIndex.phrase(verb, types);
    const kinds = verb.parameters.map(parameter => {
      const kind = VerbIndex.kind(symbols, declaration.unit, parameter.type);
      if (!kind) { throw new Error(`Unbound operand kind ${parameter.type} in verb ${verb.name}`); }
      return kind;
    });
    const pattern = { declaration, verb, relation: binding.to, expression: new RegExp(`^${expression}$`, 'u'),
      slots, forms, kinds };
    const head = verb.phrase.trim().split(/\s+/)[0]!, others = this.heads.get(head) ?? [];
    if (others.some(other => VerbIndex.overlaps(pattern, other))) {
      throw new Error(`Ambiguous verb phrase ${verb.phrase}`);
    }
    others.push(pattern); this.heads.set(head, others);
  }
  // A phrase compiled: its expression, its slots in order, and every form it may take word by word (an amount or an
  // identifier is any one word), so that two phrases one sentence could be are refused.
  private static phrase(verb: VerbDeclaration, types: ReadonlyMap<string, VerbOperand>) {
    const words = verb.phrase.trim().split(/\s+/), slots: string[] = [], forms: Token[][] = [[]];
    let expression = '';
    for (const word of words) {
      const slot = /^\{([A-Za-z][\w-]*)\}$/.exec(word)?.[1];
      expression += expression ? '\\s+' : '';
      if (!slot) {
        if (/[{}]/.test(word)) { throw new Error(`Unsupported phrase in verb ${verb.name}`); }
        expression += VerbIndex.escape(word);
        for (const form of forms) { form.push(word); }
        continue;
      }
      const parameter = verb.parameters.find(p => p.name === slot);
      if (!parameter || slots.includes(slot)) { throw new Error(`Invalid phrase slots in verb ${verb.name}`); }
      slots.push(slot);
      const syntax = types.get(slot)!;
      if (syntax.kind !== 'choice') {
        expression += syntax.kind === 'identifier' ? '([\\p{L}][\\p{L}\\p{N}_-]*)' : '(\\(.*\\)|\\d+)';
        for (const form of forms) { form.push(null); }
        continue;
      }
      expression += `(${syntax.values.map(VerbIndex.escape).join('|').replaceAll(' ', '\\s+')})`;
      const previous = forms.splice(0);
      for (const form of previous) {
        for (const target of syntax.values) { forms.push([...form, ...target.split(' ')]); }
      }
    }
    if (slots.length !== verb.parameters.length || !words[0] || words[0].startsWith('{')) {
      throw new Error(`Invalid phrase slots in verb ${verb.name}`);
    }
    return { expression, slots, forms };
  }
  private types(symbols: SymbolTable, declaration: SymbolDeclaration, relation: SymbolDeclaration,
    operands: ReadonlyMap<string, VerbOperand>): Map<string, VerbOperand> {
    const verb = declaration.verb!, call = verb.lowering.call;
    if (call.args.length !== relation.types?.length) { throw new Error(`Invalid lowering in verb ${verb.name}`); }
    const types = new Map<string, VerbOperand>();
    for (const parameter of verb.parameters) {
      const kind = VerbIndex.kind(symbols, declaration.unit, parameter.type);
      const syntax = kind && operands.get(kind);
      if (!syntax || (syntax.kind === 'choice' && !syntax.values.length)
        || (syntax.kind === 'amount') !== (kind === VerbIndex.number)) {
        throw new Error(`Unsupported operand kind ${parameter.type} in verb ${verb.name}`);
      }
      types.set(parameter.name, syntax);
    }
    call.args.forEach((arg, i) => {
      const parameter = verb.parameters.find(p => p.name === arg), wanted = relation.types?.[i];
      const actual = parameter && VerbIndex.kind(symbols, declaration.unit, parameter.type);
      const expected = wanted && VerbIndex.kind(symbols, relation.unit, wanted);
      if (!actual || !expected || actual === VerbIndex.number
        || (expected !== VerbIndex.top && actual !== expected)) {
        throw new Error(`Incompatible lowering argument ${arg} in verb ${verb.name}`);
      }
    });
    const given = VerbIndex.given(verb.lowering, verb.name);
    if (given !== undefined && verb.parameters.find(p => p.name === given)?.type !== VerbIndex.number) {
      throw new Error(`Invalid lowering value in verb ${verb.name}`);
    }
    if (verb.parameters.some(parameter => !call.args.includes(parameter.name) && parameter.name !== given)) {
      throw new Error(`Unbound lowering parameter in verb ${verb.name}`);
    }
    return types;
  }
  match(text: string): BoundVerb {
    const head = text.trim().split(/\s+/, 1)[0]!;
    for (const pattern of this.heads.get(head) ?? []) {
      const match = pattern.expression.exec(text.trim());
      if (!match) { continue; }
      const bindings = Object.fromEntries(pattern.slots.map((slot, i) => [slot, match[i + 1]!]));
      const name = pattern.relation.scope === 'shared' ? pattern.relation.name
        : `${pattern.relation.unit}__${pattern.relation.name}`;
      return { declaration: pattern.declaration, relation: pattern.relation,
        change: VerbIndex.bound(pattern.verb, name, bindings) };
    }
    throw new Error(`No declared verb matches ${text}`);
  }
  // The lowering with its slots' words in place of its parameters, and the number it is given as a figure or an
  // expression.
  private static bound(verb: VerbDeclaration, name: string, bindings: Record<string, string>): Change {
    const lowering = verb.lowering;
    const call: Call = { ...lowering.call, name, args: lowering.call.args.map(a => bindings[a] ?? a) };
    if (!VerbIndex.measured(lowering)) { return { ...lowering, call }; }
    const given = VerbIndex.given(lowering, verb.name);
    return { ...lowering, call, value: given === undefined ? lowering.value : VerbIndex.amount(bindings[given]!) };
  }
  private static amount(word: string): NumberValue {
    return word.startsWith('(') ? { kind: 'deem', expression: word.slice(1, -1).trim() }
      : { kind: 'number', value: Number(word) };
  }
  private static measured(change: Change): change is Measured { return 'value' in change; }
  // The parameter a measure is changed by (`by amount`), or none where it is changed by a figure.
  private static given(change: Change, name: string): string | undefined {
    if (!VerbIndex.measured(change) || change.value.kind === 'number') { return undefined; }
    const value = change.value;
    if (value.kind !== 'call' || value.name !== Arithmetic.given || value.args.length !== 1) {
      throw new Error(`Verb ${name} changes a measure by neither a number it is given nor a figure`);
    }
    return value.args[0];
  }
  private static kind(symbols: SymbolTable, unit: string, name: string): string | undefined {
    if (name === VerbIndex.top || name === VerbIndex.number) { return name; }
    const binding = symbols.resolve(unit, name, 'kind');
    return binding.status === 'bound' ? binding.to.id : undefined;
  }
  private static overlaps(a: Pattern, b: Pattern): boolean {
    return a.forms.some(left => b.forms.some(right => left.length === right.length
      && left.every((word, i) => word === null || right[i] === null || word === right[i])));
  }
  private static escape(text: string): string { return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
}
