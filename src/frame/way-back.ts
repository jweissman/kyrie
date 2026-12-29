import type { Choice } from '../presentation/choice-list';
import type { Frame } from '../creation/protocol';
import { Attending } from '../presentation/attending';
import { Engaged } from '../presentation/engaged';
import { Typography } from '../presentation/typography';
import type { MenuNode } from './menu-tree';

// The way back on the place's first page (DR-231, OR-8550; the owner, 13 December: "'The way back' is pretty
// ambiguous… it should express where it's actually taking you; just be located at a conventional position in the four
// ie last"): the way the company came in by (Glance.back), named by the place it goes to, the last of the four.
export class WayBack {
  static readonly id = 'place:came';
  // As the scene's row for that way does it. A way with more than one act on it (a broken wall gone through, or built
  // up again) has its going among them, and is still the way back.
  static of(frame: Pick<Frame, 'screen' | 'leaf'>, menu: MenuNode): Choice | undefined {
    const id = frame.leaf.glance?.back, exit = id ? frame.screen.exits.find(e => e.id === id) : undefined;
    // None from a hand of cards or a riddle sat down to: its moves are the four, and the way out is a page further
    // (OR-6160: come to the inn from the landing, the way back had stood in the hand's fourth place).
    if (!exit || (frame.screen.engaged && !frame.screen.warned)) { return undefined; }
    // Nor one that takes an aim up as it is gone by, whose row says so in a place of its own (HeldWay).
    if (frame.leaf.glance?.acts.some(a => a.takes && a.choice === exit.id)) { return undefined; }
    const command = this.going(menu, exit.id)?.command ?? Engaged.flight(frame.screen, exit.id)?.command;
    return command ? { id: this.id, label: `Back to ${Typography.plain(exit.destination.name)}`, tone: 'way', command }
      : undefined;
  }
  // A way's row that goes by it: its own, or the going among its acts, under the way's own words.
  static going(menu: MenuNode, id: string): Choice | undefined {
    const all = [...Attending.all(menu.choices), ...Attending.all(menu.scene.subjects.flatMap(x => x.choices))]
      .filter(c => !c.disabled);
    const way = all.find(c => c.id === id);
    if (way?.command) { return way; }
    const go = all.find(c => this.under(c, id) && !!c.command?.startsWith('go('));
    return go && { ...go, label: way?.label ?? go.label };
  }
  // Whether a row is one of the acts on a way (its id under the way's).
  static under(c: Choice, id: string): boolean { return c.id.startsWith(`${id}/`); }
  // The offer's rows with the way back out of its place among them, for it is the question's own last row (of), marked
  // as that way is, gold where it is the aim's step. same: how many of them lead still as the offer has them.
  // Nor the journey out to the place that way goes to (Compass's "Out to the green", beside "Back to the green" at the
  // wood's edge after an hour's exploring from the green), but where it is the aim's gold.
  static last(frame: Pick<Frame, 'screen' | 'leaf'>, offered: Choice[], came: Choice | undefined,
    golden: (c: Choice) => boolean): { offered: Choice[]; same: number } {
    const to = `travel:${frame.screen.exits.find(e => e.id === frame.leaf.glance?.back)?.destination.id}`;
    const kept = offered.filter(c => !came || (c.command !== came.command && (c.command !== to || golden(c))));
    return { offered: kept, same: kept.length === offered.length ? kept.length
      : offered.findIndex((c, i) => c !== kept[i]) };
  }
}
