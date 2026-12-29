// The choice the tables of things said hold, read without playing (scripts/census/voices.ts):
// - the voice tables (data/voice): for each kind, its lines; its cells (the lines that share one `when` and
//   `unless`), those of exactly one line, the lines that speak, and whether any line is told by manner;
// - the tables that feed generated townsfolk and travellers (the JSON under data/generation/scenes and
//   data/generation/town): each list of lines in which somebody speaks, by its length; and each
//   occupation's lines about its work;
// - the answers worded once for everybody (data/rules/*.kyr): a told string with a hole for its speaker or
//   hearer ({informant}, {townkeeper}, {?g}), so that every person of every world says it in the same words.
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { KyrStrings } from './kyr-strings';
import { ProseChannels } from './prose-channels';

interface Line { id: string; text: string; when?: Record<string, unknown>; unless?: Record<string, unknown>;
  speech?: boolean }
export interface KindRow { table: string; kind: string; lines: number; spoken: number; cells: number; single: number;
  largest: number; manner: number; keys: string[] }
export interface ListRow { file: string; path: string; lines: number }
export interface Generic { file: string; line: number; keyword: string; text: string }
export interface TablesRead { kinds: KindRow[]; unvoiced: string[]; lists: ListRow[];
  occupations: { count: number; talk: Record<string, number>; oneLine: string[] };
  generic: { said: Generic[]; told: Generic[] } }

export class VoiceTables {
  private static json(file: string): unknown { return JSON.parse(readFileSync(file, 'utf8')) as unknown; }

  // The kind a line is of: the longest of its table's kinds that its id begins with ("day-dawn.rain.1").
  private static kindOf(line: Line, kinds: string[]): string {
    return [...kinds].sort((a, b) => b.length - a.length).find(k => line.id.startsWith(`${k}.`)) ?? kinds[0] ?? '';
  }

  static kinds(file: string): KindRow[] {
    const table = this.json(file) as { kinds?: string[]; lines?: Line[] };
    if (!table.lines || !table.kinds) { return []; }
    const all = table.lines, kinds = table.kinds;
    return kinds.map(kind => {
      const lines = all.filter(l => this.kindOf(l, kinds) === kind), cells = new Map<string, number>();
      for (const l of lines) {
        const cell = JSON.stringify([l.when ?? {}, l.unless ?? {}]);
        cells.set(cell, (cells.get(cell) ?? 0) + 1);
      }
      return { table: file.replace('data/voice/', ''), kind, lines: lines.length,
        spoken: lines.filter(l => l.speech).length, cells: cells.size,
        single: [...cells.values()].filter(n => n === 1).length, largest: Math.max(0, ...cells.values()),
        manner: lines.filter(l => l.when && 'manner' in l.when).length,
        keys: [...new Set(lines.flatMap(l => Object.keys(l.when ?? {})))].sort() };
    });
  }

  // Every list of strings of a table in which somebody speaks (a mark opening on a capital).
  static lists(file: string, value = this.json(file), path = ''): ListRow[] {
    if (Array.isArray(value)) {
      if (value.length && value.every(v => typeof v === 'string')) {
        const spoken = (value as string[]).some(v => /(^|[\s(—])['‘][A-Z{]/.test(v));
        return spoken ? [{ file, path, lines: value.length }] : [];
      }
      return value.flatMap((v, i) => this.lists(file, v, `${path}[${i}]`));
    }
    if (!value || typeof value !== 'object') { return []; }
    return Object.entries(value).filter(([k]) => !/^(about|note|notes|_.*)$/.test(k))
      .flatMap(([k, v]) => this.lists(file, v as unknown, `${path}.${k}`));
  }

  static occupations(): TablesRead['occupations'] {
    const table = this.json('data/generation/scenes/occupations.json') as
      { occupations: Record<string, { talk?: string[] }> };
    const talk = Object.fromEntries(Object.entries(table.occupations).map(([k, o]) => [k, (o.talk ?? []).length]));
    return { count: Object.keys(talk).length, talk, oneLine: Object.keys(talk).filter(k => talk[k]! <= 1) };
  }

  // A rule's told words with a hole for their speaker: with words between marks (said), or with none, where
  // the telling stands in for the words ("{informant} tells you what they have heard").
  static generic(): { said: Generic[]; told: Generic[] } {
    const tells = /\{\??\w+\} (?:tells?|hears?|answers?|says?|agrees?|refuses?|shrugs?|nods?|will not|has had it)\b/;
    const all = [...new Glob('data/rules/*.kyr').scanSync('.')].sort().flatMap(file => KyrStrings.read(file).strings
      .filter(s => !ProseChannels.labels.has(s.keyword) && !ProseChannels.noted.has(s.keyword)
        && /\{\??\w+\}/.test(s.text) && ProseChannels.words(s.text) >= 4)
      .map(s => ({ file, line: s.line, keyword: s.keyword, text: s.text })));
    const said = all.filter(g => ProseChannels.parted(g.text).some(p => p.channel === 'speech'));
    return { said, told: all.filter(g => !said.includes(g) && tells.test(g.text)) };
  }

  static read(): TablesRead {
    const voice = [...new Glob('data/voice/*.json').scanSync('.')].sort();
    const kinds = voice.flatMap(f => this.kinds(f));
    const fed = [...new Glob('data/generation/{scenes,town}/*.json').scanSync('.')].sort();
    return { kinds, unvoiced: kinds.filter(k => !k.manner).map(k => `${k.table} ${k.kind}`),
      lists: fed.flatMap(f => this.lists(f)), occupations: this.occupations(), generic: this.generic() };
  }
}
