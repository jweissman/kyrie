import { SceneConditions, type ConditionWhere, type SceneNames } from 'kyr-lang';

// A guard's Kyr raised to Mercy's conditions (OR-5980; scripts/scene-conditions.ts): each conjunct the words of the
// condition that lowers to it again exactly (SceneConditions, data/rules/scene.mercy), where one does here (`who`,
// `here`); every other kept as Kyr, as written. Nothing is raised that does not lower to the same Kyr.
export class RaisedConditions {
  static raise(kyr: string, at: ConditionWhere): { text: string; raised: number; kept: number } {
    const text = kyr.trim(), counted = { raised: 0, kept: 0 };
    if (text === 'true') { return { text, raised: 0, kept: 1 }; }
    return { text: this.either(text, at, counted), ...counted };
  }
  // The condition's shape kept (its `or`s, `and`s, `not`s and parentheses), each part raised where it can be.
  private static either(text: string, at: ConditionWhere, counted: { raised: number; kept: number }): string {
    return SceneConditions.split(text, 'or').map(d => SceneConditions.split(d, 'and')
      .map(c => this.part(c, at, counted)).join(' and ')).join(' or ');
  }
  private static part(c: string, at: ConditionWhere, counted: { raised: number; kept: number }): string {
    const not = /^not\s+(\(.*\))$/s.exec(c);
    if (not) { return `not ${this.part(not[1]!, at, counted)}`; }
    if (/^\(.*\)$/s.test(c) && SceneConditions.read(c.slice(1, -1), at).kyr === c.slice(1, -1)
      && (SceneConditions.split(c.slice(1, -1), 'or').length > 1 || SceneConditions.split(c.slice(1, -1), 'and').length > 1)) {
      return `(${this.either(c.slice(1, -1).trim(), at, counted)})`;
    }
    const words = this.candidates(c, at).find(w => SceneConditions.read(w, at).kyr === c);
    if (words) { counted.raised++; return words; }
    counted.kept++;
    return c;
  }
  // The words that might read as the conjunct, each checked by lowering it (raise).
  private static candidates(c: string, at: ConditionWhere): string[] {
    const not = /^not\s+(.+)$/s.exec(c), atom = not ? not[1]! : c, neg = not ? 'not ' : '', n = at.names;
    let m: RegExpExecArray | null;
    if ((m = /^knows\((\w+), (\w+)\)$/.exec(atom))) {
      const fact = this.name(n.facts, m[2]!);
      return [not ? `${fact} is not known` : `${fact} is known`];
    }
    if ((m = /^at\((\w+), (\w+)\)$/.exec(atom))) {
      const one = this.one(n, m[1]!);
      return [`${one} is ${neg}here`, `${neg}at ${m[2]}`, `${neg}${one} is at ${m[2]}`];
    }
    if ((m = /^within\((\w+), (\w+)\)$/.exec(atom))) { return [`${neg}within ${m[2]}`]; }
    if ((m = /^state\((\w+), (\w+)\)$/.exec(atom))) {
      return [...new Set([this.one(n, m[1]!), `the ${m[1]}`, m[1]!])].map(t => `${t} is ${neg}${m![2]}`);
    }
    if ((m = /^(\w+)\(\) (==|>=|<|>) (\d+)$/.exec(atom))) {
      const word = { '==': 'is', '>=': 'at least', '<': 'under', '>': 'over' }[m[2]!]!;
      return [`${neg}${this.name(n.measures, m[1]!)} ${word} ${m[3]}`];
    }
    if (atom === 'dark()') { return [not ? 'day' : 'night']; }
    if ((m = /^(trustsYou|warmTo|knowsYou)\((\w+), (\w+)\)$/.exec(atom))) {
      const said = { trustsYou: 'trusts you', warmTo: 'is warm to you', knowsYou: 'knows you' }[m[1]!];
      return [`${neg}${this.one(n, m[2]!)} ${said}`];
    }
    if ((m = /^befell\((\w+)\)$/.exec(atom))) { return [`${neg}${m[1]} befell`]; }
    if ((m = /^dead\((\w+)\)$/.exec(atom))) { return [`${neg}${this.one(n, m[1]!)} is dead`]; }
    if ((m = /^holding\((\w+), (\w+)\)$/.exec(atom))) { return [`${neg}you have ${m[2]}`]; }
    if ((m = /^(\w+)\(\)$/.exec(atom))) { return [`${neg}${this.name(n.queries, m[1]!)}`]; }
    if ((m = /^(\w+)\((\w+)\)$/.exec(atom))) {
      const flag = this.name(n.flags, m[1]!);
      return [`${neg}${flag}`, `${neg}${flag} for ${this.one(n, m[2]!)}`, `${neg}${flag} for the ${m[2]}`,
        `${neg}${flag} for ${m[2]}`];
    }
    return [];
  }
  private static name(among: readonly { id: string; name: string }[], id: string): string {
    return among.find(x => x.id === id)?.name ?? id;
  }
  // A person by the first word of their name ("Ysmay" for Ysmay Dreel), where it finds them again; a thing by its
  // name where that is short ("the Mother", "Long Margery"), else as "the" and its id.
  private static one(names: SceneNames, id: string): string {
    const first = names.cast.find(p => p.id === id)?.name.split(/\s+/)[0];
    if (first && /^[A-Z]/.test(first) && names.person(first) === id) { return first; }
    const thing = names.things.find(t => t.id === id)?.name;
    if (thing && thing.split(/\s+/).length <= 3 && names.thing(thing) === id) { return thing; }
    return thing ? `the ${id}` : id;
  }
}
