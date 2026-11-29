// The encyclopedia's depth, chapter by chapter (the owner, 29 November: "If planes only have a few words per plane,
// why is that? What aren't we modelling?"): for each chapter its entries, the words each carries (its text, its
// rules, its aspects, its facts), the thinnest, and what is said in no entry at all. Then each calling's progression
// to the tenth level, as the game plays it. A census to steer the deepening, read before and after it
// (doc/design/direction-2026-11-29-encyclopedia.md).
//   bun scripts/encyclopedia-census.ts
import { Handbooks } from '../src/handbook/handbooks';
import { Encyclopedia, type Chapter } from '../src/handbook/encyclopedia';
import { EncyclopediaOrigins } from '../src/handbook/encyclopedia-origins';
import { HandbookPublisher } from '../src/handbook/publish';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { CatalogContext } from '../src/item-catalog';
import { Canon } from '../src/canon/canon';
import { Progression } from '../src/handbook/progression';
import type { Entry, Section } from '../src/handbook/model';

class EncyclopediaCensus {
  static words(t?: string | string[]): number {
    return (Array.isArray(t) ? t.join(' ') : t ?? '').split(/\s+/).filter(Boolean).length;
  }
  static said(e: Entry): number {
    const aspects = Object.values((e as { aspects?: Record<string, string | string[]> }).aspects ?? {}).flat();
    return this.words(e.text) + this.words(e.rules) + this.words((e.facts ?? []).map(f => f.join(' ')))
      + this.words(aspects) + this.words((e.parts ?? []).map(p => p.join(' ')));
  }
  static entries(s: Section): Entry[] {
    return [...s.entries ?? [], ...(s.sections ?? []).flatMap(x => this.entries(x))];
  }
  static median(xs: number[]): number {
    const s = [...xs].sort((a, b) => a - b);
    return s.length ? s[Math.floor(s.length / 2)]! : 0;
  }
  static book(root: string): Encyclopedia {
    const handbooks = new Handbooks(root, CanonVocabulary.context(), CatalogContext.canon);
    const countries = Handbooks.read(root, 'data/adventures/countries.json') as { countries: { heard?: boolean }[] };
    return new Encyclopedia(handbooks, countries.countries.filter(c => c.heard) as never,
      Encyclopedia.canon(root, handbooks.vocabulary), { tongues: HandbookPublisher.tongues(),
      origins: EncyclopediaOrigins.read(root, handbooks.vocabulary) });
  }
  static chapters(book: Encyclopedia): string[] {
    return ['| Chapter | Entries | Median words | Under 25 words | Thinnest |', '|---|---:|---:|---:|---|',
      ...(book.chapters as Chapter[]).map(c => {
        const es = c.sections.flatMap(s => this.entries(s)), n = es.map(e => this.said(e));
        const thin = es.map((e, i) => [e.title, n[i]!] as const).sort((a, b) => a[1] - b[1]).slice(0, 3)
          .map(([t, w]) => `${t} (${w})`).join(', ');
        return `| ${c.title} | ${es.length} | ${this.median(n)} | ${n.filter(x => x < 25).length} | ${thin} |`;
      })];
  }
  // Each calling's progression as the game plays it (Progression.levels: its techniques, its calling traits, its new
  // spell levels and the feat offered at every fifth level), to the tenth: what each level brings in kind, and where a
  // calling's own (techniques, traits, feats; not a new level of spells) stops (the owner, 29 November: "it seems
  // like most classes only get feats up to level 5").
  static callings(): string[] {
    return ['| Calling | Feats | 2–5 | 6–10 | Last of its own by 10 |', '|---|---:|---|---|---:|',
      ...Object.entries(Canon.classes).filter(([, c]) => c.playable).map(([id, c]) => {
        const rows = Progression.levels(id).slice(0, 10);
        const feats = Object.values(Canon.traits).filter(t => t.category === 'feat' && !t.unsupported
          && t.requires?.class === id);
        const last = rows.filter(r => r.gains.some(g => !/^level \d+ spells$/.test(g))).at(-1)?.level ?? 1;
        return `| ${c.name} | ${feats.length} | ${this.gains(rows, 2, 5)} | ${this.gains(rows, 6, 10)} | ${last} |`;
      })];
  }
  static gains(rows: ReturnType<typeof Progression.levels>, from: number, to: number): string {
    return rows.slice(from - 1, to).filter(r => r.gains.length).map(r => `${r.level}: ${r.gains.join(', ')}`)
      .join('; ') || '—';
  }
}
console.log([...EncyclopediaCensus.chapters(EncyclopediaCensus.book(process.cwd())), '',
  ...EncyclopediaCensus.callings()].join('\n'));
