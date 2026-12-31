import { Pressable } from '../reader/pressable';
import type { CSSProperties, ReactNode } from 'react';
import type { Frame } from '../../src/creation/protocol';
import type { Aspect } from '../../src/presentation/glance-types';
import type { Choice } from '../../src/presentation/choice-list';
import type { Leaf } from '../../src/presentation/fold';
import { PlaceQuestion, type PlaceAsked } from '../../src/frame/place-question';
import { Emphasis } from '../../src/presentation/emphasis';
import { Act } from '../reader/stage/act';
import { GlanceStage } from '../reader/stage/glance';
import { Folded } from '../reader/stage/folded-rail';
import { Stage } from '../reader/stage/stage';
import { StagesRail } from '../reader/stages-rail';
import { CreationCards } from '../reader/creation/creation-cards';
import { FigureMark } from '../../src/presentation/figure-mark';
import { Figures } from '../reader/creation/figures';
import { ZxPlay } from '../reader/spectrum/zx-play';
import { ZxRows } from '../reader/spectrum/zx-rows';
import { ZxScreen } from '../reader/spectrum/zx-screen';
import type { ReaderApp } from '../reader/reader-app';
import { LookbookApp, type LookbookRowSet } from './lookbook-app';
import { RowStates, type Specimen } from './specimen';

// The elements (OR-543's first part): each part of a page drawn by the game's own component from the lookbook's rows,
// in the smallest context its stylesheet reads (the painted page's world page; the Spectrum's screen), in each state.
// Nothing here draws anything of its own: a component, its props from the rows, and the page around it (only the
// containers its stylesheet reads: Elements.context, held by test/lookbook).
export class Elements {
  // The painted page's ground for an element: the world page its stylesheets read.
  static Mono({ children }: { children: ReactNode }) {
    return <article className="world-page scale-scene lookbook-element" id="page"><div className="do-col">
      <div className="do-list">{children}</div></div></article>;
  }
  // The Spectrum's: one screen's cells, at a desk's density.
  static Spec({ children }: { children: ReactNode }) {
    return <div className="zx-app" data-render="spectrum"><div className="zx lookbook-element" id="page"
      style={{ '--zx-font': '16px', '--zx-cell': '32px', position: 'relative' } as CSSProperties}>
      <div className="zx-box lookbook-box"><div className="zx-inner">{children}</div></div></div></div>;
  }
  // The classes of the containers the elements are drawn in, and nothing else of the lookbook's own.
  static readonly context = ['world-page', 'scale-scene', 'lookbook-element', 'do-col', 'do-list', 'zx-app', 'zx',
    'zx-box', 'lookbook-box', 'zx-inner', 'zx-rows', 'scene-rail', 'lookbook-rail', 'composed', 'lookbook-figures'];
  static app(frame: Frame): ReaderApp { return LookbookApp.of({ frame }, 'mono'); }
  // The four the engine leads with and Something else…, as the resting scene draws them.
  static four(frame: Frame): ReactNode {
    const app = Elements.app(frame);
    return <Elements.Mono><GlanceStage.Resting app={app} draw={Act.draw(app)} acts={frame.leaf.glance?.acts ?? []} />
    </Elements.Mono>;
  }
  static zxRows(frame: Frame, per = 4): ReactNode {
    const app = LookbookApp.of({ frame }, 'spec'), rows = ZxScreen.paged(ZxPlay.scene(app).rows, { per, page: 0 }).rows;
    return <Elements.Spec><ol className="zx-rows">{rows.map((row, i) => <li key={row.id}>
      <ZxRows.Row row={row} n={i + 1} lit={false} armed={false} onLight={Elements.still} /></li>)}</ol></Elements.Spec>;
  }
  private static still(): void { /* a specimen's row lights by its state, not the hand */ }
  // A leaf of the kept rows, as the engine would say it had it found these of what it stands for.
  private static bearing(leaf: Leaf, aspects: readonly Aspect[]): Leaf {
    const reach = Object.fromEntries(aspects.map(a => [a, 'now' as const]));
    return { ...leaf, witnesses: leaf.witnesses.slice(0, 1).map(w => ({ ...w, aspects, reach })) };
  }
  // The frame with its place's question changed so.
  private static asked(frame: Frame, change: (place: PlaceAsked) => Partial<PlaceAsked>): Frame {
    const place = frame.question!.place!;
    return { ...frame, question: { ...frame.question!, place: { ...place, ...change(place) } } };
  }
  // The rail the diamond reads, as the engine would say it had two of the lenses it folds each something behind it: the
  // first of these on the person lens's rows, the second on Look's, whose rows are then not among the four
  // (RailMarks.diamond, one tone to a lens).
  static railed(frame: Frame, [own, seen]: Aspect[]): Frame {
    const q = frame.question!, looks = Object.entries(q.marks!.lensed.things ?? {}), some = looks[0]![1][0]!;
    const things = Object.fromEntries(looks.map(([id]) => [id, seen ? [Elements.bearing(some, [seen])] : []]));
    return Elements.asked({ ...frame, question: { ...q, marks: { ...q.marks!, lensed: { ...q.marks!.lensed, things } } } },
      p => ({ rows: p.rows.filter(r => !things[r.id]), promoted: p.rows.filter(r => !things[r.id]).length,
        marks: { ...p.marks, [p.self!.id]: own ? [Elements.bearing(some, [own])] : [] } }));
  }
  // The row that turns to the rest alone, as the engine marks it by what is on the pages after (PlaceQuestion's held).
  static ahead(frame: Frame, aspects: Aspect[]): Frame {
    const some = Object.values(frame.question!.marks!.lensed.things ?? {})[0]![0]!, id = PlaceQuestion.more;
    return Elements.asked(frame, p => ({ rows: [], promoted: 0, controls: [{ id, label: 'Something else…', tone: 'way' }],
      groups: [], marks: { ...p.marks, [id]: aspects.length ? [Elements.bearing(some, aspects)] : [] } }));
  }
  // A row for each of the Atlas's tones, in its order: the place's own rows on a page after its four, each bearing one of
  // them. As many as there are tones, to be seen together: a page of play has four at most.
  static toned(frame: Frame): Frame {
    const aspects = Emphasis.order.filter(a => Emphasis.tones[a]);
    return Elements.asked(frame, p => {
      const rows = [...p.rows, ...p.others ?? []].slice(0, aspects.length) as Choice[], some = p.marks[rows[0]!.id]![0]!;
      return { rows, page: { ...p.page, at: 1 }, controls: [], groups: [], marks: { ...p.marks,
        ...Object.fromEntries(rows.map((r, i) => [r.id, [Elements.bearing(some, [aspects[i]!])]])) } };
    });
  }
  static readonly diamonds: Record<string, Aspect[]> = { empty: [], one: ['knowledge'], several: ['danger', 'knowledge'],
    companion: ['companionship', 'knowledge'] };
  static readonly all: Specimen[] = [
    { id: 'rows', kind: 'element', tier: 'atom', title: 'A menu row, in each state', variants: RowStates.all, height: 360,
      about: 'One indicator at the left in the tone of what it is (or the neutral line), its words neutral, a quiet line '
        + 'under them. Its states are the same in every row; its colour is its indicator\'s alone.',
      draw: { mono: r => Elements.four(r.frames.followed), spec: r => Elements.zxRows(r.frames.followed) },
      after: (page, v) => RowStates.set(page, v ?? 'rest') },
    { id: 'four', kind: 'element', tier: 'organism', title: 'The four', height: 360,
      about: 'At most four promoted acts, the engine\'s, and the place\'s other rows a page on: one menu, from one source.',
      draw: { mono: r => Elements.four(r.frames.scene), spec: r => Elements.zxRows(r.frames.scene) } },
    { id: 'tones', kind: 'element', tier: 'atom', title: 'A row in each tone', height: 360,
      about: 'The Atlas\'s tones, one to a row, in their order: the first an act bears is its indicator\'s colour. All of '
        + 'them together to be told apart; a page of play has four rows at most.',
      draw: { mono: r => Elements.four(Elements.toned(r.frames.followed)),
        spec: r => Elements.zxRows(Elements.toned(r.frames.followed), 9) } },
    { id: 'diamond', kind: 'element', tier: 'organism', title: 'The diamond', height: 220,
      variants: [{ id: 'empty', title: 'Empty' }, { id: 'one', title: 'One tone' }, { id: 'several', title: 'Several' },
        { id: 'companion', title: 'With a companion' }],
      about: 'The folded lenses behind one faceted diamond: filled, still, with the colours of the opportunities they '
        + 'hold (one tone, or a restrained OKLab gradient), dim with none; a companion its icon, never a colour. The '
        + 'Spectrum has no diamond: what they hold is the colour of the row that says there is something else.',
      draw: { mono: (r, { variant }) => Elements.diamond(r, variant ?? 'empty'),
        spec: (r, { variant }) => Elements.zxRows(Elements.ahead(r.frames.scene, Elements.diamonds[variant ?? 'empty']!)) } },
    { id: 'place-mark', kind: 'element', tier: 'atom', title: 'A place-mark', height: 90,
      variants: [{ id: 'scene', title: 'At rest' }, { id: 'followed', title: 'Its aim followed' }],
      about: 'For a physical place alone: the action row\'s indicator turned on its side, before the place\'s name, with '
        + 'the Atlas colours of what the place holds; neutral where none. Never for a step, a phase or a page.',
      draw: { mono: (r, { variant }) => Elements.placeMark(variant === 'followed' ? r.frames.followed : r.frames.scene) },
      apart: { spec: 'The Spectrum names the place in its status line, with no mark.' } },
    { id: 'stages', kind: 'element', tier: 'organism', title: 'The stages rail', height: 120,
      about: 'The stages of a long act (the making of a life), apart from the menu: a dot a step, filled where done, '
        + 'largest where the act stands; a done stage reached back to by a press. Never the place-mark\'s dash.',
      draw: { mono: r => Elements.stages(r) },
      apart: { spec: 'The Spectrum says the step in its status line ("Step 3 of 5"), with no rail.' } },
    { id: 'cards', kind: 'element', tier: 'organism', title: 'A creation card', height: 220,
      about: 'A choice of the making drawn as a card: its emblem, its name, its line; a press opens its page in the book, '
        + 'a hold takes it where the engine holds the choice. (No step presents cards today: drawn with the callings.)',
      draw: { mono: r => Elements.cards(r) },
      apart: { spec: 'The Spectrum takes every choice of the making as a row.' } },
    { id: 'figures', kind: 'element', tier: 'atom', title: 'A calling\'s figure', height: 200,
      about: 'A calling\'s small figure as the engine names it, in the ink it is given, at icon scale: 32 and 64 pixels, '
        + 'never larger than its cell.',
      draw: { mono: r => Elements.figures(r) },
      apart: { spec: 'The Spectrum draws no figure: the calling is its name.' } },
    { id: 'pressable', kind: 'element', tier: 'atom', title: 'What is pressed and is no row', height: 150,
      variants: [{ id: 'rest', title: 'At rest' }, { id: 'pressed', title: 'Pressed' }, { id: 'shut', title: 'Shut' }],
      about: 'A rail\'s round mark and a quiet word, each drawn by the one atom (Pressable): the mark a glyph in a '
        + 'circle of 44 pixels, lit where it is pressed or open; the word in the meta type, gold under the hand. The '
        + 'Spectrum\'s marks are its own: a cell of the machine\'s graphics, or a word in its capitals.',
      draw: { mono: (_, { variant }) => Elements.pressed(variant ?? 'rest'),
        spec: (_, { variant }) => Elements.zxPressed(variant ?? 'rest') } }];
  static diamond(r: LookbookRowSet, variant: string): ReactNode {
    const app = Elements.app(Elements.railed(r.frames.scene, Elements.diamonds[variant] ?? []));
    return <Elements.Mono><div className="scene-rail lookbook-rail"><Folded.Mark app={app} open={false} /></div>
    </Elements.Mono>;
  }
  static pressed(variant: string): ReactNode {
    const state = { pressed: { 'aria-pressed': true, className: 'pressed' }, shut: { disabled: true } }[variant] ?? {};
    return <Elements.Mono><div className="scene-rail lookbook-rail"><Pressable.View form="mark" glyph="someone"
      aria-label="Someone here" {...state} /></div>
    <Pressable.View form="word" {...state}>What has happened</Pressable.View></Elements.Mono>;
  }
  // The Spectrum's own, which no atom of the painted page draws: a mark a cell of its graphics, and a mark of words.
  static zxPressed(variant: string): ReactNode {
    const rail = [{ id: 'the_book', glyph: 'the_book', label: 'The book', on: variant === 'pressed', go: Elements.still },
      { id: 'options', label: 'Options', go: Elements.still }];
    return <ZxScreen.View parts={{ kind: 'page', id: `pressable:${variant}`, lines: [], rows: [], rail }} />;
  }
  static placeMark(frame: Frame): ReactNode {
    return <Elements.Mono><Stage.When frame={frame} app={Elements.app(frame)} /></Elements.Mono>;
  }
  static stages(r: LookbookRowSet): ReactNode {
    return <div className="composed lookbook-element"><StagesRail.View stages={r.making.steps.calling.stages}
      label="The making's stages" go={Elements.still} /></div>;
  }
  static calling(r: LookbookRowSet) {
    const s = r.making.steps.calling;
    return s.steps.find(x => x.id === 'calling')?.cards ?? [];
  }
  static cards(r: LookbookRowSet): ReactNode {
    const cards = Elements.calling(r);
    return <div className="composed lookbook-element"><CreationCards.View cards={cards} lit={cards[0]?.id ?? ''}
      consider={Elements.still} open={Elements.still} choose={Elements.still} /></div>;
  }
  // The callings' figures at the design system's three sizes (FigureMark, OR-2512), each a whole fraction of the cell.
  static figures(r: LookbookRowSet): ReactNode {
    const shown = Elements.calling(r).filter(c => c.figure);
    return <div className="composed lookbook-element lookbook-figures">{(['tiny', 'icon', 'whole'] as const).map(size =>
      <p key={size}>{shown.map(c => <Figures.View key={c.id} figure={c.figure!} size={size} label={c.name} />)}
        <small>{FigureMark.px[size]} px</small></p>)}</div>;
  }
}
