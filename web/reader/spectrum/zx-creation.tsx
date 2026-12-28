import { useEffect } from 'react';
import type { ReaderApp } from '../reader-app';
import type { CreationStep } from '../../../src/creation/creation-flow';
import type { PageHints } from '../../../src/creation/opening-pages';
import { PressGuard } from '../press-guard';
import { ZxScreen, type ZxMark, type ZxParts } from './zx-screen';
import type { ZxRow } from './zx-rows';
import { ZxPages } from './zx-pages';
import { ZxCards } from './zx-cards';
import { ZxPainting } from './zx-painting';
import { FigureMark } from '../../../src/presentation/figure-mark';

// Making a life in the Spectrum's page template (OR-2222): the engine's step (CreationFlow, as EngineCreation holds
// it), its question, its cards as rows the engine's page at a time (CreationPages, OR-2411: three and More… where
// there are more, the engine turning the page), each taken as the step says (a hold where it is consequential: read at
// the first press, taken at the second or a hold), what the lit card is said under them. A step that draws a name has
// its line to write one in under the rows. Setting out at once and Back, the engine's ways out, and a hand of names
// dealt again are the console line's marks (OR-8548: no page over four rows; the painted page draws them as marks
// beside its cards too), Back Escape as well. Creation's instruments (the sky's wheel of signs, the
// people's cards and their book, the entry beside the question) are not drawn: the Spectrum reads the same cards as
// rows (OR-2412, a separation finding: what the instruments add is the page's, not the step's).
export class ZxCreation {
  static View({ app }: { app: ReaderApp }) {
    const at = app.state.creation?.at ?? 'go', step = app.opening.steps().find(x => x.id === at);
    // Each step a screen of its own, as the painted making has it: a finger's second tap takes a choice as it is let go,
    // and its click, which comes after, had pressed the row that came under it ("More…", the perks turned unasked).
    useEffect(() => { PressGuard.changed(); }, [at]);
    return <ZxScreen.View parts={step ? ZxCreation.step(app, step) : ZxCreation.go(app)} />;
  }
  static step(app: ReaderApp, step: CreationStep): ZxParts {
    // Every step a page at a time as the engine pages it, the sky's twelve too (all is the painted instrument's, which
    // shows them at once).
    const page = step.page, ids = new Set(page?.shown ?? step.cards.map(c => c.id)), n = page?.at ?? 0;
    const shown = step.cards.filter(c => ids.has(c.id));
    const rows: ZxRow[] = shown.map(c => ({ id: c.id, label: ZxPages.plain(c.name),
      ...c.aside && !c.face ? { say: ZxPages.plain(`${c.name}: ${c.whole ? '' : `${c.aside}. `}${c.say ?? c.line ?? ''}`) }
        : c.say ?? c.line ? { say: ZxPages.plain(c.say ?? c.line ?? '') } : {},
      ...c.shut ? { shut: c.shut } : {}, ...step.press && !c.face?.down ? { press: step.press } : {},
      ...c.figure && FigureMark.square(c.figure) ? { figure: c.figure } : {},
      chosen: step.chosen === c.id, go: () => ZxCreation.choose(app, step, c.id) }));
    if (page?.more) { rows.push({ id: 'more', label: `${page.more.label} (${page.more.aside})`, go: () => app.opening.turn() }); }
    const place = step.place ? [`Step ${step.place.at} of ${step.place.of}`] : [];
    // The engine's page of the step (CreationPages): drawn as it is, never paged again by the frame (OR-2542, OR-2844).
    return { kind: 'page', id: `create:${step.id}:${n}`, head: place, title: ZxPages.plain(step.ask), rows, paged: true,
      ...ZxCreation.behind(step.hints),
      rail: [...step.roll !== undefined ? [{ id: 'roll', label: step.again ?? 'Other names…', glyph: 'die',
        go: () => app.opening.roll() }] : [], ...ZxCreation.edges(app, step.edges)],
      lines: step.how ? [{ text: ZxPages.plain(step.how), kind: 'how' }] : [],
      lit: Math.max(0, shown.findIndex(c => c.id === step.chosen)), busy: app.state.waiting ? ' ' : undefined,
      back: app.state.creation?.back ? () => app.opening.move('back') : app.opening.title,
      ...step.write !== undefined ? { under: <ZxCreation.Name app={app} placeholder={step.write} />,
        ...ZxCreation.face(app) } : {},
      // The draw (CardDraw) lays the cards dealt over the rows (ZxCards.Faces).
      ...step.present === 'draw' ? { body: <ZxCards.Faces step={step} /> } : {} };
  }
  // The engine's ways out where the making stands (CreationPages.edges, OR-2411), each a mark by its act: setting out
  // at once, and Back, last, past the first step (the owner, 30 November: "Creation has no Back button"; Escape alone
  // had been it). Another country is the title's to offer, not the first step's.
  static edges(app: ReaderApp, edges: CreationStep['edges'] = []): ZxMark[] {
    return [...edges.filter(x => x.act === 'set-out'), ...edges.filter(x => x.act === 'back')]
      .map(e => ({ id: e.id, label: e.label, ...e.say ? { said: `${e.label}: ${e.say}` } : {}, go: () => app.opening.edge(e.act) }));
  }
  // A card taken; a name drawn borne as drawn.
  static choose(app: ReaderApp, step: CreationStep, id: string) {
    if (app.state.waiting) { return; }
    // A card of the draw face down is turned over at a press (CardDraw); turned, it is taken as the step says.
    if (step.cards.find(c => c.id === id)?.face?.down) { app.opening.face(id); return; }
    if (step.write !== undefined) { app.opening.drawn(id); } else { app.opening.choose(step.id, id); }
  }
  // A name of one's own, written in place: Enter goes on with it.
  static Name({ app, placeholder }: { app: ReaderApp; placeholder: string }) {
    return <label className="zx-input"><span aria-hidden="true">{'> '}</span>
      <input data-field="name" placeholder={placeholder} maxLength={40} autoComplete="off" spellCheck={false}
        onKeyDown={e => { if (e.key === 'Enter' && e.currentTarget.value.trim()) { e.preventDefault(); app.opening.move('onward'); } }}
        onChange={e => app.opening.edit(0, 'name', e.currentTarget.value)} /></label>;
  }
  // The life's portrait behind its name and its setting out, as the painted page has it in the corner (Signature):
  // the engine's (CreationPortrait.face), through the Spectrum's filter, held at the face.
  static face(app: ReaderApp): Pick<ZxParts, 'picture'> {
    const face = app.state.creation?.portrait.face;
    return face ? { picture: ZxPainting.faced(face) } : {};
  }
  // Setting out: the life in a few sentences, the row that sets out, and each step's choice a row back to it.
  static go(app: ReaderApp): ZxParts {
    const name = app.state.party[0]?.name ?? '', country = app.state.setting?.title ?? 'the country';
    const { review = [], learn, another } = app.state.creation ?? {};
    const rows: ZxRow[] = [{ id: 'set-out', label: `Set out into ${ZxPages.plain(country)}`, go: app.opening.begin },
      ...learn ? [{ id: 'learn', label: learn.label, go: () => app.opening.to('learn') }] : [],
      ...another ? [{ id: 'another', label: another.label, go: app.opening.faced }] : [],
      ...review.map(r => ({ id: `review-${r.step}`, label: `${r.head}: ${ZxPages.plain(r.name)}`,
        go: () => app.opening.to(r.step) }))];
    return { kind: 'page', id: 'create:go', title: ZxPages.plain(name), rows, lit: 0, ...ZxCreation.face(app),
      ...ZxCreation.behind(app.state.creation?.hints),
      rail: ZxCreation.edges(app, app.state.creation?.edges), lines: [{ text: ZxPages.plain((app.state.creation?.life ?? []).join(' ')) }],
      ...app.state.creation?.back ? { back: () => app.opening.move('back') } : {} };
  }
  // What the engine hints stands behind a page of the making (PageHints): its curtain, and its embers as stars.
  static behind(hints?: PageHints): Pick<ZxParts, 'backdrop' | 'sparks'> {
    return { ...hints?.backdrop ? { backdrop: hints.backdrop } : {}, ...hints?.sparks ? { sparks: hints.sparks } : {} };
  }
}
