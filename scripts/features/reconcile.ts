import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RegisterTickets } from '../register-tickets';
import { FeatureFiles } from './file';

// A row in the record and in one of the two registers at once (doc/architecture/registers.md): a branch begun before
// the migration edited the record's copy (closed it, or said more), and a rebase kept its edit there. The record's
// copy is the newer, since nothing edits a moved row in the record after the migration: the moved copy is dropped
// (its buglist line, its feature file's scenario), and the migration moves the record's again if it is still live.
export class MigrationReconcile {
  static ids(text: string): Set<string> {
    return new Set(text.split('\n').map(l => /^\| ([A-Z][A-Z0-9-]+[a-z]?) \|/.exec(l)?.[1]).filter((x): x is string => !!x));
  }
  // The ids twice: in the record, and in the buglist or a feature file.
  static twice(root: string): string[] {
    const record = this.ids(this.read(root, RegisterTickets.files[0]!));
    const bugs = this.ids(this.read(root, RegisterTickets.bugs));
    const featured = FeatureFiles.all(root).flatMap(f => f.scenarios.flatMap(s => s.id ? [s.id] : []));
    return [...new Set([...bugs, ...featured])].filter(id => record.has(id)).sort();
  }
  static read(root: string, file: string): string {
    return existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8') : '';
  }
  // Each moved copy of those ids dropped: a buglist line; a scenario, from its tags to the blank line after it.
  static drop(root: string, ids: string[]): void {
    if (!ids.length) { return; }
    const gone = new Set(ids), bugs = this.read(root, RegisterTickets.bugs);
    writeFileSync(join(root, RegisterTickets.bugs), bugs.split('\n')
      .filter(l => !gone.has(/^\| ([A-Z][A-Z0-9-]+[a-z]?) \|/.exec(l)?.[1] ?? '')).join('\n'));
    for (const f of FeatureFiles.all(root).filter(x => x.scenarios.some(s => s.id && gone.has(s.id)))) {
      const lines = this.read(root, f.path).split('\n'), out: string[] = [];
      for (let i = 0; i < lines.length; i++) {
        const tag = /^\s{2}@(\S+)/.exec(lines[i]!)?.[1];
        if (!tag || !gone.has(tag)) { out.push(lines[i]!); continue; }
        while (i + 1 < lines.length && lines[i + 1]!.trim()) { i++; }
        if (out.at(-1) === '') { out.pop(); }
      }
      writeFileSync(join(root, f.path), out.join('\n'));
    }
  }
}
