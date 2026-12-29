import { ChoiceList, type Choice, type Section } from '../presentation/choice-list';
import type { CombatScreen, Screen } from '../presentation/screen-types';
import { CharacterSheet } from './character-sheet';
import { Notebook, type Notes } from './notebook';
import type { Theme } from '../creation/opening-pages';

// The fight's hand, the pack and each of the company's own page as nodes of the frame (OR-2062; the sixth review's
// step 1, platform-separation.md): worked out by the engine once a frame, each with its sections, every row and each
// opener's rows beneath it in the order drawn, and of each row the openers it is inside (within), so that a client
// chooses only which of its rows are open (SheetTree.opened) and composes none of them. The fight's is asked with the
// question (Question.fight); the pack's and the character's are the question's too (Question.books), kept with its
// screen; the character's are drawn as the pages of the sheet's own menu (SheetMenu, OR-8545). What can be prepared in
// place of each spell stands under it, open.
export interface SheetNode { sections: Section[]; choices: Choice[]; within: string[][] }
// notes: your notes as your own encyclopedia's pages (Notebook, OR-5141); theme: the hint the frame applies to every
// page of the Book (the backstage's folio, over the whole window: OR-5142), never a client's own choice.
export interface Books { pack: SheetNode; company: Record<string, SheetNode>; notes: Notes; theme: Extract<Theme, 'folio'> }
export class SheetTree {
  static of(sections: Section[]): SheetNode {
    const node: SheetNode = { sections, choices: [], within: [] };
    for (const s of sections) {
      for (const c of s.id === 'prepare' ? s.choices.flatMap(g => g.children ?? []) : s.choices) { this.walk(node, c, []); }
    }
    return node;
  }
  private static walk(node: SheetNode, c: Choice, openers: string[]) {
    node.choices.push(c); node.within.push(openers);
    for (const k of c.children ?? []) { this.walk(node, k, [...openers, c.id]); }
  }
  // A fight's hand: its kinds of move and whom each is aimed at (ChoiceList.combat).
  static fight(combat: CombatScreen): SheetNode { return this.of(ChoiceList.combat(combat)); }
  // The pack, laid once, and each of the company's own page (the character whole: CharacterSheet.carried).
  static books(screen: Screen): Books {
    const pack = ChoiceList.pack(screen);
    return { pack: this.of(pack),
      company: Object.fromEntries(screen.party.map(m => [m.id, this.of(CharacterSheet.carried(screen, m.id, pack))])),
      notes: Notebook.of(screen), theme: 'folio' };
  }
  // The node as drawn with the folds a client has open: every row whose openers are all open.
  static opened(node: SheetNode | undefined, open: Iterable<string>): { sections: Section[]; choices: Choice[] } {
    if (!node) { return { sections: [], choices: [] }; }
    const opened = new Set(open);
    return { sections: node.sections,
      choices: node.choices.filter((_, i) => (node.within[i] ?? []).every(u => opened.has(u))) };
  }
}
