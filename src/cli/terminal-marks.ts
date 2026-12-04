import { Fold, type Leaf } from '../presentation/fold';
import type { Attested } from '../presentation/attest';
import type { Question } from '../frame/talk-question';
import type { Glance, Promoted } from '../presentation/glance-types';
import type { Choice } from '../presentation/choice-list';
import type { Signed } from './terminal-signs';

// What a row the terminal lists is marked by: the leaves the engine's question holds for it, read as the page reads
// them, and nothing reckoned here (TB-09, OR-2061: the terminal had drawn its own emphasis, Terminal.drawn over the
// glance's acts and the indicator grammar applied to aspects, 7 of scripts/frame-marks.ts's derivations). By the
// command the terminal lists a row by, the first that holds it: the place's page as drawn (PlaceQuestion's marks, the
// four as the glance leads them), the talk's rows, each act the glance leads with or offers (MenuMarks.led) and the
// act within one it is led for, then each row of the scene as its own drawer marks it (MenuMarks.rows), or inside an
// opener (MenuMarks.within).
// gilded: the aim's gold drawn on a row, as the page draws it: on the four only where the act carries the aim on, and
// on every other row as its leaves bear it.
export interface Marked { leaves?: Leaf[]; gilded?: boolean }
export class TerminalMarks {
  private readonly by = new Map<string, Leaf[]>();
  private readonly next = new Set<string>();
  constructor(question: Question | undefined, glance: Glance | undefined,
    key: (o: { choice: string; command?: string }) => string = TerminalMarks.own) {
    const put = this.put.bind(this);
    const place = question?.place, talk = question?.talk, marks = question?.marks;
    for (const r of place?.rows ?? []) { put(r.command, place!.marks[r.id]); put(r.id, place!.marks[r.id]); }
    for (const r of talk?.rows ?? []) { put(r.command, talk!.marks[r.id]); }
    const acts: Promoted[] = glance?.acts ?? [];
    for (const a of [...acts, ...glance?.offer?.primary ?? [], ...glance?.offer?.rest ?? [],
      ...Object.values(glance?.lenses ?? {}).flatMap(l => [...l.promoted, ...l.rest])]) {
      put(key(a), marks?.led[a.choice]);
    }
    // One of the four led for an act within it is listed by that act (TerminalDoable.led), marked as the page marks
    // the four: by the act led with ("Ask Osric whether the old ford…", the gold of "Talk to Osric").
    for (const a of acts) { if (a.for) { put(a.for, marks?.led[a.choice]); } }
    const resting = [...question?.resting?.choices ?? [], ...question?.resting?.scene.subjects.flatMap(x => x.choices)
      ?? []];
    for (const c of TerminalMarks.flat(resting)) {
      put(c.command ?? c.id, marks?.led[c.id] ?? marks?.rows[c.id] ?? marks?.within[c.id]);
    }
    // The aim's next step, by what it is listed by, and the row an act is led for inside (Promoted.for).
    for (const a of acts.filter(x => x.continues)) { this.next.add(key(a)); if (a.for) { this.next.add(a.for); } }
  }
  private put(id: string | undefined, leaves: Leaf[] | undefined): void {
    if (id && leaves && !this.by.has(id)) { this.by.set(id, leaves); }
  }
  // One of the four, marked as the page marks it.
  first<T extends { id: string }>(c: T): T & Marked { return { ...c, ...this.of(c.id, true) }; }
  // A row's leaves, and whether its gold is drawn: one of the four (first) only where it carries the aim on.
  of(id: string, first = false): Marked {
    const leaves = this.by.get(id);
    return { ...leaves ? { leaves } : {}, gilded: !first || this.next.has(id) };
  }
  // The one mark a row is drawn by: the fold of its leaves; where they bear nothing, what is perceived off along the
  // way it is, faint (the frame's way, PlaceWays).
  static mark(row: Marked & { signed?: Signed }): Attested | undefined {
    const perceived = row.signed?.perceived?.leaves;
    return Fold.mark(row.leaves ?? [], row.gilded ?? true) ?? (perceived ? Fold.mark(perceived, false) : undefined);
  }
  // The Atlas aspects a row's leaves bear (for the clients' parity: test/support/three-clients).
  static aspects(row: Marked): string[] {
    return [...new Set((row.leaves ?? []).flatMap(l => l.witnesses.flatMap(w => w.aspects)))].map(String).sort();
  }
  private static own(o: { choice: string; command?: string }): string { return o.command ?? o.choice; }
  private static flat(choices: readonly Choice[]): Choice[] {
    return choices.flatMap(c => [c, ...TerminalMarks.flat(c.children ?? [])]);
  }
}
