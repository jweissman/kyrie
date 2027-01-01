import type { ReaderApp } from '../reader-app';
import { AtHand } from './at-hand';
import { GlanceStage } from './glance';
import { Pastime } from './pastime';
import { Wayfinder } from './wayfinder';
import { LensFocused } from './lens-focused';
import { LensHeld } from './lens-held';

export type Part = 'go' | 'look' | 'wait';

// What is opened at a place at rest, one at a time, for one purpose, and put away again (Esc, or its mark touched
// again): Go…, where to go; Look…, the things at hand; Wait…, letting time pass. Each is a lens of the scene's own
// (GlanceStage.Lens); the panel of its own drawn over the place (Explorer.View, its ✕) is gone with the bounded stage
// (OR-94).
export class Explorer {
  // After something done in it, what is opened stays only while it has something in it: what was done to the last
  // thing at hand (the cart heaved out of the ditch) is told on the place at rest, not in an empty pane over it.
  // The lens chosen is still the player's, and is turned on again where it holds something (LensHeld, OR-8539).
  static settle(app: ReaderApp) {
    if (app.state.exploring === 'look' && !app.state.pending
      && (!AtHand.of(app).length || LensHeld.empty(app, 'things'))) {
      app.setState({ exploring: undefined, kept: false, hovered: undefined });
    }
    LensHeld.told(app);
  }
  // For automation (kyrieMono.inspect): the lens turned on and the page of its question shown, beside the lenses the
  // glance and the question hold.
  static lensing(app: ReaderApp) {
    const s = app.state, frame = s.frame;
    return { exploring: s.exploring, focused: s.focused, paged: s.paged,
      asked: Object.keys(frame?.question?.lenses ?? {}), glanced: Object.keys(frame?.leaf.glance?.lenses ?? {}),
      focus: frame?.question?.focus, place: !!frame?.question?.place, offer: !!frame?.leaf.glance?.offer,
      bound: frame?.bound?.id, travel: frame?.travel?.to };
  }
  // Which of these holds a choice, so that the keys coming to it, or automation, open it there.
  static holder(app: ReaderApp, id: string): Part | undefined {
    if (Wayfinder.ways(app).some(w => w.c.id === id || w.way.id === id)) { return 'go'; }
    if (AtHand.of(app).some(h => h.opens.includes(id) || h.choices.some(c => c.id === id))
      || GlanceStage.lensed(app, 'things').has(id)) { return 'look'; }
    if (Pastime.waits(app).some(c => c.id === id) || Pastime.sleeps(app).some(c => c.id === id)
      || GlanceStage.lensed(app, 'time').has(id)) { return 'wait'; }
    return undefined;
  }
  // One opened: what it shows opened in the menu with it (the lengths of a wait, the acts of the thing led with).
  static open(app: ReaderApp, part?: Part) { LensHeld.hold(app, LensHeld.of(part)); Explorer.show(app, part); }
  static show(app: ReaderApp, part?: Part) {
    const held = part === 'look' ? AtHand.led(app, AtHand.of(app)) ?? AtHand.of(app)[0] : undefined;
    // Put away, what was told in it stays told (not said again on the place at rest); opened, it begins afresh. A way
    // touched once in Go… that asked first is asked again (it goes at a click now: see Wayfinder.go), not taken by the
    // next touch of it elsewhere.
    // The things lens holds what is on a way too (Glance.lenses), its openers open, so the menu has them (see Lens).
    // And every opener the lens draws by what it opens (Lensed.leaves), so that the menu has each act within it.
    const lens = part === 'look' ? 'things' : part === 'go' ? 'places' : part === 'wait' ? 'time' : undefined;
    const inner = Object.keys((lens && app.state.frame?.leaf.glance?.lenses?.[lens]?.leaves) ?? {});
    const ways = [...part === 'look' ? GlanceStage.holders(app, 'things') : [], ...inner];
    app.setState({ exploring: part, carried: undefined, hovered: held?.id, kept: part ? false : app.state.kept, keyed: false,
      focused: undefined, paged: undefined,
      open: held ? [...new Set([...held.opens, ...ways])] : ways.length ? ways : app.state.open });
  }
  // The keys while one is open: up and down through its own choices only, Enter on the one they are on (or the way
  // chosen), Esc to put it away. Nothing under it is done unseen.
  static key(app: ReaderApp, key: string): boolean {
    const part = app.state.exploring, menu = app.menu;
    if (!part) { return false; }
    // A lens in the scene (GlanceStage.Lens): its own rows, drawn; its digits the page's (the keys its four show).
    const lens = document.querySelector('.glance .lens');
    if (lens && /^[1-9]$/.test(key)) { return false; }
    const ids = lens ? [...lens.querySelectorAll<HTMLElement>('[data-act]')].map(e => e.dataset.act!)
      : part === 'go' ? Wayfinder.ways(app).map(w => w.c.id)
      : [...document.querySelectorAll<HTMLElement>('.explorer [data-action="choice"]')].map(e => e.dataset.choice!);
    // In the order they are drawn.
    const at = ids.flatMap(id => { const i = menu.choices.findIndex(c => c.id === id); return i < 0 ? [] : [{ c: menu.choices[i]!, i }]; });
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      if (!at.length) { return true; }
      const now = at.findIndex(x => x.i === app.state.cursor), step = key === 'ArrowDown' ? 1 : -1;
      const next = at[now < 0 ? (step > 0 ? 0 : at.length - 1) : (now + step + at.length) % at.length]!;
      app.setState({ cursor: next.i, keyed: true, ...part === 'go' ? { hovered: next.c.id } : {} });
      return true;
    }
    if (key === 'Enter' || key === ' ') {
      const chosen = part === 'go' && !lens ? Wayfinder.chosen(app, Wayfinder.ways(app))?.c
        : app.state.keyed ? at.find(x => x.i === app.state.cursor)?.c : undefined;
      if (chosen) { app.choose(chosen); }
      return true;
    }
    // Out of a focus first, a level at a time (see LensFocus), then out of the lens.
    if (key === 'Escape' || key === 'Backspace') {
      if (app.state.focused?.length) { LensFocused.out(app); } else { app.explore(); }
      return true;
    }
    return /^[1-9]$/.test(key);
  }
}
