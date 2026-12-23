import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import { OnwardRows } from '../../src/frame/onward-rows';
import type { PlaceAsked } from '../../src/frame/place-question';
import type { Leaf } from '../../src/presentation/narrator';
import type { Screen } from '../../src/presentation/screen-types';

// The ways on of a place as its page has them (OR-10864), read from the page's own rows, for a fragment's spec and for
// the lives the gold's specs walk.
export class WaysShown {
  // The place's question as the page draws it, or none (a fight, a talk).
  static page(at: { screen: Screen; leaf: Leaf }, page = 0): PlaceAsked | undefined {
    return MenuTree.question(MenuTree.framed({ screen: at.screen, leaf: at.leaf } as unknown as Frame),
      { kind: 'place', page })?.place;
  }
  // The open ways on not yet taken (Glance.onward) that no row of the page goes by, nor the page its row More ways…
  // turns to, which names each: by name, in at most two presses, with no lens.
  static lost(at: { screen: Screen; leaf: Leaf }): string[] {
    const on = at.leaf.glance?.onward ?? [], page = on.length ? this.page(at) : undefined;
    if (!page) { return []; }
    const more = page.rows.find(r => r.id === OnwardRows.id);
    const turned = more ? this.page(at, Number(more.command!.replace('focus:page:', '')))!.rows : [];
    return at.screen.exits.filter(e => on.includes(e.id)).filter(e => {
      const goes = (r: { id: string; command?: string }) => r.id.startsWith(e.id)
        || e.acts.some(a => a.command === r.command);
      return !page.rows.some(goes)
        && !(turned.some(goes) && more!.note!.includes(e.destination.name.replace(/^the /, '')));
    }).map(e => e.destination.name);
  }
}
