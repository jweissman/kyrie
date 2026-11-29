import type { CSSProperties, ReactNode } from 'react';
import type { Frame } from '../../src/creation/protocol';
import type { Aspect } from '../../src/presentation/glance-types';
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
import { ZxGrids } from '../reader/spectrum/zx-grid';
import type { ReaderApp } from '../reader/reader-app';
import { LookbookApp, type LookbookRowSet } from './lookbook-app';
import { RowStates, type Specimen } from './specimen';

// The elements (OR-543's first part): each part of a page drawn by the game's own component from the lookbook's rows,
// in the smallest context its stylesheet reads (the painted page's world page; the Spectrum's screen), in each state.
// Nothing here draws anything of its own: a component, its props from the rows, and the page around it (only the
// containers its stylesheet reads: Elements.context, held by test/small/lookbook).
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
  // The Spectrum's rows as its screen draws them: the engine's page as it is (the place's question, paged by the
  // engine), never paged again (it had drawn More… where the engine said Something else…: OR-3059's census).
  static zxRows(frame: Frame): ReactNode {
    const app = LookbookApp.of({ frame }, 'spec'), parts = ZxPlay.scene(app);
    const rows = ZxScreen.paged(parts.rows, { per: ZxScreen.per(parts, ZxGrids.of(1280, 800, 1)), page: 0 }).rows;
    return <Elements.Spec><ol className="zx-rows">{rows.map((row, i) => <li key={row.id}>
      <ZxRows.Row row={row} n={i + 1} lit={false} armed={false} onLight={Elements.still} /></li>)}</ol></Elements.Spec>;
  }
  private static still(): void { /* a specimen's row lights by its state, not the hand */ }
  // The rail the diamond reads, as the engine would say it holding these.
  static railed(frame: Frame, diamond: Aspect[]): Frame {
    const g = frame.leaf.glance!;
    return { ...frame, leaf: { ...frame.leaf, glance: { ...g, rail: { ...g.rail!, diamond, drawn: true } } } };
  }
  static readonly diamonds: Record<string, Aspect[]> = { empty: [], one: ['knowledge'],
    several: ['knowledge', 'danger', 'payoff'], companion: ['companionship', 'knowledge'] };
  static readonly all: Specimen[] = [
    { id: 'rows', kind: 'element', title: 'A menu row, in each state', variants: RowStates.all, height: 360,
      about: 'One indicator at the left in the tone of what it is (or the neutral line), its words neutral, a quiet line '
        + 'under them. Its states are the same in every row; its colour is its indicator\'s alone.',
      draw: { mono: r => Elements.four(r.frames.followed), spec: r => Elements.zxRows(r.frames.followed) },
      after: (page, v) => RowStates.set(page, v ?? 'rest') },
    { id: 'four', kind: 'element', title: 'The four', height: 360,
      about: 'At most four promoted acts, the engine\'s, and the place\'s other rows a page on: one menu, from one source.',
      draw: { mono: r => Elements.four(r.frames.scene), spec: r => Elements.zxRows(r.frames.scene) } },
    { id: 'diamond', kind: 'element', title: 'The diamond', height: 220,
      variants: [{ id: 'empty', title: 'Empty' }, { id: 'one', title: 'One tone' }, { id: 'several', title: 'Several' },
        { id: 'companion', title: 'With a companion' }],
      about: 'The folded lenses behind one faceted diamond: filled, still, with the colours of the opportunities they '
        + 'hold (one tone, or a restrained OKLab gradient), dim with none; a companion its icon, never a colour.',
      draw: { mono: (r, { variant }) => Elements.diamond(r, variant ?? 'empty'),
        spec: (r, { variant }) => Elements.zxDiamond(r, variant ?? 'empty') } },
    { id: 'place-mark', kind: 'element', title: 'A place-mark', height: 90,
      variants: [{ id: 'scene', title: 'At rest' }, { id: 'followed', title: 'Its aim followed' }],
      about: 'For a physical place alone: the action row\'s indicator turned on its side, before the place\'s name, with '
        + 'the Atlas colours of what the place holds; neutral where none. Never for a step, a phase or a page.',
      draw: { mono: (r, { variant }) => Elements.placeMark(variant === 'followed' ? r.frames.followed : r.frames.scene) },
      apart: { spec: 'The Spectrum names the place in its status line, with no mark.' } },
    { id: 'stages', kind: 'element', title: 'The stages rail', height: 120,
      about: 'The stages of a long act (the making of a life), apart from the menu: a dot a step, filled where done, '
        + 'largest where the act stands; a done stage reached back to by a press. Never the place-mark\'s dash.',
      draw: { mono: r => Elements.stages(r) },
      apart: { spec: 'The Spectrum says the step in its status line ("Step 3 of 5"), with no rail.' } },
    { id: 'cards', kind: 'element', title: 'A creation card', height: 220,
      about: 'A choice of the making drawn as a card: its emblem, its name, its line; a press opens its page in the book, '
        + 'a hold takes it where the engine holds the choice. (No step presents cards today: drawn with the callings.)',
      draw: { mono: r => Elements.cards(r) },
      apart: { spec: 'The Spectrum takes every choice of the making as a row.' } },
    { id: 'figures', kind: 'element', title: 'A calling\'s figure', height: 200,
      about: 'A calling\'s small figure as the engine names it, in the ink it is given, at icon scale: 32 and 64 pixels, '
        + 'never larger than its cell.',
      draw: { mono: r => Elements.figures(r), spec: r => Elements.zxFigures(r) } }];
  static diamond(r: LookbookRowSet, variant: string): ReactNode {
    const app = Elements.app(Elements.railed(r.frames.scene, Elements.diamonds[variant] ?? []));
    return <Elements.Mono><div className="scene-rail lookbook-rail"><Folded.Mark app={app} open={false} /></div>
    </Elements.Mono>;
  }
  static zxDiamond(r: LookbookRowSet, variant: string): ReactNode {
    const app = LookbookApp.of({ frame: Elements.railed(r.frames.scene, Elements.diamonds[variant] ?? []) }, 'spec');
    return <ZxScreen.View parts={{ kind: 'page', id: `diamond:${variant}`, lines: [], rows: [],
      diamond: ZxPlay.head(app, app.state.frame!).diamond }} />;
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
  // The Spectrum's: each calling a row with its figure two cells square, in its two colours (ZxSprite, OR-3055).
  static zxFigures(r: LookbookRowSet): ReactNode {
    const shown = Elements.calling(r).filter(c => c.figure);
    return <Elements.Spec><ol className="zx-rows">{shown.map((c, i) => <li key={c.id}><ZxRows.Row n={i + 1} lit={i === 0}
      armed={false} onLight={Elements.still} row={{ id: c.id, label: c.name, figure: c.figure!, go: Elements.still }} />
    </li>)}</ol></Elements.Spec>;
  }
  // The callings' figures at the design system's three sizes (FigureMark, OR-2512), each a whole fraction of the cell.
  static figures(r: LookbookRowSet): ReactNode {
    const shown = Elements.calling(r).filter(c => c.figure);
    return <div className="composed lookbook-element lookbook-figures">{(['tiny', 'icon', 'whole'] as const).map(size =>
      <p key={size}>{shown.map(c => <Figures.View key={c.id} figure={c.figure!} size={size} label={c.name} />)}
        <small>{FigureMark.px[size]} px</small></p>)}</div>;
  }
}
