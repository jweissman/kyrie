import type { Lens } from '../../../src/presentation/glance-types';
import type { ReaderApp } from '../reader-app';
import { Explorer, type Part } from './explorer';
import { AtHand } from './at-hand';
import { Pastime } from './pastime';
import { SceneRail } from './scene-rail';
import { WorldStage } from './world-stage';

// The lens the player chose, the session's (PlaySession.lens), as this page draws it over the scene (OR-8539; the
// owner, 13 December: a lens is "part of the HUD, not the scene"): told to the session as it is turned on or put away
// by the hand, and turned on again over whatever place, act or game taken up next holds something for it. Where a
// place holds nothing for it the scene is drawn as at rest, and the lens is still the player's at the next.
export class LensHeld {
  private static readonly parts: Partial<Record<Lens, Part>> = { places: 'go', things: 'look', time: 'wait' };
  static of(part?: Part): Lens | undefined {
    return part && (Object.keys(LensHeld.parts) as Lens[]).find(l => LensHeld.parts[l] === part);
  }
  // Turned on or put away by the hand: the session's from now on.
  static choose(app: ReaderApp, lens?: Lens) {
    if (app.lens === lens) { return; }
    app.lens = lens;
    void app.engine.request({ kind: 'lens', ...lens ? { lens } : {} }).catch(() => undefined);
  }
  // A frame come from the engine: the lens it says is chosen, turned on over it.
  static told(app: ReaderApp) {
    app.lens = app.state.frame?.question?.lens;
    LensHeld.settle(app);
  }
  // The lens chosen turned on, where none is drawn and the place holds something for it.
  static settle(app: ReaderApp) {
    const s = app.state, lens = app.lens;
    if (!lens || s.exploring || s.talking || !LensHeld.resting(app) || !LensHeld.holds(app, lens)) { return; }
    const part = LensHeld.parts[lens];
    if (part) { Explorer.show(app, part); } else { app.setState({ talking: true }); }
  }
  // The place at rest, its four the question's: no fight, talk, opening, map or page of the place's own over it.
  private static resting(app: ReaderApp): boolean {
    const { frame, outdoors, pending } = app.state, q = frame?.question;
    return !!q && !pending && !outdoors && !frame.combat && !q.opening && q.focus.kind === 'place'
      && !q.focus.asking && !q.place?.page.at && !q.place?.self?.on;
  }
  private static holds(app: ReaderApp, lens: Lens): boolean {
    switch (lens) {
      case 'places': return !SceneRail.noWayOn(app);
      case 'things': return AtHand.of(app).length > 0;
      case 'time': return !!Pastime.wait(app);
      case 'people': return WorldStage.present(app).some(x => x.kind !== 'companion' && !x.state);
    }
  }
}
