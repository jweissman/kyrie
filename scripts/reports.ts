import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ReportMaker } from './report-maker';

// The reports read from the tree and written for a reader (generated-outputs.json, "on-demand"), each made when it is
// asked for: no code reads one as it loads, so no install, tree or rebase makes them (28 December).
//   bun scripts/reports.ts            all of them
//   bun scripts/reports.ts handbook   one, or some, by the names of ReportMaker
export class Reports {
  static readonly names = Object.getOwnPropertyNames(ReportMaker.prototype)
    .filter(name => name !== 'constructor') as (keyof ReportMaker)[];
  // What a report says, made first where the tree has none: in a process of its own, for a reader that is not async.
  static read(root: string, path: string, name: keyof ReportMaker): string {
    if (!existsSync(join(root, path))) {
      const made = Bun.spawnSync(['bun', 'scripts/reports.ts', name], { cwd: root });
      if (!made.success) { throw new Error(`${path} could not be made: ${made.stderr.toString()}`); }
    }
    return readFileSync(join(root, path), 'utf8');
  }
  static async main(asked: string[]): Promise<void> {
    const strange = asked.filter(name => !this.names.includes(name as keyof ReportMaker));
    if (strange.length) { throw new Error(`No report ${strange.join(', ')}: ${this.names.join(', ')}`); }
    const maker = new ReportMaker();
    for (const name of asked.length ? asked as (keyof ReportMaker)[] : this.names) {
      if (await maker[name]()) { throw new Error(`The report ${name} failed`); }
    }
  }
}

if (import.meta.main) { await Reports.main(process.argv.slice(2)); }
