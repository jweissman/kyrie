import type { Choice } from '../presentation/choice-list';
import type { Scene } from '../presentation/scene';
import { Attending } from '../presentation/attending';
import { Fold, type Chosen, type Leaf } from '../presentation/fold';
import type { Projected } from '../presentation/attest';
import type { Menu } from './menu-model';

// The one fold of a row that every view of the frame's menu reads (MenuTree.marks: the place's page, its leads, its
// rows, a row within an opener, a lens's, a reply's; Threads holds them to it): an act by everything the glance found
// of it and what it does (Fold.paid), its gold where the glance gives it; an opener by its rows; and a person's talk or
// a thing's look, which is an act and opens a page of its own (MenuTree.paged), by itself and the rows its page draws.
// Each view had folded apart (thread-1130): a reply that taught was blue in the talk and plain at the place, and its
// talk's row plain over it (Finnan's "what grows there"); a talk's page draws every reply to them (Attending.talk),
// not only what is under its row, and Ianto's boat to pole, gold and blue in the talk, had left the talk's row gold
// alone (the golden walk's staithe).
export class RowFold {
  private readonly byId = new Map<string, Choice>();
  constructor(private readonly g: Projected | undefined, private readonly paying: readonly string[],
    private readonly at: { menu: Menu; scene: Scene; chosen: Chosen }) {
    const scene = at.scene;
    for (const c of Attending.all([...[...scene.subjects, ...scene.still ?? []].flatMap(s => s.choices), ...scene.near,
      ...scene.far, ...scene.you, ...at.menu.choices])) {
      if (!this.byId.has(c.id) || c.children?.length) { this.byId.set(c.id, c); }
    }
  }
  // A row by its id, as the menu leads with it, else as the scene holds it whole (an opener with its rows).
  drawn(id: string): Choice | undefined { return this.at.chosen(id) ?? this.byId.get(id); }
  of(c: Choice | undefined, id: string): Leaf[] {
    const own = Fold.paid(this.g, c, id, this.paying);
    if (c && !c.command) { return own; }
    const rows = this.page(c, id);
    if (!rows?.length) { return own; }
    // What a row of its page bears is that row's: of an answer owed, the talk's own row had borne it besides, as if to
    // turn to somebody were to answer them (OR-14163).
    const theirs = rows.flatMap(k => Fold.paid(this.g, k, k.id, this.paying));
    return [...own.map(l => Fold.apart(l, theirs)), ...theirs];
  }
  // The rows the page a row opens draws: a talk's replies, a thing's acts.
  private page(c: Choice | undefined, id: string): readonly Choice[] | undefined {
    const who = /^(.+)#talk$/.exec(id)?.[1];
    if (who) { return Attending.talk(this.at.scene, who)?.replies; }
    return /#look$/.test(id) ? (c?.children?.length ? c : this.byId.get(id))?.children : undefined;
  }
}
