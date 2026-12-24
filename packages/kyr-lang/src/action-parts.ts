import type * as ohm from 'ohm-js';
import { ModuleGrammar } from './module-grammar';
import { ObservationText } from './observation-text';
import { Senses } from './senses';
import type { Operator, Predicate } from './module';
import type { World } from './world';

type Node = ohm.Node;
type Field = { field: string; value: unknown };
// What an action says it takes and what it tells, beyond the one fixed number and the one fixed sentence: hours as an
// author counts them, the hour of the clock it lasts until, and words told only while something holds.
export class ActionParts {
  static readonly actions = { Time_hours: ActionParts.hours, Time_until: ActionParts.until, TimeUntil: ActionParts.at,
    Result: ActionParts.result, Otherwise: ActionParts.otherwise, ActionCalled: ActionParts.called };
  // "Time 3 hours.": six watches an hour, as a passage's `taking 3 hours` is (Quittance's bg 16, QTC-A13: an author
  // wrote `Time 18.` for three hours, not knowing whether hours were said).
  static hours(_time: Node, value: Node, _unit: Node, _dot: Node): Field {
    return { field: 'time', value: Number(value.sourceString) * 6 };
  }
  // "Time until hour 19." or "Time until day 2 hour 6.": until that hour comes round, or that hour of that day,
  // reckoned by the engine from the clock as the hours until dark are (Wapshott's Circus friction 10, WPC-10: a
  // measure of its own, set by a rule every watch, for an action that waited until the show).
  static until(_time: Node, _until: Node, at: Node, _dot: Node): Field {
    return { field: 'until', value: ModuleGrammar.ast(at) };
  }
  // TimeUntil = TimeDay? "hour" integer, where TimeDay = "day" integer.
  static at(day: Node, _hour: Node, hour: Node): NonNullable<Operator['until']> {
    const h = Number(hour.sourceString), d = day.children.length ? Number(day.children[0]!.children[1]!.sourceString)
      : undefined;
    if (h > 23 || d === 0) { throw new Error(`No such hour: ${d ? `day ${d} ` : ''}hour ${h}`); }
    return { hour: h, ...d ? { day: d } : {} };
  }
  // "Result "…" when dark()." told in place of the plain Result while that holds, the first of them that does; so
  // too Otherwise (the Grand Tour's friction 6, GTR-06: the basket's ride told of a fine afternoon at ten at night).
  static result(_r: Node, text: Node, when: Node, _dot: Node): Field { return ActionParts.words('report', text, when); }
  static otherwise(_o: Node, text: Node, when: Node, _dot: Node): Field {
    return ActionParts.words('otherwise', text, when);
  }
  // "Called "Put {cargo} on {box}" when surface(box).": its label while that holds (OR-8203), one of several.
  static called(_c: Node, text: Node, when: Node, _dot: Node): Field {
    return { field: 'called', value: { text: ModuleGrammar.ast(text) as string,
      when: ModuleGrammar.ast(when.children[1]!) as Predicate } };
  }
  private static words(field: 'report' | 'otherwise', text: Node, when: Node): Field {
    const said = ModuleGrammar.ast(text) as string;
    if (!when.children.length) { return { field, value: said }; }
    return { field: 'told', value: { text: said, when: ModuleGrammar.ast(when.children[0]!.children[1]!) as Predicate,
      ...field === 'otherwise' ? { failed: true } : {} } };
  }
  // What an action tells as it comes off or does not: the first of its words for the moment that holds as it is
  // done, or else its plain Result or Otherwise, where the senses it is perceived by reach the company (OR-4920: in the
  // dark, a thing seen to happen is not told; its author's words for the dark, `Result "…" when …`, are).
  static told(action: Operator, success: boolean, world: World, dark = false): string | undefined {
    return this.account(action, success, world, { dark }).response;
  }
  // you: the one who plays, whom the words say "you" of (SecondPerson).
  static account(action: Operator, success: boolean, world: World, to: { dark?: boolean; you?: string } = {}) {
    const places: string[] = [], { dark = false, you } = to;
    const fits = action.told?.find(t => !t.failed === success && world.test(t.when));
    const plain = Senses.reach(action.perceived, dark) ? (success ? action.report : action.otherwise) : undefined;
    const told = fits?.text ?? plain;
    // names: the entities the words said refer to ({find}), so that what they tell of is known by them.
    const response = told ? ObservationText.read(told, world, {}, { places, ...you ? { you } : {} }) : undefined;
    return { response, places, names: told ? ObservationText.names(told) : [] };
  }
}
