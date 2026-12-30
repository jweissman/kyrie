import type { SymbolNamespace } from 'kyr-lang';
import { ReviewProvenance, type Unit } from './review-provenance';
import { AuthoredRows } from './authored-rows';
import type { WhySources } from './why-sources';
import type { Campaign } from '../campaign/campaign';
import type { Taken } from '../session/journey';
import type { SourceRef } from './review-types';

// A line told, and the file and lines its author edits, or, of one whose author's line is not known, what made it.
export interface ToldLine { text: string; by: string; at?: { file: string; line: number; text: string }[] }

// Where each line a step told was written (OR-13784): which declaration made it, by the engine's own record of the
// step and no likeness of words (ReviewProvenance.units); where that is written, by its identity (InstalledPlaces);
// and of the declaration's own lines there, those that hold the words (AuthoredRows).
export class ToldLines {
  constructor(private readonly campaign: Campaign, private readonly sources: WhySources) {}
  // The page's lines, each once, in the order told: of a declaration's, the longest of what it said that is there.
  async of({ page, event }: Pick<Taken, 'page' | 'event'>): Promise<ToldLine[]> {
    const key = ReviewProvenance.key(page), made = new Map<string, Unit>();
    const units = new ReviewProvenance(this.campaign).units([event], { observed: [], people: [], things: [] });
    for (const u of units.filter(x => !x.relay && key.includes(x.key))) {
      const by = ReviewProvenance.name(u.source);
      if ((made.get(by)?.key.length ?? 0) < u.key.length) { made.set(by, u); }
    }
    const told = [...made.values()].sort((a, b) => key.indexOf(a.key) - key.indexOf(b.key));
    return Promise.all(told.map(u => this.line(u)));
  }
  private async line({ key: text, source }: Unit): Promise<ToldLine> {
    const by = ReviewProvenance.name(source), id = ToldLines.declaration(source);
    const [module, ...rest] = id?.split('__') ?? [];
    const at = module && rest.length ? await this.sources.places.of(module, rest.join('__'), ToldLines.kinds(source))
      : undefined;
    if (!at) { return { text, by }; }
    const { source: files } = this.sources, rows = (await files.read(files.resolve(at.file))).split('\n');
    return { text, by, at: AuthoredRows.saying(rows, at.line, text).map(line =>
      ({ file: at.file, line, text: rows[line - 1]!.trim() })) };
  }
  // The declaration's id: a person's own greeting is told as their voice's (own:…_greeting), and is theirs.
  private static declaration(s: SourceRef): string | undefined {
    if (s.kind === 'kyr') { return s.declaration; }
    return s.kind === 'template' ? /^own:(\w+)_greeting$/.exec(s.entry)?.[1] : undefined;
  }
  private static kinds(s: SourceRef): readonly SymbolNamespace[] {
    return s.kind === 'kyr' ? { Topic: ['act'] as const, Action: ['act'] as const, Observe: ['observation'] as const,
      Rule: ['rule'] as const }[s.type ?? ''] ?? [] : [];
  }
}
