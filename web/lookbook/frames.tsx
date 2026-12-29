import type { AppState } from '../reader/reader-app';
import { LookbookApp, type Dress, type LookbookRowSet } from './lookbook-app';
import { RowStates, type Specimen } from './specimen';

// The frames (OR-543's first part): whole pages, each drawn by the game's page itself (ReaderApp.render, the one
// frame of the client: the painted page's Shell and stage, or the Spectrum's screen) from the lookbook's rows, in
// both clients from the same rows. Its regions are outlined where the lookbook asks (LookbookRegions).
export class Frames {
  // The game's page in the given state, drawn as it draws itself.
  static page(state: (rows: LookbookRowSet) => Partial<AppState>) {
    const draw = (dress: Dress) => (rows: LookbookRowSet, at: { told: () => void }) =>
      LookbookApp.of(state(rows), dress, at.told).render();
    return { mono: draw('mono'), spec: draw('spec') };
  }
  static readonly all: Specimen[] = [
    { id: 'scene', kind: 'frame', title: 'A place at rest',
      about: 'The resting scene: the painting dominates; the heading names the place, its place-mark the opportunities '
        + 'in it; what is told is short; the four promoted acts and Something else… are the one menu; the diamond '
        + 'holds what the folded lenses do.',
      draw: Frames.page(r => ({ frame: r.frames.scene })) },
    { id: 'followed', kind: 'frame', title: 'The same place, its aim followed',
      about: 'The aim followed gilds the one act that carries it on, and nothing else: gold is the aim\'s alone.',
      draw: Frames.page(r => ({ frame: r.frames.followed })) },
    { id: 'talk', kind: 'frame', title: 'A conversation, a turn owed',
      variants: [{ id: 'met', title: 'Turned to' }, { id: 'told', title: 'A turn owed' }],
      about: 'The one spoken with, their likeness large and what is said beside it; a speech said in turns, the rest '
        + 'asked for by "Ask them to go on", the first row; taking one\'s leave the last.',
      draw: Frames.variant((r, v) => ({ frame: v === 'met' ? r.frames.met : r.frames.told })) },
    { id: 'fight', kind: 'frame', title: 'A fight',
      about: 'The orders and what is told in one column, the two sides beside them: whoever is in the fight by the one '
        + 'card, friend or foe (their likeness, their name, what a foe means to do, how hurt they are), and on it what '
        + 'they are under, each condition a glyph with the turns it has left in a pip.',
      draw: Frames.page(r => ({ frame: r.frames.fight })) },
    { id: 'book', kind: 'frame', title: 'The character (the statbox)',
      about: 'The backstage\'s one page, the character: the painted page\'s sheet on the folio; the Spectrum\'s statbox, '
        + 'each quality a bar and a score.',
      draw: Frames.page(r => ({ frame: r.frames.scene, view: 'company', member: r.frames.scene.screen.party[0]?.id ?? '' })) },
    { id: 'making', kind: 'frame', title: 'Making a life',
      variants: [{ id: 'people', title: 'The sign' }, { id: 'calling', title: 'The calling' }],
      about: 'A step of the making as the engine asks it: its question, its cards, the stages rail apart from the menu '
        + '(a dot a step), and the life made so far beside it.',
      draw: Frames.variant((r, v) => {
        const creation = v === 'people' ? r.making.steps.people : r.making.steps.calling;
        return { phase: 'company', setting: r.making.setting, catalog: r.making.catalog, creation,
          party: [creation.member], campaign: 'generated' };
      }) },
    { id: 'title', kind: 'frame', title: 'The title',
      about: 'The title: the game\'s name and the ways in, the engine\'s rows, a company behind the name once it has '
        + 'come (a dozen draws are on a page of their own), and the embers on darkness.',
      draw: Frames.page(() => ({ phase: 'title' })) },
    { id: 'options', kind: 'frame', title: 'Options (the folio)',
      about: 'A page of the backstage: the dark table, the head a quiet line on it, one parchment leaf.',
      draw: Frames.page(() => ({ phase: 'options' })) },
    { id: 'held', kind: 'frame', title: 'The held page',
      about: 'A long press accepted: the row taken stays committed, its fill full, and the rest of the page is held '
        + '(faded, taking no press) until the engine answers.',
      draw: Frames.page(r => ({ frame: r.frames.followed })),
      after: page => {
        page.documentElement.setAttribute('data-held', '');
        const first = page.querySelector('[data-slot="menu"] .choice-row, [data-slot="menu"] .zx-row');
        if (first) { RowStates.row(first, 'committed'); }
      } }];
  static variant(state: (rows: LookbookRowSet, variant?: string) => Partial<AppState>) {
    const draw = (dress: Dress) => (rows: LookbookRowSet, at: { variant?: string; told: () => void }) =>
      LookbookApp.of(state(rows, at.variant), dress, at.told).render();
    return { mono: draw('mono'), spec: draw('spec') };
  }
}
