import type { Lens, LensAct, Lensed } from '../../../src/presentation/glance-types';
import type { ReaderApp } from '../reader-app';
import type { Choice } from '../../../src/presentation/choice-list';
import { LensFocus, type Part } from '../../../src/frame/lens-focus';
import type { Leaf } from '../../../src/presentation/fold';
import { LensDrawn, type Drawn } from '../../../src/frame/lens-drawn';
import type { FourAt } from '../../../src/frame/four-words';
import { MenuTree } from '../../../src/frame/menu-tree';

// What a lens draws, row by row, and the witnesses of the marks those rows bear: one selection, read by the lens as
// it draws (GlanceStage.Lens) and by the rail's mark that opens it (SceneRail.go, SceneRail.look), so the mark can be
// made of nothing the lens does not draw (the owner, 18 November: Go… gold over a lens of "to the fellside" and "Open
// the world map", neither gold; the mark had been made from the page's own list of ways, Wayfinder.ways, and the lens
// drew the engine's).
// kept: what the resting scene led with, kept above the lens (Lensed.kept), taking its places; never its mark's.
export type { Drawn };
export type Named = (app: ReaderApp, id: string) => Choice | undefined;

export class LensRows {
  static readonly per = LensDrawn.per;
  // The lens's rows, as the engine works them out for its question (LensDrawn: LensQuestion's own), over the resting
  // menu with every opener open, as the question's is; choice is the page's own lookup of a row, kept for its callers.
  static of(app: ReaderApp, lens: Lens, lensed: Lensed, _choice?: Named): Drawn {
    return LensDrawn.of(LensRows.at(app), lens, lensed);
  }
  // What a lens is worked out over: the frame's glance and screen and the resting menu, every opener open.
  static at(app: ReaderApp): FourAt {
    const f = app.state.frame, resting = f?.question?.resting;
    return { ...f?.leaf.glance ? { glance: f.leaf.glance } : {}, ...f?.screen ? { screen: f.screen } : {},
      menu: resting ? MenuTree.opened(resting, []) : app.menu };
  }
  // Whether the lens is drawn by focus (more than four, or something focused already: see LensFocused).
  static focused(app: ReaderApp, drawn: Drawn): boolean {
    return drawn.all.length + drawn.kept.length > LensRows.per || !!app.state.focused?.length;
  }
  // A lens's rest by what it is done to (LensAct.subject): a thing's or someone's acts together under their name.
  static grouped(rest: LensAct[]): { subject?: string; acts: LensAct[] }[] { return LensDrawn.grouped(rest); }
  // The one witness a lens's row is drawn with, wherever it is drawn (among the four, as a rest row, inside a thing
  // gathered by focus) and whatever reads it (the rail's mark, the strip's tile): the glance's for its choice, its
  // gold only where it carries the aim on (the owner, 19 November: a gathered row gold, and nothing gold once it was
  // opened; a companion on Go… and on no row of its lens: each drawer had made its own).
  // An act within an opener the menu does not hold unopened (a tablet's reading, gathered by focus) is known by the
  // lens's own command for it, so that what the opener is led for is found on it (AT-07: the gathered tablets plain).
  // A row that opens rows of its own (a talk, a thing's look) is marked by the fold of those rows, never by its own
  // reasons (Fold; AT-07 I1, I2): what it says is in it, is.
  // The question holds each (its marks, MenuTree's): the page reads them.
  static leaves(app: ReaderApp, lens: Lens, id: string): Leaf[] {
    return app.state.frame?.question?.marks?.lensed[lens]?.[id] ?? [];
  }
  // The witnesses of a way or thing's rows in the lens (its choice, or the acts done to it): a tile over the painting
  // is marked by these where the lens is what opens, never by a derivation of its own.
  static about(app: ReaderApp, lens: Lens, key: string, choice: Named): Leaf[] {
    const lensed = app.state.frame?.leaf.glance?.lenses?.[lens];
    if (!lensed) { return []; }
    return LensRows.of(app, lens, lensed, choice).all.filter(a => a.choice === key || a.subject === key)
      .flatMap(a => LensRows.leaves(app, lens, a.choice));
  }
  // The witnesses of every mark the lens draws as it opens, focused on nothing: each row's, a row gathered by focus
  // marked by every act in it, on every page: a later page's are promised on the row that turns to it, which is marked
  // by their fold (AT-07 §5 step 3, I5; a mark had been lit by a row three pages on, and nothing in view said so).
  static marks(app: ReaderApp, lens: Lens, choice: Named): Leaf[] {
    const lensed = app.state.frame?.leaf.glance?.lenses?.[lens];
    if (!lensed) { return []; }
    const drawn = LensRows.of(app, lens, lensed, choice);
    if (!LensRows.focused(app, drawn)) { return drawn.all.flatMap(a => LensRows.leaves(app, lens, a.choice)); }
    return LensFocus.of(drawn.all, [], s => s, LensRows.part(app, lens)).rows.flatMap(r => LensFocus.unit(r)
      ? r.acts.flatMap(x => LensRows.leaves(app, lens, x.choice)) : LensRows.leaves(app, lens, r.choice));
  }
  // The part of the town a way of the places lens goes into, where its ways do not fit (LensDrawn.part).
  static part(app: ReaderApp, lens: Lens): Part | undefined { return LensDrawn.part(LensRows.at(app), lens); }
}
