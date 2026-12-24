#!/usr/bin/env bun
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HealthPage } from './page';

// Where the work stands (the owner, 4 December: "a `support status` that just tracks the latest status document with
// where things are across the current mission and sprint, and across large-scale initiatives … a progress meter
// burning down to 0 gates missing, no P0/P1s … but let's just get the basic news in place first"): doc/NEWS.md as the
// lead keeps it, and above it one line counted from the tree, what is left to burn down. Instant: it imports nothing
// but node's own and the health page.
export class WorkStatus {
  static readonly news = 'doc/NEWS.md';
  static readonly sprint = 'doc/architecture/mission-22/beta/sprint-2026-12-28-beta.md';
  // The sprint's rows by their state, the table's last cell: closed, or not yet.
  static rows(sprint: string): { closed: number; open: number } {
    const rows = sprint.split('\n').filter(l => /^\| (OR-|[a-z]+-\d{4} )/.test(l));
    const closed = rows.filter(l => /\|\s*closed\b[^|]*\|\s*$/.test(l)).length;
    return { closed, open: rows.length - closed };
  }
  // What is left to burn down, each to nought: the exit's conditions not met, P0s and P1s in the slice, the sprint's
  // rows still open; and readiness for M22-beta's exit beside them.
  static burn(root: string): string {
    const doc = HealthPage.read(root);
    const exit = /(\d+) of M22-beta's (\d+)/.exec(doc?.readings.exit?.said ?? '');
    const defects = /(\d+) P0 and (\d+) P1/.exec(doc?.readings.defects?.said ?? '');
    const { open, closed } = this.rows(readFileSync(join(root, this.sprint), 'utf8'));
    const parts = [exit ? `${Number(exit[2]) - Number(exit[1])} of ${exit[2]} exit conditions unmet` : 'the exit not read',
      defects ? `${defects[1]} P0 and ${defects[2]} P1 open` : 'the defects not read',
      `${open} of ${open + closed} sprint rows open`,
      `readiness for M22-beta's exit ${HealthPage.readiness(doc) ?? 'not read'}`];
    return `To burn down: ${parts.join(' · ')}.`;
  }
  static main(root: string): number {
    console.log([this.burn(root), '', readFileSync(join(root, this.news), 'utf8').trimEnd()].join('\n'));
    return 0;
  }
}

if (import.meta.main) { process.exit(WorkStatus.main(join(import.meta.dir, '../..'))); }
