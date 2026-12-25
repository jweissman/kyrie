import { type Call, ModuleWriter, type Operator, type World } from 'kyr-lang';

// What people have heard and what they hold true (data/rules/belief.kyr), asked of the world for whoever would tell
// them something: a claim is believed, a fact refutes it, and hearing the fact is what shakes the belief.
export class Beliefs {
  // The news an act brings whoever it is said to: each fact it lets them hear that they have not heard.
  static news(world: World, action: Operator): string[] {
    if (!action.speaker || !world.relates('heardOf')) { return []; }
    return (action.success ?? []).flatMap(c => c.kind === 'assert' && c.call.name === 'heardOf'
      && c.call.args[0] === action.speaker && !world.test(c.call) ? [c.call.args[1]!] : []);
  }
  // What someone believes that these facts tell against.
  static against(world: World, who: string, facts: readonly string[]): Call[] {
    if (!world.relates('refutes')) { return []; }
    return facts.flatMap(f => world.related('refutes', f)).map(r => ModuleWriter.call('believes', who, r.args[1]!))
      .filter(c => world.test(c));
  }
}
