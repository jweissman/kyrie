import type { Frame } from '../../creation/protocol';
import type { Choice } from '../../ui/choice-list';
import type { LineSource } from '../../frame/provenance';
import type { Saved } from './studio-guard';
import type { Studio, StudioFound } from './studio';

// What Studio's tools answer with, as an author reads it (OR-3821): the scene's lines in the order told, then its rows
// each with its command, every sentence marked with where its words were written: a file and line an author can
// open, or a TypeScript writer's (read only, counted: OR-2560's to move out).
export class StudioText {
  static frame(f: Frame): string {
    const p = f.provenance;
    if (!p) { return f.title; }
    const commands = new Map(StudioText.rows(f).map(r => [r.id, r.command]));
    return [`# ${f.title}`, '', ...p.lines.map(l => `${l.text}\n    ${this.where(l.sources)}`), '', '## Offered',
      ...p.rows.map(r => `- ${r.label}${commands.get(r.id) ? `  → ${commands.get(r.id)}` : ''}\n    ${r.act
        ? `(the act's words: "${r.act}") ` : ''}${this.where(r.sources)}`)].join('\n');
  }
  private static rows(f: Frame): { id: string; command?: string }[] {
    const q = f.question, all = [...q?.place?.rows ?? [], ...q?.talk?.rows ?? [], ...q?.opening?.rows ?? []];
    return all.flatMap(c => this.walk(c));
  }
  private static walk(c: Choice): { id: string; command?: string }[] {
    return [{ id: c.id, command: c.command }, ...(c.children ?? []).flatMap(x => this.walk(x))];
  }
  // Each sentence's source, said once where they are all one.
  static where(sources: readonly LineSource[]): string {
    const said = sources.map(s => this.one(s)), first = said[0] ?? '';
    return said.every(x => x === first) ? `[${first}]` : said.map(x => `[${x}]`).join(' ');
  }
  static one(s: LineSource): string {
    if (s.origin === 'typescript') {
      const parts = s.parts?.map(p => `${p.text}: ${p.file}:${p.line} @${p.at}`).join('; ');
      return `typescript${s.file ? ` ${s.file}:${s.line}` : ''}, read only${parts ? `; of ${parts}` : ''}`;
    }
    const holes = s.holes ? ` holes ${Object.entries(s.holes).map(([k, v]) => `{${k}}=${v}`).join(', ')}` : '';
    return `${s.origin} ${s.file}:${s.line} @${s.at}${holes}${s.also ? ` (+${s.also} alike)` : ''}`;
  }
  static found(f: StudioFound): string {
    return [`"${f.text}"`, ...f.sources.map(s => `  ${s.text}\n    ${this.one(s)}`),
      ...f.literals.map(l => `written (${l.form}) at ${l.file}:${l.line} @${l.at}:\n  "${l.text}"`)].join('\n');
  }
  static drafts(studio: Studio, drop?: string): string {
    if (drop) { return `${studio.drafts.drop(drop === 'all' ? undefined : drop)} let go.`; }
    const all = studio.drafts.all;
    return all.length ? all.map(d => `${d.id} (line ${d.line}):\n  was: ${d.was}\n  now: ${d.words}`).join('\n')
      : 'Nothing is drafted.';
  }
  static saved(s: Saved): string {
    const checks = s.checks.map(c => `  ${c.ok ? 'ok' : 'REFUSED'} ${c.step}: ${c.said}`).join('\n');
    if (s.saved) { return `Saved: ${s.sha} (${s.files.join(', ')})\n${checks}`; }
    return 'checked' in s ? `Every check passes; nothing kept.\n${checks}` : `Refused: ${s.refused}\n${checks}`;
  }
}
