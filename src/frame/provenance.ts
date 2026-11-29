import type { Leaf } from '../presentation/narrator';
import type { Choice } from '../ui/choice-list';
import type { Question } from './talk-question';
import type { ToldPart } from './scene-told';
import type { SourceIndex, SourceSentence } from './source-index';
import type { LiteralForm } from './source-literals';

// Where a frame's words come from (Studio, OR-3820; the owner, 29 November: "an evolution of the Mono player to have
// editable conversations and prose"): every row the question asks and every line its scene tells, each sentence with
// the file and the place in it its words were written, the holes a generator filled, and whether an author can open it
// (a Kyr module, a Kyr template, a table) or a TypeScript writer wrote it (read-only, counted: OR-2560's to move out).
// A line no source holds whole, nor any of its words, is a writer's too: composed by the engine (Something else…).
// A reading of a frame already told, asked only by an author's mode (EngineHost.author): nothing in play asks it.
export type Origin = LiteralForm;
export interface LineSource {
  text: string; origin: Origin; file?: string; line?: number; column?: number; at?: number; end?: number;
  holes?: Record<string, string>;
  // Where another source holds the same words: how many others.
  also?: number;
  // A writer's line of an author's words (To the customs-house): those words and where they were written.
  parts?: { text: string; origin: Origin; file: string; line: number; at: number; end: number }[];
}
// act: where the row's words are a writer's way of saying its act's (Ask how many head came down, of "Ask Owain how
// many head came down"), the act's own words, whose sources these are.
export interface RowSource { id: string; label: string; sources: LineSource[]; act?: string }
export interface LineSources { text: string; sources: LineSource[] }
export interface FrameProvenance { rows: RowSource[]; lines: LineSources[] }
// acts: the words a row's act was written in, by the row, where the engine knows its act (PlayerFrame.row).
export interface Told { question?: Question; leaf?: Leaf; acts?: (row: Choice) => string | undefined }
export interface Tally { authorable: number; typescript: number; by: Record<Origin, number> }

export class Provenance {
  static readonly authorable: readonly Origin[] = ['kyr', 'template', 'table'];
  static of(index: SourceIndex, told: Told): FrameProvenance {
    return { rows: this.rows(told.question).map(r => this.row(index, r, told.acts?.(r))),
      lines: this.lines(told).map(text => ({ text, sources: this.sources(index, text) })) };
  }
  // A row's words' sources; or, where a writer worded it and its act was written by an author, the act's.
  private static row(index: SourceIndex, r: Choice, act: string | undefined): RowSource {
    const sources = this.sources(index, r.label);
    if (!act || act === r.label || sources.some(s => this.authorable.includes(s.origin))) {
      return { id: r.id, label: r.label, sources };
    }
    const acted = this.sources(index, act);
    return acted.some(s => this.authorable.includes(s.origin)) ? { id: r.id, label: r.label, sources: acted, act }
      : { id: r.id, label: r.label, sources };
  }
  // A line's sentences, each with its source; a sentence no source holds is a writer's.
  static sources(index: SourceIndex, text: string): LineSource[] {
    return index.find(text).sentences.map(s => this.source(s));
  }
  private static source(s: SourceSentence): LineSource {
    const l = s.source;
    if (!l) {
      const parts = s.parts?.map(p => ({ text: p.text, origin: p.source.form, file: p.source.file,
        line: p.source.line, at: p.source.at, end: p.source.end }));
      return { text: s.text, origin: 'typescript', ...parts ? { parts } : {} };
    }
    return { text: s.text, origin: l.form, file: l.file, line: l.line, column: l.column, at: l.at, end: l.end,
      ...s.holes && Object.keys(s.holes).length ? { holes: s.holes } : {}, ...s.also ? { also: s.also } : {} };
  }
  // Every row the question asks, nested rows with them, each once.
  static rows(q: Question | undefined): Choice[] {
    if (!q) { return []; }
    const all = [...q.place?.rows ?? [], ...q.talk?.rows ?? [], ...q.opening?.rows ?? [],
      ...(q.ways ?? []).flatMap(w => [...w.goes, ...w.opens])];
    const seen = new Set<string>(), out: Choice[] = [];
    for (const c of all) { this.walk(c, seen, out); }
    return out;
  }
  private static walk(c: Choice, seen: Set<string>, out: Choice[]): void {
    const key = `${c.id}\u0000${c.label}`;
    if (c.label && !seen.has(key)) { seen.add(key); out.push(c); }
    for (const child of c.children ?? []) { this.walk(child, seen, out); }
  }
  // Every line the scene tells: its parts in the order told, the conversation's lines, and the act's own telling where
  // the question tells no part of it.
  static lines(told: Told): string[] {
    const q = told.question, out = [...(q?.told ?? []).flatMap(p => this.part(p)),
      ...(q?.talk?.lines ?? []).map(l => l.text)];
    if (!q?.told?.some(p => p.kind === 'happened')) { out.push(...(told.leaf?.exchange?.lines ?? []).map(l => l.text)); }
    return [...new Set(out.filter(t => t.trim()))];
  }
  private static part(p: ToldPart): string[] {
    switch (p.kind) {
      case 'recap': return [p.aim ?? '', p.last?.told ?? ''];
      case 'journey': case 'place': case 'presence': return p.lines;
      case 'came': case 'dark': case 'life': case 'goal': return [p.text];
      case 'happened': return p.lines.map(l => l.text);
      case 'setting': return [...p.lines, ...p.presence, ...p.held];
      default: return [];
    }
  }
  // How many of a frame's sentences, rows and lines alike, an author can open, and how many a writer wrote.
  static tally(frames: FrameProvenance[]): Tally {
    const by: Record<Origin, number> = { kyr: 0, template: 0, table: 0, typescript: 0 };
    for (const f of frames) {
      for (const s of [...f.rows, ...f.lines].flatMap(x => x.sources)) { by[s.origin]++; }
    }
    return { authorable: by.kyr + by.template + by.table, typescript: by.typescript, by };
  }
}
