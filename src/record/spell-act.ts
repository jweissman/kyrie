import { ObservationText, type Operator, type Predicate, SecondPerson, type World } from 'kyr-lang';

// The spell an act is done by: the ability and which of the company casts it, and the skill the act asks for. tried:
// it lends nobody the skill, but tries itself what the skill does (Knock's opening, where a lock wants lockwork).
export interface Cast { ability: string; caster: string; skill: string; tried?: true }
// An act of the world done with a spell cast for it, where it asks for a skill nobody of the company has (OR-11101,
// DR-395): its words, its changes and its receipt the act's own, its schema the act's, and the cast beside them. The
// campaign casts it and does the act in the one command (Campaign.settle), so the record holds both.
export type SpellAct = Operator & { schema: string; cast: Cast };

// Its id says the act and the cast: `pick(party,chest)+cast(knock,party_1,lockwork)`.
export class SpellActs {
  private static readonly written = /^(.+)\+(cast|tried)\((\w+),(\w+),(\w+)\)$/;
  static read(id: string): { act: string; cast: Cast } | undefined {
    const m = id.includes('+') ? this.written.exec(id) : undefined;
    return m ? { act: m[1]!, cast: { ability: m[3]!, caster: m[4]!, skill: m[5]!,
      ...m[2] === 'tried' ? { tried: true as const } : {} } } : undefined;
  }
  static cast(op: Operator): Cast | undefined { return (op as Partial<SpellAct>).cast; }
  // Whether the thing a spell was tried at shows for itself what came of it, by the state it is left in; what someone
  // says or gives for it is told as its author has it.
  static shown(op: Operator): boolean {
    return !!this.cast(op)?.tried && !op.speaker && op.success.some(c => c.kind === 'assert' && c.call.name === 'state');
  }
  // The act it does, by its own id; the act itself where no spell is cast for it.
  static act(op: Operator): string { return this.read(op.id)?.act ?? op.id; }
  // The offer with each cast said once: a spell offered at a thing by itself (data/rules/elements.kyr's loose_at) and
  // for an act on that thing is the act's row alone; and beside the act by hand, where the company may try that too.
  static once(offered: readonly Operator[]): readonly Operator[] {
    const casts = new Map(offered.flatMap(a => this.cast(a) ? [[this.act(a), a] as const] : []));
    if (!casts.size) { return offered; }
    const tried = [...casts.values()].filter(a => !!this.cast(a)?.tried);
    const plain = offered.filter(a => !this.cast(a) && (a.resolve?.name !== 'invoke'
      || !tried.some(c => this.cast(c)!.ability === a.resolve!.args[0]
        && Object.values(c.bindings ?? {}).includes(a.resolve!.args[2]!))));
    const by = new Set(plain.map(a => a.id));
    return [...plain.flatMap(a => [a, ...casts.has(a.id) ? [casts.get(a.id)!] : []]),
      ...[...casts].flatMap(([act, a]) => by.has(act) ? [] : [a])];
  }
  // An act with a spell cast for it. What a spell tries comes off: a check of the skill it does without is not made,
  // nor one of a skill the act would take in its place (a hand for locks, or an eye for hidden catches).
  static of(act: Operator, cast: Cast): SpellAct {
    const { resolve, ...rest } = act, { ability, caster, skill, tried } = cast, made = resolve?.args[1];
    const answered = !!tried && resolve?.name === 'check'
      && (made === skill || this.either(act.requires, [skill, made!]));
    return { ...rest, ...resolve && !answered ? { resolve } : {}, schema: act.schema ?? act.id, cast,
      id: `${act.id}+${tried ? 'tried' : 'cast'}(${ability},${caster},${skill})` };
  }
  // Whether what an act requires is met by either skill.
  private static either(p: Predicate, [one, other]: [string, string]): boolean {
    if (p.kind === 'and') { return [p.left, p.right].some(x => this.either(x, [one, other])); }
    return p.kind === 'or' && [one, other].every(skill => this.asks(p, skill));
  }
  private static asks(p: Predicate, skill: string): boolean {
    return p.kind === 'or' ? this.asks(p.left, skill) || this.asks(p.right, skill)
      : p.kind === 'call' && p.name === 'capable' && p.args[1] === skill;
  }
  // The cast alone, as the field resolves it: a spell that lends the skill, laid on whoever casts it; one that tries
  // what the skill does, let loose where the company stands.
  static casting(op: Operator, world: World): Operator | undefined {
    const cast = this.cast(op), here = world.one('at', op.actor ?? '') ?? '';
    // The runtime's own capability (RuntimeCapabilities), no relation read of a world.
    return cast && { ...op, resolve: { kind: 'call', name: 'invoke',
      args: [cast.ability, cast.caster, cast.tried ? here : cast.caster] } };
  }
  // What is told of the cast, before what is told of the act: "Edric casts Knock."; you: the one who plays.
  static told(op: Operator, world: World, you?: string): string | undefined {
    const cast = this.cast(op);
    return cast && SecondPerson.worded(`${SecondPerson.called(ObservationText.label(world, cast.caster), cast.caster === you)
    } casts ${ObservationText.label(world, cast.ability)}.`);
  }
}
