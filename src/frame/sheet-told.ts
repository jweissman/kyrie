import type { Exchange, Leaf } from '../presentation/narrator';
import { ToldLines } from '../presentation/told-lines';

// What an act done from a character's page came to, told on that page and not only on the scene behind it: a wand of
// cure minor wounds used twice over had brought the same page back word for word, the clock alone moved, and the health
// it mended stood two pages up (the impatient presser of 26 December, P84-P87; OR-11887). By the act's name, which the
// page had read off its words ("Have …", "Raise …", "Take up …": AR-05), one list for every client. A thing put on may
// take another off (OR-11207). A quality raised and a skill taken up are the menu's to say, with what each changed
// (Developments.made, OR-11593).
export class SheetTold {
  // Done to a thing carried, from its own page.
  static readonly things: ReadonlySet<string> = new Set(['equip_item', 'unequip_item', 'use_item', 'eat_item',
    'light_item', 'read_item', 'transfer_item', 'take_from', 'put_item']);
  // What a member learns or casts, from theirs.
  static readonly grows: ReadonlySet<string> = new Set(['learn_spell', 'take_feat', 'prepare_spell', 'field_spell']);
  // pack: whether the page is of what they carry. What a letter says is told there, where it is read, and not again on
  // the page of who they are: a sister's had stood on four pages running (OR-13437).
  static of(leaf: Pick<Leaf, 'exchange'>, { pack }: { pack: boolean }): Exchange | undefined {
    const ex = leaf.exchange;
    return ex?.act && (this.things.has(ex.act) && (pack || ex.act !== 'read_item') || this.grows.has(ex.act)) ? ex
      : undefined;
  }
  // The same in lines, for a client that draws no more of it, within an act's room.
  static lines(leaf: Pick<Leaf, 'exchange'>, page: { pack: boolean }): string[] {
    return ToldLines.said(this.of(leaf, page)?.lines ?? []).map(l => l.text);
  }
}
