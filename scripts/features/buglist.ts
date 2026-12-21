import { RegisterKinds } from '../register-kinds';
import type { Moved } from './migrate';
import { RegisterText } from './text';

// The known buglist (doc/architecture/bugs.md; doc/architecture/registers.md): defects only, one table for each
// aspect of the feature map, each row its id, words, sources, status and priority as they were, the row that blocks
// it, its capability and its milestone. Rows are added at the end of their aspect's table, never rewritten.
export class BugList {
  static readonly aspects: [string, string][] = [['I', 'Play'], ['II', 'World'], ['III', 'Simulation'],
    ['IV', 'Experience'], ['V', 'Language'], ['VI', 'Platform']];
  static intro(): string[] {
    return ['# The known buglist', '',
      '**Defects only (the owner, 29 November: "for true defects we track it as a big known buglist, another register',
      'but on its own").** A defect is an observed violation of a claimed contract. Each row keeps its id, its words,',
      'its sources, its status and its priority as filed; `blocked by` names the row it waits on',
      '(register-kinds.json\'s blockedBy: a blocked defect is still a defect); `capability` is the feature map\'s',
      '(doc/architecture/feature-map.json) it was placed on. A row closes here on its proving spec, and',
      '`bun scripts/register-archive.ts --apply` moves it to the record (record.md), one line. Requirements and directions are not',
      'here: each is a wanted scenario of its capability\'s feature file (doc/features). The slice\'s P0/P1 gate, the',
      'active queue and the experience gate\'s count read this list (doc/architecture/registers.md).', '',
      'File a defect at the end of its capability\'s aspect, with the next id of your block.', ''];
  }
  static sections(): string[] {
    return this.aspects.flatMap(([n, name], i) => [`## ${i + 1}. ${n} ${name}`, '', RegisterText.bugHeader,
      RegisterText.bugRule, '']);
  }
  static order(pri: string): number { return ['P0', 'P1', 'P2', 'P3'].indexOf(pri) + 1 || 9; }
  // The buglist with the defects moved added, each at the end of its aspect's table, none twice.
  static add(text: string, moves: Moved[]): string {
    const lines = (text.trim() ? text : [...this.intro(), ...this.sections()].join('\n')).split('\n');
    const have = new Set(lines.map(l => /^\| ([A-Z][A-Z0-9-]+[a-z]?) \|/.exec(l)?.[1]).filter(Boolean));
    const by = RegisterKinds.read().blockedBy;
    const fresh = moves.filter(m => !have.has(m.id)).sort((a, b) => this.order(a.cells.pri) - this.order(b.cells.pri)
      || a.id.localeCompare(b.id, 'en', { numeric: true }));
    for (const [i, [n, name]] of this.aspects.entries()) {
      const mine = fresh.filter(m => m.aspect === n);
      if (!mine.length) { continue; }
      const at = lines.indexOf(`## ${i + 1}. ${n} ${name}`);
      let end = lines.indexOf(RegisterText.bugHeader, at) + 2;
      while (lines[end]?.startsWith('|')) { end++; }
      lines.splice(end, 0, ...mine.map(m => RegisterText.bug(m.cells, by[m.id] ?? '', m.cap)));
    }
    const lost = fresh.filter(m => !this.aspects.some(([n]) => n === m.aspect));
    if (lost.length) { throw new Error(`defects placed on no aspect: ${lost.map(m => m.id).join(', ')}`); }
    return `${lines.join('\n').trimEnd()}\n`;
  }
}
