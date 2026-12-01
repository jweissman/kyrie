import type { Catalog, Member } from './protocol';

// A companion changed on an authored campaign's company page, as the engine's rows (the external review weighed by the
// lead, 1 December, OR-5144: the card's three native selects and the specialization's fourth had been controls the page
// invented, which "the page invents no controls" forbids): one row for each of what can be changed, its words the
// field and what it is now, and its act the next value in the catalog's own order, so that a press steps through them
// as a creation card's leaves are turned, and nothing is chosen that the catalog does not offer (CreationFlow.changed
// takes it as before). Ancestry, calling, its specialization where it has any (drawn at random first), and a
// background open to that calling (none first).
export type CompanionField = 'raceId' | 'classId' | 'specialization' | 'backgroundId';
export interface CompanionRow { id: string; field: CompanionField; label: string; aside: string; next: string }
export class CompanionRows {
  static readonly words: Record<CompanionField, string> = { raceId: 'Ancestry', classId: 'Calling',
    specialization: 'Specialization', backgroundId: 'Background' };
  static of(catalog: Catalog, member: Member): CompanionRow[] {
    const calling = catalog.callings.find(c => c.id === member.classId);
    const open = catalog.backgrounds.filter(b => b.id === member.backgroundId || !b.calling
      || b.calling === member.classId);
    const ways = calling?.specializations ?? [];
    return [
      this.row('raceId', catalog.ancestries, member.raceId),
      this.row('classId', catalog.callings, member.classId),
      ...ways.length ? [this.row('specialization', [{ id: '', name: 'Drawn at random' }, ...ways], member.traits?.[0] ?? '')]
        : [],
      this.row('backgroundId', [{ id: '', name: 'None' }, ...open], member.backgroundId ?? ''),
    ];
  }
  // A field's row: what it is now, and the value after it, round to the first.
  private static row(field: CompanionField, values: readonly { id: string; name: string }[],
    now: string | undefined): CompanionRow {
    const at = Math.max(0, values.findIndex(v => v.id === (now ?? ''))), here = values[at];
    const next = values[(at + 1) % values.length]?.id ?? '';
    return { id: `companion:${field}`, field, label: `${this.words[field]}: ${here?.name ?? '—'}`,
      aside: values.length > 1 ? `next, ${values.find(v => v.id === next)?.name ?? ''}` : '', next };
  }
}
