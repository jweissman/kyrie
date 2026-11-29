import type { ReaderApp } from '../reader-app';
import { PrologueStage } from '../stage/prologue-stage';
import { Shell } from '../shell';
import type { ZxLine, ZxParts } from './zx-screen';
import type { ZxRow } from './zx-rows';
import { ZxPages } from './zx-pages';
import { ZxPainting } from './zx-painting';

// A new game's opening in the Spectrum's page template (OR-2222): the way in's painting, filtered; the chapter at the
// head; one paragraph at a time, the engine's one way on as its one row (Told.on); whoever is met on the road, their
// likeness filtered, and the answers as rows; what came of the answer, the first goal and the way on. Which page of
// the opening is up, and its rows, are the engine's question (Question.opening, OR-2412), each row sent as its command
// by the page's own ways (PrologueStage: its hold before a beat is gone on from, its going on into the place).
export class ZxOpening {
  static parts(app: ReaderApp): ZxParts {
    const s = app.state, { told, page, rows } = PrologueStage.asked(app)!, plate = Shell.plate(app);
    const picture = plate ? { picture: { src: Shell.url(plate) } } : {};
    const on: ZxRow = { id: 'on', label: ZxPages.plain(told.on.label), go: () => page.kind === 'beat' && !page.last
      ? PrologueStage.next(app) : PrologueStage.done(app) };
    const base = { kind: 'page' as const, head: [ZxPages.plain(told.title)], back: () => PrologueStage.done(app) };
    if (page.kind === 'beat') {
      return { ...base, ...picture, id: `opening:${page.at}`, rows: [on], lit: 0,
        lines: [{ text: ZxPages.plain(told.beats[page.at] ?? '') }, ...page.last ? ZxOpening.aim(app) : []] };
    }
    if (page.kind === 'meeting') {
      const met = told.meeting!, face = met.portrait;
      return { ...base, id: 'opening:meeting', title: ZxPages.plain(met.name), lines: [{ text: ZxPages.plain(met.text) }],
        ...face ? { picture: ZxPainting.sitter(face.src, face) } : picture,
        rows: rows.map(c => ({ id: c.command!, label: ZxPages.plain(c.label), go: () => PrologueStage.answer(app, c) })) };
    }
    const exchange = s.pending ? undefined : s.frame?.leaf.exchange, lines = exchange?.lines ?? [];
    const telling = lines.some(l => l.kind === 'telling' || l.kind === 'speech');
    const said = lines.filter(l => l.kind !== 'roll' && !(telling && l.kind === 'change'));
    return { ...base, ...picture, id: 'opening:after', rows: s.pending ? [] : [on], lit: 0,
      ...s.pending ? { busy: ZxPages.plain(s.pending.said) } : {},
      lines: [...said.map(l => ({ text: ZxPages.plain(l.text), kind: l.kind })), ...s.pending ? [] : ZxOpening.aim(app)] };
  }
  // The first goal, plainly, once.
  private static aim(app: ReaderApp): ZxLine[] {
    const aim = app.state.frame?.screen.objectives[0] ?? PrologueStage.asked(app)?.told.aim;
    return aim ? [{ text: `Your first goal: ${ZxPages.plain(aim)}`, kind: 'goal' }] : [];
  }
}
