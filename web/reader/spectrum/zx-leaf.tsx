import type { CallingPart, CreationCard } from '../../../src/creation/creation-flow';
import { ZxPages } from './zx-pages';

type Entry = NonNullable<CreationCard['entry']>;

// A calling's page in the Spectrum's dress (the owner, 29 November: "Let's make this page wonderful if we can"): the
// same parts in the same order as the painted page's open book (CreationEntry.leaves, the engine's), set as the
// Spectrum sets words, in the cells the box of words leaves beside it: its name, then each leaf's parts as lines, the
// heads in capitals and bright, an act's name as the 8×8 face has it (no italic: it has none). What only a painting can
// say (the plate of nine figures) is not drawn.
export class ZxLeaf {
  static View({ card }: { card?: CreationCard }) {
    const e = card?.entry;
    if (!card || !e?.leaves) { return null; }
    return <div className="zx-leaf" data-region="leaf" data-entry={card.id}>
      <p className="zx-title">{ZxPages.plain(card.name)}</p>
      {e.leaves.flat().flatMap(part => ZxLeaf.lines(part, e)).map(([head, text], i) => <p key={i} className="zx-line">
        {head && <span className="zx-leaf-head">{head} </span>}{ZxPages.plain(text)}</p>)}
    </div>;
  }
  // A part's lines, each a head (or none) and its words.
  static lines(part: CallingPart, e: Entry): [string, string][] {
    switch (part) {
      case 'plate': return [];
      case 'plays': return e.plays ? [['', e.plays]] : [];
      case 'six': return e.scores ? [['', e.scores.map(([k, v]) => `${k.toUpperCase()} ${v > 0 ? `+${v}` : v < 0 ? `-${-v}` : '-'}`)
        .join('  ')]] : [];
      case 'brief': return (e.brief ?? []).map(([k, v]) => [k.toUpperCase(), v]);
      case 'acts': return e.acts?.length ? [['ARTS', `${e.acts.map(a => a.name).join(', ')}.`]] : [];
      case 'glance': return ZxLeaf.glance(e);
      case 'becomes': return e.becomes ? [['WHO BECOMES ONE', e.becomes]] : [];
    }
  }
  // Its levels at a glance: what it casts with, a line for each spell level, its number at each level; then what the
  // levels bring in kind.
  private static glance(e: Entry): [string, string][] {
    const g = e.glance;
    if (!g) { return []; }
    const table = g.table.map(r => [r.head.toUpperCase(), r.cells.map(c => c ?? '.').join(' ')] as [string, string]);
    const gains = g.gains.length ? [['AS IT GOES ON', g.gains.map(([n, said]) => `${n} ${said}`).join('; ')] as [string, string]] : [];
    return [...table, ...gains];
  }
}
