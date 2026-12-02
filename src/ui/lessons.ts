import type { Operator } from 'kyr-lang';

// What a lesson teaches, by the name its row says it by: the schema's taught binding, as {lesson} and {spell} fill its
// label (OR-5201: the lead's note had read it back out of the row's words, and said "a lesson in Have Wenna learn …"
// of a spell).
export class Lessons {
  private static readonly taught: Readonly<Record<string, string>> = { train_member: 'lesson', learn_spell: 'spell' };
  static of(action: Operator, names: { get(id: string): string | undefined }): { lesson?: string } {
    const key = this.taught[action.schema ?? action.id], id = key && action.bindings?.[key];
    return id ? { lesson: names.get(id) ?? id } : {};
  }
}
