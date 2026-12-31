import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { DeclarationParses, ModuleParser, type Module } from 'kyr-lang';
import { SceneTexts } from '../../../src/cli/scene-texts';
import { KyrTemplates } from '../../../src/world/kyr-template';

// The Kyr of a work, an opening or a template as its author wrote it, read with no world drawn (standing-words.ts):
// every option of every section of a template, so that what is read is the same whatever a seed draws. A placeholder
// stands as itself: "{t}_green" is t_green, and "{town}" within a string is the reference {town}; a piece of Kyr put
// in whole ("{!needs}") is what its place in the grammar asks, or nothing. Things of a kind (Item) are read as the
// entities they are, no catalog being installed, each with where it lies. What still does not read is counted.
export interface Written { file: string; module: Module; unread: string[]; items: Set<string> }
interface Read { kyr: string; module: Module }
export class AsWritten {
  static readonly root = join(import.meta.dir, '..', '..', '..');
  private static readonly hole = '\u0001';
  private static readonly tries = ['', 'true', '"@"', 'path', '1'];
  private static readonly head = 'Module written "As written" {\n';
  static text(file: string, body: string): Written {
    const split = DeclarationParses.split(`${this.head}${this.holed(body)}\n}`, true);
    const unread: string[] = split ? [] : [body.slice(0, 80)], items = new Set<string>(), kept: Read[] = [];
    for (const { text } of split?.chunks ?? []) {
      const read = this.declaration(text, items);
      if (read) { kept.push(read); } else if (read === undefined) { unread.push(text.slice(0, 80).replace(/\s+/g, ' ')); }
    }
    return { file, module: this.whole(kept) ?? this.together(kept.map(k => k.module)), unread, items };
  }
  // One text's declarations read as one module, where they are one's (an opening's; a template's are of many places):
  // so that an act waits on what its situation says it is after (SituationOrder).
  private static whole(read: readonly Read[]): Module | undefined {
    try { return ModuleParser.parse(`${this.head}${read.map(r => r.kyr).join('\n')}\n}`); } catch { return undefined; }
  }
  // Declarations read each alone, one module: the options of a section, which declare the same ids, side by side.
  private static together(read: readonly Module[]): Module {
    const kinds = ['entities', 'people', 'actions', 'rules', 'observations', 'objectives', 'queries', 'initial'] as const;
    return { ...ModuleParser.parse(`${this.head}}`),
      ...Object.fromEntries(kinds.map(k => [k, read.flatMap(m => (m[k] ?? []) as unknown[])])) };
  }
  // A declaration read alone; nothing (null) for one that tells and changes nothing.
  private static readonly read = new Map<string, Read | null | undefined>();
  private static declaration(text: string, items: Set<string>): Read | null | undefined {
    const placed = /^Item (\w+) "(?:[^"\\]|\\.)*" is \S+ at \w+/.exec(text);
    if (placed) { items.add(placed[1]!); }
    if (!this.read.has(text)) { this.read.set(text, this.alone(text)); }
    return this.read.get(text);
  }
  private static alone(text: string): Read | null | undefined {
    if (/^(?:Kind|Hazard|Species|People|Calling|Spec|Opening)\b/.test(text)) { return null; }
    // A thing by the name written, or by one drawn ("Item {id} {!name} is {kind} at {room}."), or by its kind's.
    const item = /^Item (\w+)(?: ("(?:[^"\\]|\\.)*"|\S+))? is \S+/.exec(text);
    if (item) { return this.parsed(`Entity ${item[1]}: item ${item[2]?.startsWith('"') ? item[2] : '"@"'}.`); }
    for (const put of text.includes(this.hole) ? this.tries : ['']) {
      const kyr = text.replace(new RegExp(this.hole, 'g'), (_, at: number) => this.asks(text.slice(0, at)) ?? put);
      try { return this.parsed(kyr); } catch { continue; }
    }
    return undefined;
  }
  private static parsed(kyr: string): Read { return { kyr, module: ModuleParser.parse(`${this.head}${kyr}\n}`) }; }
  // What the grammar asks at a place: a name or words in quotes, a kind of way, a time, a place, a condition.
  private static asks(before: string): string | undefined {
    if (/(?:^(?:Person|Place|Passage|Item|Thing) \w+|\b(?:Role|Says|Result)|\bwith \w+|\bas) $/.test(before)) { return '"@"'; }
    if (/^Passage .* is $/s.test(before)) { return 'path'; }
    if (/\btaking $/.test(before)) { return /^Passage/.test(before) ? '1' : '1 hour'; }
    if (/\bSpecies \w+$/.test(before)) { return '.'; }
    // Where it is seen from: a place of the country, or wherever the company stands (sights.kyrt).
    if (/^Observe \w+ $/.test(before)) { return 'near party'; }
    return /\b(?:when|and) $/.test(before) ? 'true' : undefined;
  }
  // The placeholders of a template as Kyr reads them: names outside a string, references within one.
  private static holed(body: string): string {
    let quoted = false;
    return body.replace(/^\s*\{\w+\}\s*$/gm, '').replace(/\\.|"|\{\{(\w+)\}(\w*)\}|\{(!?)(\w+)\}/g,
      (whole: string, ...found: (string | number | undefined)[]) => {
        const [name, rest, raw, hole, at] = found as [string?, string?, string?, string?, number?];
        if (whole === '"') { quoted = !quoted; return whole; }
        if (name) { return `{${name}${rest}}`; }
        // Put in after a condition ("hail(party){after}"), a further one, or none, or after a clause's end ("Species
        // rat.{runts}"), a further clause: read without it. Alone in brackets where a condition stands, a condition.
        if (hole && !quoted && /[).]$/.test(body.slice(0, at))) { return ''; }
        if (hole && !quoted && /(?:when|and|or|not) \($/.test(body.slice(0, at)) && body[at! + whole.length] === ')') { return 'true'; }
        // Where a number is asked (Numbers {count}, at {x}, {y}), a number.
        if (hole && !raw && !quoted && (/^[xy]$/.test(hole) || /\b(?:Numbers|Level|worth) $/.test(body.slice(0, at)))) { return '1'; }
        return !hole ? whole : raw && !quoted ? this.hole : quoted ? `{${hole}}` : hole;
      });
  }
  // A template as it may be written, once for each option its longest group has: every option of every group is read,
  // and no two options of one group together, which no place ever holds.
  static template(file: string): Written[] {
    const groups = new Map<string, Map<string, string[]>>();
    for (const { group, option, lines } of KyrTemplates.parse(readFileSync(join(this.root, file), 'utf8')).sections) {
      const options = groups.get(group) ?? new Map<string, string[]>();
      groups.set(group, options.set(option, [...options.get(option) ?? [], ...lines]));
    }
    const most = Math.max(...[...groups.values()].map(o => o.size));
    return Array.from({ length: most }, (_, i) => this.text(file, [...groups.values()].flatMap(o =>
      [...o.values()][i % o.size]!).join('\n')));
  }
  // A folder's Kyr and scene scripts, one work.
  static folder(dir: string): Written {
    const bodies = SceneTexts.read(join(this.root, dir), this.root)
      .map(t => t.slice(t.indexOf('{', t.search(/^\s*Module\b/m)) + 1, t.lastIndexOf('}')));
    return this.text(dir, bodies.join('\n'));
  }
  static files(dir: string, ending: RegExp): string[] {
    return readdirSync(join(this.root, dir)).sort().flatMap(name => {
      const path = join(dir, name);
      return statSync(join(this.root, path)).isDirectory() ? this.files(path, ending) : ending.test(name) ? [path] : [];
    });
  }
}
