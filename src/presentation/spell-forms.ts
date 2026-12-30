import type { Choice } from './choice-list';
import type { CombatScreen } from './screen-types';
import { SpellModes } from '../rules/spell-modes';

type Move = CombatScreen['abilities'][number];
interface Row { of: string; made: Choice }
// One spell with several ways to cast it (who answers a summons, the body a change puts on) is one row of a fight's
// hand, and asks which way as another move asks whom it is aimed at. Each way had been a move of its own: a summoner
// had ninety more spells behind Other, sixty of them the one spell, and the hand turned them four at a time.
export class SpellForms {
  // As many as may stand each on a row of its own.
  static readonly few = 2;
  static rows(list: readonly Move[], row: (a: Move) => Choice): Choice[] {
    const made = list.map((a): Row => ({ of: SpellModes.base(a.id) ?? a.id, made: row(a) }));
    const out = new Map<string, Row[]>();
    for (const r of made) { out.set(r.of, [...out.get(r.of) ?? [], r]); }
    return [...out].flatMap(([id, rows]) => {
      const each = rows.map(r => r.made);
      return each.length > this.few ? [this.one(id, each, list.find(a => a.id === id)?.name)] : each;
    });
  }
  // Its best way's rank is its own; what it costs and what it is are its plain casting's, the first of them.
  private static one(id: string, ways: Choice[], called?: string): Choice {
    const [first] = ways as [Choice], name = (called ?? first.label).split(' · ')[0]!;
    const rank = ways.reduce((most, w) => Math.max(most, w.rank ?? 0), first.rank ?? 0);
    return { id: `spell:${id}`, label: name, tone: first.tone, rank, ...first.about ? { about: first.about } : {},
      ...first.note ? { note: first.note } : {}, ...first.emblem ? { emblem: first.emblem } : {},
      children: ways.flatMap(w => this.way(w, name)) };
  }
  // A way as it is said under the spell's own name, with whom it is laid on where that is asked too; cast plainly, a
  // summons is answered by whichever will.
  private static way(w: Choice, name: string): Choice[] {
    const label = w.label === name ? 'As it comes' : w.label.replace(`${name} · `, '');
    return w.command ? [{ ...w, label, alone: w.label }]
      : (w.children ?? []).map(t => ({ ...t, label: `${label}: ${t.label}`, alone: `${w.label}: ${t.label}` }));
  }
}
