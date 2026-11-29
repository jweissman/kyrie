import { useState } from 'react';
import type { ReaderApp } from '../reader-app';
import type { CreationStep } from '../../../src/creation/creation-flow';
import { ZxScreen, type ZxParts } from './zx-screen';
import type { ZxRow } from './zx-rows';
import { ZxPages } from './zx-pages';
import { ZxCards } from './zx-cards';

// Making a life in the Spectrum's page template (OR-2222): the engine's step (CreationFlow, as EngineCreation holds
// it), its question, its cards as rows four at a time (three and More… where there are more, as the painted page folds
// them), each taken as the step says (a hold where it is consequential: read at the first press, taken at the second or
// a hold), what the lit card is said under them. A step that draws a name has its line to write one in under the rows.
// Back is Escape; setting out at once is a row of its own, last. Creation's instruments (the sky's wheel of signs, the
// people's cards and their book, the entry beside the question) are not drawn: the Spectrum reads the same cards as
// rows (OR-2412, a separation finding: what the instruments add is the page's, not the step's).
export class ZxCreation {
  static readonly per = 4;
  static View({ app }: { app: ReaderApp }) {
    const s = app.state, at = s.creation?.at ?? 'go', [more, turn] = useState({ at: '', page: 0 });
    const page = more.at === at ? more.page : 0;
    const step = app.opening.steps().find(x => x.id === at);
    const parts = step ? ZxCreation.step(app, step, { page, turn: () => turn({ at, page: page + 1 }) })
      : ZxCreation.go(app);
    return <ZxScreen.View parts={parts} />;
  }
  static step(app: ReaderApp, step: CreationStep, paging: { page: number; turn: () => void }): ZxParts {
    // Every step folds four at a time, the sky's twelve too (all is the painted instrument's, which shows them at once).
    const cards = step.cards, folds = cards.length > ZxCreation.per, per = folds ? ZxCreation.per - 1 : cards.length;
    const pages = Math.max(1, Math.ceil(cards.length / Math.max(1, per)));
    const at = cards.findIndex(c => c.id === step.chosen), from = at >= per && folds ? Math.floor(at / per) : 0;
    const n = (paging.page + from) % pages, shown = folds ? cards.slice(n * per, n * per + per) : cards;
    const rows: ZxRow[] = shown.map(c => ({ id: c.id, label: ZxPages.plain(c.name),
      ...c.aside ? { say: ZxPages.plain(`${c.name}: ${c.aside}. ${c.say ?? c.line ?? ''}`) }
        : c.say ?? c.line ? { say: ZxPages.plain(c.say ?? c.line ?? '') } : {},
      ...c.shut ? { shut: c.shut } : {}, ...step.press ? { press: step.press } : {},
      chosen: step.chosen === c.id || !!step.picked?.includes(c.id), go: () => ZxCreation.choose(app, step, c.id) }));
    if (folds) { rows.push({ id: 'more', label: `More… (${n + 1} of ${pages})`, go: paging.turn }); }
    if (step.roll !== undefined) { rows.push({ id: 'roll', label: step.again ?? 'Other names…', go: () => app.opening.roll() }); }
    rows.push({ id: 'set-out-now', label: 'Set out now', say: 'Set out at once, the rest as it stands.', go: app.opening.begin });
    const place = step.place ? [`Step ${step.place.at} of ${step.place.of}`] : [];
    return { kind: 'page', id: `create:${step.id}:${n}`, head: place, title: ZxPages.plain(step.ask), rows,
      lines: step.how ? [{ text: ZxPages.plain(step.how), kind: 'how' }] : [],
      lit: Math.max(0, shown.findIndex(c => c.id === step.chosen)), busy: app.state.waiting ? ' ' : undefined,
      back: app.state.creation?.back ? () => app.opening.move('back') : app.opening.title,
      ...step.write !== undefined ? { under: <ZxCreation.Name app={app} placeholder={step.write} />,
        ...ZxCreation.face(app) } : {},
      // A step of cards with faces (the black cards: the arcana) draws them over the rows (ZxCards.Faces).
      ...step.id === 'card' ? { body: <ZxCards.Faces step={step} /> } : {} };
  }
  // A card taken: at a step of many, each one taken or let go and the last going on; a name drawn borne as drawn.
  static choose(app: ReaderApp, step: CreationStep, id: string) {
    if (app.state.waiting) { return; }
    if (step.many && id !== step.cards.at(-1)?.id) { app.opening.choose(step.id, id); return; }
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
    return face ? { picture: { src: face.medium, focus: Math.round((face.at?.[1] ?? 0.3) * 100) } } : {};
  }
  // Setting out: the life in a few sentences, the row that sets out, and each step's choice a row back to it.
  static go(app: ReaderApp): ZxParts {
    const name = app.state.party[0]?.name ?? '', country = app.state.setting?.title ?? 'the country';
    const review = app.state.creation?.review ?? [];
    const rows: ZxRow[] = [{ id: 'set-out', label: `Set out into ${ZxPages.plain(country)}`, go: app.opening.begin },
      ...review.map(r => ({ id: `review-${r.step}`, label: `${r.head}: ${ZxPages.plain(r.name)}`,
        go: () => app.opening.to(r.step) }))];
    return { kind: 'page', id: 'create:go', title: ZxPages.plain(name), rows, lit: 0, ...ZxCreation.face(app),
      lines: [{ text: ZxPages.plain((app.state.creation?.life ?? []).join(' ')) }],
      ...app.state.creation?.back ? { back: () => app.opening.move('back') } : {} };
  }
}
