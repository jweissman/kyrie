import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import { OnwardRows } from '../../src/frame/onward-rows';
import { PlaceQuestion, type PlaceAsked } from '../../src/frame/place-question';
import type { Choice } from '../../src/presentation/choice-list';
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
  // The most ways on that four rows a page have places for in two presses: two beside More ways… and the way back, and
  // three beside Back on the page it turns to.
  static readonly most = 5;
  // The open ways on not yet taken (Glance.onward) that no row of the page goes by, nor the page its row More ways…
  // turns to, which names each: by name, in at most two presses, with no lens. Where more than the most are open (the
  // Granary Ring's six doors, come to by its stair), the rest stand where that page's own counted More… goes on to.
  static lost(at: { screen: Screen; leaf: Leaf }): string[] {
    const on = at.leaf.glance?.onward ?? [], page = on.length ? this.page(at) : undefined;
    if (!page) { return []; }
    const more = page.rows.find(r => r.id === OnwardRows.id);
    const turned = more ? this.turned(at, more, on.length > this.most) : [];
    return at.screen.exits.filter(e => on.includes(e.id)).filter(e => {
      const goes = (r: { id: string; command?: string }) => r.id.startsWith(e.id)
        || e.acts.some(a => a.command === r.command);
      return !page.rows.some(goes)
        && !turned.some(r => goes(r) && this.names(more!.note!, e.destination.name, r.label));
    }).map(e => e.destination.name);
  }
  // Named by the place it comes to, or in its row's own words, as the page has it there ("Into the barrow under the
  // beeches by the way in", which comes to the forecourt).
  private static names(note: string, place: string, row: string): boolean {
    return note.includes(place.replace(/^the /, '')) || note.split(', ').includes(row.replace(/^To /, '').split(' — ')[0]!);
  }
  private static turned(at: { screen: Screen; leaf: Leaf }, by: Choice, further: boolean): Choice[] {
    const { rows } = this.page(at, Number(by.command!.replace('focus:page:', '')))!;
    const next = further ? rows.find(r => r.id === PlaceQuestion.more) : undefined;
    return [...rows, ...next ? this.turned(at, next, further) : []];
  }
}
