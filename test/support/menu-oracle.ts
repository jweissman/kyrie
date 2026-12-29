import { expect } from 'bun:test';
import type { Frame } from '../../src/creation/protocol';
import { MenuModel, type Menu } from '../../src/frame/menu-model';
import { MenuTree, type MenuMarks } from '../../src/frame/menu-tree';
import type { Choice } from '../../src/presentation/choice-list';
import type { Lens, Lensed } from '../../src/presentation/glance-types';
import { SceneModel } from '../../src/presentation/scene';
import { Attending } from '../../src/presentation/attending';
import { Fold } from '../../src/presentation/fold';
import { Attest } from '../../src/presentation/attest';
import { RowFold } from '../../src/frame/row-fold';

// The frame's menu held to what the page had built for itself (OR-1071, the menu and lens tree's first increment):
// the resting scene's menu as the frame holds it, drawn with any fold the player opens (MenuTree.opened), is the menu
// MenuModel worked out with that fold open; and the marks the frame carries are those the page had folded from its
// own lookups of that menu (place-mark, the rail's way back from the map and the map's gold), and each act led
// with by its row, the scene's where that menu holds none (OR-13491).
export class MenuOracle {
  // The menu as the page had built it, with these folds open.
  static built(frame: Frame, open: string[]): Menu {
    return MenuModel.resting(Attending.place(SceneModel.build(frame.screen)), new Set(open), frame);
  }
  // Each difference between the frame's tree and the oracle, named; none where they agree.
  static differences(frame: Frame): string[] {
    const out: string[] = [], tree = MenuTree.of(frame), at = frame.screen.place.id;
    // One flat level outside a fight (OR-1295): the page's old menu with every fold open, flattened as the frame
    // flattens it (a thing's and a person's rows their own page's; any other fold's rows flat beside it), is the tree.
    const raw = Attending.place(SceneModel.build(frame.screen));
    const tops = [...raw.subjects.flatMap(s => s.choices), ...raw.near, ...raw.far, ...raw.you];
    const openers = Attending.all(this.built(frame, []).choices).filter(c => c.children?.length).map(c => c.id);
    const was = this.built(frame, openers), now = MenuTree.opened(tree, []);
    if (!this.same(now, { ...was, choices: MenuTree.flattened(was.choices, tops) })) {
      out.push(`${at}: the menu differs`);
    }
    const g = frame.leaf.glance, menu = this.built(frame, []), chosen = MenuModel.lead.bind(MenuModel, menu);
    const around = frame.screen.around ?? [], paying = frame.screen.paying ?? [];
    const fold = new RowFold(g, paying, { menu, scene: SceneModel.build(frame.screen), chosen });
    const next = g?.acts.find(a => a.continues && a.choice.startsWith('travel:')
      && !around.some(d => `travel:${d.id}` === a.choice));
    const marks = { place: Fold.led(g, chosen, false, paying), local: Fold.led(g, chosen, true, paying),
      map: next ? [Fold.step(next.choice, [Attest.witness(g, next.choice)])] : [] };
    for (const [k, leaves] of Object.entries(marks)) {
      if (!this.same(tree.marks[k as keyof typeof marks], leaves)) { out.push(`${at}: the ${k} mark differs`); }
    }
    for (const a of [...g?.acts ?? [], ...g?.offer?.primary ?? []]) {
      if (!this.same(tree.marks.led[a.choice], fold.of(fold.drawn(a.choice), a.choice))) {
        out.push(`${at}: the mark of ${a.choice} differs`);
      }
    }
    return [...out, ...this.rows(tree.marks, menu, fold), ...this.lensed(frame, tree.marks, fold),
      ...this.replies(frame, tree.marks, fold)];
  }
  // Each row of the scene, by the one fold every view reads (RowFold, thread-1130: Look… and a thing's pane had
  // folded a row apart from a row within an opener, and both apart from a talk's and a lens's).
  private static rows(marks: MenuMarks, menu: Menu, fold: RowFold): string[] {
    const scene = menu.scene!, out: string[] = [];
    for (const c of Attending.all([...[...scene.subjects, ...scene.still ?? []].flatMap(s => s.choices), ...scene.near,
      ...scene.far, ...scene.you])) {
      if (!this.same(marks.rows[c.id], fold.of(c, c.id))) { out.push(`the row ${c.id} differs`); }
      if (!this.same(marks.within[c.id], marks.rows[c.id])) { out.push(`the row ${c.id} within differs`); }
    }
    return out;
  }
  // Each reply to someone here, as the talk drawer marks it: by the same fold, nothing asked.
  private static replies(frame: Frame, marks: MenuMarks, fold: RowFold): string[] {
    const out: string[] = [], scene = SceneModel.build(frame.screen);
    for (const s of scene.subjects.filter(x => x.kind === 'person' || x.kind === 'companion')) {
      for (const c of Attending.talk(scene, s.id)?.replies ?? []) {
        if (!this.same(marks.replies[c.id], fold.of(c, c.id))) { out.push(`the reply ${c.id} differs`); }
      }
    }
    return out;
  }
  // Each lens's row, by the same fold.
  private static lensed(frame: Frame, marks: MenuMarks, fold: RowFold): string[] {
    const g = frame.leaf.glance, out: string[] = [];
    for (const [lens, l] of Object.entries(g?.lenses ?? {}) as [Lens, Lensed][]) {
      const inside = Object.values(l.leaves ?? {}).flat();
      for (const a of [...l.promoted, ...l.rest, ...inside]) {
        const id = a.choice, command = inside.find(x => x.choice === id)?.command;
        const was = fold.of(fold.drawn(id) ?? (command ? { id, label: '', command } as Choice : undefined), id);
        if (!this.same(marks.lensed[lens]?.[id], was)) { out.push(`the ${lens} lens's ${id} differs`); }
      }
    }
    return out;
  }
  private static same(a: unknown, b: unknown): boolean {
    try { expect(a).toEqual(b); return true; } catch { return false; }
  }
  // The frame as the host sends it, over a runner's leaf and screen.
  static frame(screen: Frame['screen'], leaf: Frame['leaf']): Frame {
    return MenuTree.framed({ title: '', screen, entries: [], leaf, opening: [], chronicle: [],
      transcript: { steps: [] } } as unknown as Frame);
  }
}
