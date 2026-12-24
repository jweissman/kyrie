import { ObservationText, type Operator, SecondPerson, type World } from 'kyr-lang';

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
  // Whether the thing a spell was tried at shows for itself what came of it, by the state it is left in.
  static shown(op: Operator): boolean {
    return !!this.cast(op)?.tried && op.success.some(c => c.kind === 'assert' && c.call.name === 'state');
  }
  // The act it does, by its own id; the act itself where no spell is cast for it.
  static act(op: Operator): string { return this.read(op.id)?.act ?? op.id; }
  // The offer with each cast said once: a spell offered at a thing by itself (data/rules/elements.kyr's loose_at) and
  // for an act on that thing is the act's row alone.
  static once(offered: readonly Operator[]): readonly Operator[] {
    const cast = offered.filter(a => !!this.cast(a)?.tried);
    return !cast.length ? offered : offered.filter(a => !!this.cast(a) || a.resolve?.name !== 'invoke'
      || !cast.some(c => this.cast(c)!.ability === a.resolve!.args[0]
        && Object.values(c.bindings ?? {}).includes(a.resolve!.args[2]!)));
  }
  // An act with a spell cast for it. What a spell tries comes off: a check of the skill it does without is not made.
  static of(act: Operator, cast: Cast): SpellAct {
    const { resolve, ...rest } = act, { ability, caster, skill, tried } = cast;
    const answered = !!tried && resolve?.name === 'check' && resolve.args[1] === skill;
    return { ...rest, ...resolve && !answered ? { resolve } : {}, schema: act.schema ?? act.id, cast,
      id: `${act.id}+${tried ? 'tried' : 'cast'}(${ability},${caster},${skill})` };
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
