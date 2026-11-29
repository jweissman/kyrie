// The registers' text, written line by line (doc/architecture/registers.md): a feature file's head, a scenario
// block, a buglist row and its section's table, and a row's cells read back by its table's header. Nothing here
// reads or writes a file; scripts/features/migrate.ts does, and only adds lines or removes moved ones.
export interface Cells { id: string; what: string; sources: string; status: string; pri: string; when: string }
export interface Block { title: string; tags: string[]; fields: [string, string][] }

export class RegisterText {
  static readonly width = 118;
  static readonly bugHeader = '| id | what | sources | status | pri | blocked by | capability | when |';
  static readonly bugRule = '|---|---|---|---|---|---|---|---|';
  // A row's cells by its table's header: the status, priority, sources and milestone where the header names them,
  // counted from the row's end (as RegisterTickets reads them), its words what is left between its id and them.
  static cells(header: string, line: string): Cells {
    const head = this.split(header), cells = this.split(line);
    const [status, pri, sources] = [/^(status|state)/i, /^(pri|severity)/i, /^(sources?|lives in)$/i].map(re => {
      const i = head.findIndex(c => re.test(c));
      return i < 0 ? 0 : i - head.length;
    }) as [number, number, number];
    // A row short of its header's cells (NP-19 left its sources out) is short of its sources, else of its words.
    while (cells.length < head.length) { cells.splice(Math.max(1, cells.length + 1 + (sources || status)), 0, ''); }
    const when = /^(when|home)$/i.test(head.at(-1) ?? '') ? -1 : 0;
    const first = [status, pri, sources].filter(i => i < 0).sort((a, b) => a - b)[0] ?? cells.length;
    const [s, st, p, w] = [sources, status, pri, when].map(i => i < 0 ? cells.at(i) ?? '' : '') as string[];
    return { id: cells[0]!, what: cells.slice(1, cells.length + first).join(' | '), sources: s!, status: st!, pri: p!,
      when: w! };
  }
  static split(line: string): string[] { return line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()); }
  static bug(c: Cells, blockedBy: string, capability: string): string {
    return `| ${[c.id, c.what, c.sources, c.status, c.pri, blockedBy, capability, c.when].join(' | ')} |`;
  }
  // A scenario block: its tags, its title, and its fields, each wrapped at the width with its continuation indented.
  static block(b: Block): string[] {
    return [...b.tags.length ? [`  ${b.tags.join(' ')}`] : [], `  Scenario: ${this.flat(b.title)}`,
      ...b.fields.filter(([, v]) => v.trim()).flatMap(([k, v]) => this.wrap(`    ${k}: `, this.flat(v)))];
  }
  static flat(t: string): string { return t.replace(/\s+/g, ' ').trim(); }
  static wrap(lead: string, text: string, next = '      '): string[] {
    const [first = '', ...rest] = text.split(' '), out: string[] = [];
    let line = `${lead}${first}`;
    for (const word of rest) {
      if (`${line} ${word}`.length > this.width) { out.push(line); line = `${next}${word}`; } else { line = `${line} ${word}`; }
    }
    return [...out, line];
  }
  // A scenario's title from a row's words: its first clause (to a colon or a full stop), at most a line.
  static title(what: string): string {
    const plain = this.flat(what.replace(/\*\*/g, ''));
    const clause = /^(.{12,}?)(?::\s|\.\s|;\s|\s—\s)/.exec(plain)?.[1] ?? plain;
    if (clause.length <= 96) { return clause; }
    return `${clause.slice(0, 95).replace(/\s+\S*$/, '')}…`;
  }
  static head(aspect: string, section: string, title: string, about?: string): string[] {
    return [`# ${aspect} › ${section}.`, ...this.lines(), `Feature: ${title}`,
      ...about ? this.wrap('  ', this.flat(about), '  ') : [], ''];
  }
  // A feature file's head comment, after its aspect and section.
  static lines(): string[] {
    return ['# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met',
      '# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how',
      '# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file\'s name>.'];
  }
}
