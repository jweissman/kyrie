import type { Choice, Section } from '../presentation/choice-list';
import { Grave } from '../presentation/grave';
import type { Armed, Question } from './talk-question';

// The grave act chosen once, as the question says it (OR-2802): the session holds its command (Focus.armed), and the
// question finds the row it is among those it offers (the place's, a thing's, a talk's, a fight's hand, the pack and
// the company's pages), with what it says when chosen once (Grave.said). None where no row offered now is that act,
// or it asks nothing: what was armed and is gone is let go.
type Asked = Pick<Question, 'resting' | 'books' | 'place' | 'fight'> & { talk?: { rows: Choice[] } };
export class ArmedRow {
  static of(command: string | undefined, question: Asked): Armed | undefined {
    const row = command ? this.row(command, question) : undefined, said = row && Grave.said(row);
    return said ? { command: command!, said } : undefined;
  }
  // The row offered now that is this act, wherever the question draws it.
  static row(command: string, question: Asked): Choice | undefined {
    const { resting, books, place, talk, fight } = question;
    // The scene whole too: a thing's own page draws its acts from it, not from the menu's rows.
    const scene = resting?.scene;
    const lists: Choice[][] = [place?.rows ?? [], talk?.rows ?? [], resting?.choices ?? [],
      ...(resting?.sections ?? []).map((s: Section) => s.choices),
      ...scene ? [...scene.subjects.map(x => x.choices), scene.near, scene.far, scene.you] : [],
      fight?.choices ?? [], books?.pack.choices ?? [], ...Object.values(books?.company ?? {}).map(n => n.choices)];
    return this.find(lists.flat(), command);
  }
  private static find(choices: Choice[], command: string): Choice | undefined {
    for (const c of choices) {
      if (c.command === command) { return c; }
      const under = c.children && this.find(c.children, command);
      if (under) { return under; }
    }
    return undefined;
  }
}
