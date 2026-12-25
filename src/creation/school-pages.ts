import type { Catalog, Member } from './protocol';
import type { CreationCard, CreationStep } from './creation-flow';
import { CreationEntries } from './creation-entries';
import { CreationSpells } from './creation-spells';
import { CardDraw } from './card-draw';

type Calling = Catalog['callings'][number];
interface On { at?: string; picked: { chosen?: string; drawn?: string } }

// Browsing changes no trait. The selected course keeps its page in the review and on the way back.
export class SchoolPages {
  static readonly asks: Record<string, string> = { mage: 'Which art did you learn?', cleric: 'What does your god keep?',
    mystic: 'Where does your mind reach?' };
  static readonly door = 'minor_schools';
  static of(c: Catalog, m: Member, calling: Calling | undefined, on: On): CreationStep[] {
    const ask = this.asks[m.classId ?? ''], forbids = c.ancestries.find(a => a.id === m.raceId)?.forbids ?? [];
    if (!calling || !ask || !calling.specializations.some(t => t.of)) { return []; }
    const major: CreationCard[] = [], minor: CreationCard[] = [];
    for (const t of calling.specializations) {
      const entry = CardDraw.marked(c, { ...CreationEntries.way(t),
        ...CreationSpells.shown(t, calling.name.toLowerCase(), m) }, t.difficult);
      (t.minor ? minor : major).push({ id: t.id, name: t.name, emblem: t.id,
        ...t.line ? { line: t.line } : {}, ...t.text ? { say: t.text } : {},
        ...forbids.includes(t.id) ? { shut: 'Not for your people' } : {}, ...entry ? { entry } : {} });
    }
    const chosen = minor.some(t => t.id === m.traits?.[0]);
    if (minor.length) {
      major.push({ id: this.door, name: 'Minor schools…', emblem: this.door,
        say: 'Study one subject across the schools.',
        entry: { facts: [['Subjects', minor.map(t => t.name).join(', ')]], rules: [] } });
    }
    const list = { present: 'list' as const, all: true, emblems: true };
    const steps: CreationStep[] = [{ id: 'specialty', ask, ...list, ...chosen ? {} : on.picked, cards: major }];
    if (minor.length && (chosen || on.at === 'minor')) {
      steps.push({ id: 'minor', ask: 'Which minor school did you study?', ...list,
        ...chosen ? on.picked : {}, cards: minor });
    }
    return steps;
  }
}
