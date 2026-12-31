import { ReaderApp, type AppState } from '../reader/reader-app';
import { ReaderOpening } from '../reader/reader-opening';
import type { Choice } from '../../src/presentation/choice-list';
import type { Depth } from '../../src/frame/row-depth';
import type { Catalog, Frame, Setting } from '../../src/creation/protocol';
import type { CreationState } from '../engine/engine-creation';

// The lookbook's rows (OR-543): what the engine answered to its one fixed fragment (src/cli/lookbook-rows.ts), kept as
// web/lookbook/rows.generated.json: the frames of a scene, the same with its aim followed, a conversation begun and
// the same with a turn owed, a fight in its second round, and a life being made (its setting, its state at two steps,
// the catalog it reads).
export interface LookbookRowSet {
  frames: Record<'scene' | 'followed' | 'met' | 'told' | 'fight', Frame>;
  // A row of each kind of a hall's (what it costs, what it risks, why it is shut), each once, and their depths.
  states: { rows: Record<'neutral' | 'aside' | 'cost' | 'shut', Choice>; depths: Record<string, Depth> };
  // The pages the classical look is tried on, and its hard cases (LookbookClassical, OR-14112).
  classical: Record<'place' | 'talk' | 'hall' | 'long' | 'lead' | 'shut' | 'answer', Frame>;
  making: { setting: Setting; catalog: Catalog; steps: Record<'people' | 'calling', CreationState> };
}
// Which client draws it: the painted page (mono, web/reader) or the Spectrum (spec, web/reader/spectrum).
export type Dress = 'mono' | 'spec';
// The game's own page (ReaderApp), with its state set to the rows and nothing of its own started: no engine, no keys,
// no store. Its methods are the game's (the menu, the attention, the opening's), so every component draws as in play;
// what it would send the engine goes nowhere and stays under way, so a row pressed is seen taken. setState draws again
// (told), so a lens folded or a row lit by the page's own state is the page's.
export class LookbookApp {
  static readonly base: AppState = { phase: 'play', options: { size: 'usual', rolls: 'shown', render: 'painted',
    sound: 'off' }, campaign: 'lookbook', seed: 'lookbook', party: [], editing: -1, view: 'here', cursor: 0, open: [],
  member: '', stage: '', error: '', help: false };
  static of(state: Partial<AppState>, dress: Dress, told: () => void = LookbookApp.quiet): ReaderApp {
    const app = Object.create(ReaderApp.prototype) as ReaderApp & { state: AppState };
    const render = dress === 'spec' ? 'spectrum' : 'painted';
    Object.assign(app, { props: { query: new URLSearchParams() }, engine: LookbookApp.engine,
      booted: Promise.resolve() });
    Object.assign(app, { opening: new ReaderOpening(app) });
    app.state = { ...LookbookApp.base, ...state, options: { ...LookbookApp.base.options, render } };
    app.setState = LookbookApp.patch.bind(LookbookApp, app, told) as never;
    return app;
  }
  // The page's state changed as React would change it, and the page told.
  private static patch(app: { state: AppState }, told: () => void, patch: unknown) {
    const next = typeof patch === 'function' ? (patch as (s: AppState) => Partial<AppState>)(app.state) : patch;
    app.state = { ...app.state, ...next as Partial<AppState> };
    told();
  }
  private static quiet(): void { /* drawn once: nothing to draw again */ }
  // What the page would ask the engine: never answered.
  private static readonly engine = { request: LookbookApp.pending, send: LookbookApp.quiet, post: LookbookApp.quiet };
  private static pending(): Promise<never> { return new Promise(LookbookApp.never); }
  private static never(): void { /* never answered */ }
}
