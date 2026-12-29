import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import { OnwardRows } from '../../src/frame/onward-rows';
import { PlaceQuestion, type PlaceAsked } from '../../src/frame/place-question';
import type { Choice } from '../../src/presentation/choice-list';
import type { Leaf } from '../../src/presentation/narrator';
import type { Screen } from '../../src/presentation/screen-types';
import { AskedRows } from './asked-rows';

// The ways on of a place as its page has them (OR-10864), read from the page's own rows, for a fragment's spec and for
// the lives the gold's specs walk.
export class WaysShown {
  // The place's question as the page draws it, or none (a fight, a talk).
  static page(at: { screen: Screen; leaf: Leaf }, page = 0): PlaceAsked | undefined {
    return MenuTree.question(this.framed(at), { kind: 'place', page })?.place;
  }
  private static framed({ screen, leaf }: { screen: Screen; leaf: Leaf }): Frame {
    return MenuTree.framed({ screen, leaf } as unknown as Frame);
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
    return this.on(at, by).slice(0, further ? undefined : 1).flatMap(p => p.rows);
  }
  // The pages that More ways… turns to by counted rows, or, where the room has more rows than two pages hold, asks for
  // one of its ways on in place of the four (WaysRow).
  static on(at: { screen: Screen; leaf: Leaf }, by: Choice): PlaceAsked[] {
    const asked = (page: number) => MenuTree.question(this.framed(at), { kind: 'place', asking: by.id, page })?.place;
    if (AskedRows.is(by)) { return Array.from({ length: asked(0)!.page.of - 1 }, (_, n) => asked(n)!); }
    const page = this.page(at, Number(by.command!.replace('focus:page:', '')))!;
    const next = page.rows.find(r => r.id === PlaceQuestion.more);
    return [page, ...next ? this.on(at, next) : []];
  }
}
