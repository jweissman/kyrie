import type { Act } from '../presentation/screen-types';
import { ChoiceIds } from '../presentation/choice-ids';

// The acts of one subject as the page groups them (ChoiceGrouping), each under its words: put in by its path, and told
// apart where two read the same.
export class ActTree {
  // keys: the path its id is made of, where its rows are said otherwise to the one who plays (RowPerson).
  static insert(acts: Act[], path: string[], leaf: Partial<Act>, keys = path) {
    const [head, ...rest] = keys, label = path[0]!;
    if (head === undefined) { return; }
    // Keyed by its words (ChoiceIds): its place among its siblings is no part of its id.
    const words = acts.map(a => ({ label: ChoiceIds.words(a.key) }));
    let node = acts.find((_, i) => words[i]!.label === head);
    const made: Act = { key: ChoiceIds.key(words, head), label };
    if (!node) { node = made; acts.push(made); }
    if (!rest.length) {
      // The same command reached twice is one choice; a different command with the same words is another choice.
      if (node.command === leaf.command && node.command) { return; }
      if (node.command || node.children) { node = made; acts.push(made); }
      Object.assign(node, leaf);
      return;
    }
    if (node.command) {
      const moved: Act = { key: `${node.key}/0`, label: node.label, command: node.command, minutes: node.minutes,
        ...(node.about ? { about: node.about } : {}), ...node.act ? { act: node.act } : {} };
      delete node.command; delete node.act; delete node.minutes; delete node.about; node.children = [moved];
    }
    this.insert(node.children ??= [], path.slice(1), leaf, rest);
  }
  private static twinned(a: Act, o: Act): boolean { return o !== a && !!o.command && o.label === a.label; }
  // Two choices that read the same but do different things (two doors back through the glass, to two rooms) are
  // both kept, each said with what it is done to that the other is not.
  static distinguish(acts: Act[]) {
    for (const a of acts) { if (a.children) { this.distinguish(a.children); } }
    // Two that differ only in which of the same kind of thing they are done with (two torches on the shelf) are one
    // choice: the first of them.
    for (const a of [...acts]) {
      const twin = acts.find(o => o !== a && !!o.command && ChoiceIds.words(o.key) === ChoiceIds.words(a.key)
        && acts.indexOf(o) < acts.indexOf(a));
      if (twin && JSON.stringify(twin.bound ?? []) === JSON.stringify(a.bound ?? [])) {
        acts.splice(acts.indexOf(a), 1);
      }
    }
    const twins = acts.filter(a => a.command && acts.some(o => this.twinned(a, o)));
    const labels = twins.map(a => {
      const same = twins.filter(o => o.label === a.label);
      const own = (a.bound ?? []).find(n => !same.filter(o => o !== a).flatMap(o => o.bound ?? []).includes(n));
      return own ? `${a.label} (${own})` : `${a.label} (${same.indexOf(a) + 1})`;
    });
    twins.forEach((a, i) => { a.label = labels[i]!; });
  }
}
