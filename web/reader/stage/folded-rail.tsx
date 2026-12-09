import type { CSSProperties } from 'react';
import type { ReaderApp } from '../reader-app';
import type { Attested } from '../../../src/presentation/attest';
import { Surfaces } from '../../../src/presentation/surfaces';
import { Glyphs } from '../creation/glyphs';
import { Guidance } from '../guidance';
import { SecondLook } from './second-look';
import { Fold } from '../../../src/presentation/fold';
import { RailMarks } from '../../../src/frame/rail-marks';

// The lenses folded behind one faceted diamond (OR-1084, the owner, 26 November: "fade the lenses rail in the resting
// scene, or at least let it be folded into a single icon"), always there (the owner, 27 November, late, OR-1880: "if
// there is nothing to emphasize it is just dim"). Whether the lenses stand unfolded beside it is the engine's
// (Rail.unfolded: after act I, or while one of them holds something); a press, Enter on it or F folds or unfolds them
// here, a lens opened keeps them so, and the engine's word holds again at a new place.
// The diamond glitters with what the folded lenses hold (the owner: the one designed element coloured so, the colour
// grammar's exception, AGENTS.md): its cut filled, still, with the Atlas colour of each opportunity their rows bear,
// as the engine says it (Rail.diamond, from the lenses' own rows: Lensed.aspects), never a list of the page's own: one
// colour for one, a restrained OKLab gradient across several, dim where there are none. Nothing in it moves or flashes.
export class Folded {
  // Unfolded: as the engine says, unless folded here; taken up here; or a lens of it open (the compass's Go is none).
  static open(app: ReaderApp): boolean {
    const s = app.state, here = s.frame?.screen.place.id, rail = s.frame?.leaf.glance?.rail;
    if (!Folded.holds(app)) { return false; }
    return (!!rail?.unfolded && s.folded !== here) || s.rail === here || (!!s.exploring && s.exploring !== 'go')
      || !!s.talking;
  }
  // A press on the diamond: the lenses folded or unfolded where it holds any; and, to a finger, its why opened or
  // closed at the menu's foot where it has one.
  static tapped(app: ReaderApp, why: boolean) {
    if (why && SecondLook.touching()) {
      SecondLook.looks.toggle(SecondLook.rail, app.state.frame, SecondLook.railWhy(app));
    }
    Folded.toggle(app);
  }
  static toggle(app: ReaderApp) {
    const s = app.state, here = s.frame?.screen.place.id;
    if (!Folded.holds(app)) { return; }
    app.setState(Folded.open(app) ? { rail: undefined, folded: here, exploring: undefined, talking: false }
      : { rail: here, folded: undefined });
  }
  // Whether the diamond stands, with the lenses folded behind it: wherever the rail offers two lenses or more, the
  // person lens among them (RailMarks.gathered, OR-8296: the diamond had been drawn only where a lens added a row to
  // the menu, OR-2108, which under compactification almost none did, so that it was never drawn).
  static holds(app: ReaderApp): boolean { return RailMarks.of(app.state.frame).gathered; }
  static mapped(app: ReaderApp): boolean {
    return !!app.state.frame?.screen.surfaces?.includes('the_map') && !app.state.frame?.leaf.glance?.enclosed;
  }
  // What the diamond holds, as the engine says it (Surfaces.diamond), the aim's gold only where the way is shown; and
  // what the person lens's page holds out of view, its leaves folded as its own mark folds them.
  static held(app: ReaderApp) {
    const shown = Guidance.shown(app), held = Surfaces.diamond(app.state.frame?.leaf.glance?.rail, shown);
    const own = RailMarks.of(app.state.frame).marks.flatMap(m => m.kind === 'lens' && m.leaves
      ? Fold.mark(m.leaves, shown) ?? [] : []);
    return { ...held, tones: [...new Set([...held.tones, ...own.flatMap(m => m.tone ?? [])])],
      words: [...new Set([...held.words, ...own.flatMap(m => m.words || [])])],
      companion: held.companion || own.some(m => !!m.companion) };
  }
  // Its fill: none (dim), one tone, or a restrained OKLab gradient across several, in the precedence they come in.
  static fill(tones: readonly string[]): string | undefined { return Folded.gradient([...tones]); }
  // A place-mark's fill, by the same rule, from its own leaves' marks (see PlaceMark).
  static glint(held: Attested[]): string | undefined {
    return Folded.gradient(held.flatMap(m => m.tone ?? []));
  }
  private static gradient(all: string[]): string | undefined {
    const tones = [...new Set(all)];
    if (tones.length < 2) { return tones[0] && `var(--tone-${tones[0]})`; }
    return `linear-gradient(135deg in oklab, ${tones.map(t => `var(--tone-${t})`).join(', ')})`;
  }
  // Drawn only where it holds (Folded.holds); lit, and given to a hover, only where a pip is in it (OR-2108).
  static Mark({ app, open }: { app: ReaderApp; open: boolean }) {
    const held = Folded.held(app), glint = Folded.fill(held.tones);
    if (!Folded.holds(app)) { return null; }
    const said = `The lenses${held.words.length ? `: ${held.words.join('; ')}` : ''}`;
    // Why it holds each colour it does, in the grounds' words (Rail.why, OR-2223), on a second look at it: its title to
    // a hand that hovers, and to a finger's tap, at the menu's foot, as a row's is (SecondLook, OR-2270).
    const why = SecondLook.railWhy(app);
    return <button type="button" className={`rail-mark lenses-mark${glint || held.companion ? ' glinting' : ' dim'}`}
      data-action="lenses" aria-expanded={open} aria-controls="lenses-fold" aria-label={said}
      {...why.length ? { title: why.join('\n'), 'data-look-for': SecondLook.rail } : {}}
      onClick={() => Folded.tapped(app, why.length > 0)}>
      <i className="glint" aria-hidden="true" style={glint ? { '--glint': glint } as CSSProperties : undefined} />
      <svg className="rail-glyph facets" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <path d={Folded.cut} vectorEffect="non-scaling-stroke" /></svg>
      {/* Someone who might join is an icon, never a colour (TP-03): carried as Go's mark carries it. */}
      {held.companion && <Glyphs.View id="companion" className="pip-icon companion" />}
    </button>;
  }
  // The diamond's cut, in the emblems' 48 units: its girdle, table and facets.
  static readonly cut = 'M16 9H32L40 19L24 40L8 19ZM8 19H40M20 19L24 9L28 19M20 19L24 40M28 19L24 40';
}
