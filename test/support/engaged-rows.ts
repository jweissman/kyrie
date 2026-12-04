import { MenuTree, type Told } from '../../src/frame/menu-tree';
import { Attending } from '../../src/presentation/attending';
import type { Choice } from '../../src/presentation/choice-list';

// The class of OR-6160 (the owner's play, 1 December: at Morwen Ashlock's table "Look at the Cards" and "Your
// Character" did nothing): every row of the place's question, on every page of it, does something when taken: it
// has a command (an act, a step of the focus, a view opened), or it opens a page of its own with something on it to
// do that the four do not already hold (a thing looked at, someone talked to). And while the company is engaged in an
// occasion (a hand of cards; not a threat, not a riddle read out whole), its moves are the first page's own rows,
// each by its command, never behind a row a client must open first. Read headlessly, as every client reads the
// question (MenuTree.question), so that a census can hold it at every turn: a breach is named by its words.
export class EngagedRows {
  static idle(frame: Told): string[] {
    const first = MenuTree.question(frame, { kind: 'place' }).place;
    if (!first) { return []; }
    const pages = Array.from({ length: first.page.of }, (_, page) => page
      ? MenuTree.question(frame, { kind: 'place', page }).place! : first);
    const led = new Set(first.rows.slice(0, first.promoted).flatMap(c => [c.id, c.command ?? '']));
    const subjects = MenuTree.kept(frame).scene.subjects;
    const by = frame.screen.warned ? undefined : frame.screen.engaged?.id;
    const out = pages.flatMap((p, n) => p.rows.filter(c => !EngagedRows.does(c, { subjects, led, ...by ? { by } : {} }))
      .map(c => `page ${n + 1}: "${c.label}" does nothing`));
    return [...out, ...EngagedRows.unled(frame, first.rows.slice(0, first.promoted), subjects)];
  }
  // Whether taking it does something: its command, or a page of its own with something on it to do (a thing's or a
  // person's); the look at an occasion engaged in, only with something on it the four do not already hold.
  private static does(c: Choice, at: { subjects: { choices: Choice[] }[]; led: ReadonlySet<string>; by?: string }):
    boolean {
    if (c.command || c.focus) { return true; }
    if (!/#(look|talk)$/.test(c.id)) { return false; }
    const opener = Attending.all(at.subjects.flatMap(s => s.choices)).find(k => k.id === c.id);
    const fresh = c.id === `${at.by}#look` ? (k: Choice) => !at.led.has(k.id) && !at.led.has(k.command!) : () => true;
    return Attending.all(opener?.children ?? []).some(k => !!k.command && fresh(k));
  }
  // An occasion engaged in: its moves among the four, by their commands, as many as the four holds.
  private static unled(frame: Told, four: Choice[], subjects: { id: string; choices: Choice[] }[]): string[] {
    const by = frame.screen.warned ? undefined : frame.screen.engaged?.id;
    const opener = by && subjects.find(s => s.id === by)?.choices.find(c => c.id === `${by}#look` && !c.focus);
    if (!opener) { return []; }
    const commands = new Set(four.map(c => c.command));
    const moves = Attending.all(opener.children ?? []).filter(k => k.command && !k.children?.length && !k.disabled);
    const missing = moves.filter(k => !commands.has(k.command));
    // As many of them as the four can hold (four), the rest a page further.
    return missing.length > Math.max(0, moves.length - 4)
      ? missing.map(k => `engaged in ${by}: "${k.label}" is not among the four`) : [];
  }
}
