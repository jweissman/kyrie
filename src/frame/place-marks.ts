import type { Choice } from '../presentation/choice-list';
import { Attending } from '../presentation/attending';
import { Fold, type Leaf } from '../presentation/fold';
import type { MenuNode } from './menu-tree';
import { WayBack } from './way-back';

// The marks of the resting page's rows: one of the four's as the glance leads it, any other's as the scene's drawer
// marks it, and the way back as the row for that way is.
export class PlaceMarks {
  static of(menu: MenuNode, rows: Choice[]): Record<string, Leaf[]> {
    return Object.fromEntries(rows.map(c => [c.id, menu.marks.led[c.id] ?? menu.marks.rows[c.id] ?? []]));
  }
  // The way back's leaves, as the scene's drawer marks the row for that way (by its command).
  static way(menu: MenuNode, back: Choice): Leaf[] {
    const id = Attending.all(menu.choices).find(c => c.command === back.command)?.id;
    return id ? this.of(menu, [{ ...back, id }])[id] ?? [] : [];
  }
  // The one tone a row's mark folds to, if any.
  static tone(menu: MenuNode, c: Choice): string | undefined {
    return Fold.mark(c.id === WayBack.id ? this.way(menu, c) : this.of(menu, [c])[c.id] ?? [], true)?.tone;
  }
}
