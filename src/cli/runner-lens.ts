import type { Lens } from '../presentation/glance-types';
import type { Choice } from '../presentation/choice-list';
import { LensQuestion, type LensAsked, type LensLevel } from '../frame/lens-question';
import { Typography } from '../presentation/typography';
import type { Offered, Said } from './runner';

// A lens as the runner offers it (OR-8960; AGENTS.md, one projection): the page of the engine's question of the lens
// (LensQuestion, Question.lenses), as the page plays it, never every act of the lens flat. Its rows the page's, in its
// order, at most four: each act as the runner offers that act (RunnerOffer.lensed, by its id or its command), and a
// row that turns the lens (a thing gathered by focus, More…, Leave it for now) by the page it turns to (Offered.turns:
// taken, the lens is looked through again at that page; no time). The rest the lens's other acts, as before.
export class RunnerLens {
  static paged(offer: Said['offer'], asked: LensAsked | undefined, lens: Lens, key?: string):
    { offer: Said['offer']; level?: LensLevel } {
    const level = LensQuestion.shown(asked, key);
    if (!level) { return { offer }; }
    const every = [...offer.primary, ...offer.rest];
    const primary = level.rows.map(r => {
      const to = level.to[r.id];
      return to ? RunnerLens.turning(r, lens, to) : RunnerLens.act(every, r);
    });
    const shown = new Set(primary.map(o => o.id));
    return { offer: { primary, rest: every.filter(o => !shown.has(o.id)) }, level };
  }
  // An act of the lens's page, as the runner offers it; one the runner does not offer by that id, by the question's
  // own words and command (never dropped: the page draws it).
  private static act(every: Offered[], r: Choice): Offered {
    return every.find(o => o.id === r.id) ?? every.find(o => !!r.command && o.does === r.command)
      ?? { id: r.id, label: Typography.plain(r.label), ...r.command ? { does: r.command } : {}, aspects: [],
        type: 'act', marks: [] };
  }
  private static turning(r: Choice, lens: Lens, page: string): Offered {
    return { id: r.id, label: Typography.plain(r.label), aspects: [], type: 'other', marks: [], turns: { lens, page } };
  }
}
