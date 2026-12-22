import { afterAll, describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { LedgerMerge } from '../../scripts/landing/ledger-merge';

// What every branch writes to merges itself wherever it is rebased (OR-8706): the drivers .gitattributes asks for, as
// scripts/landing/merge-drivers.sh names them, in real rebases of a repository made here. A rise against main, and a
// row both sides changed, stay a stop.
type Files = Record<string, string>;
const made: string[] = [];
class Rebase {
  readonly dir = mkdtempSync(join(tmpdir(), 'kyrie-merge-'));
  constructor() {
    made.push(this.dir);
    this.git('init', '-q', '-b', 'main');
    writeFileSync(join(this.dir, '.gitattributes'), readFileSync('.gitattributes'));
    writeFileSync(join(this.dir, '.git/info/exclude'), 'scripts\n');
    symlinkSync(resolve('scripts'), join(this.dir, 'scripts'));
    Bun.spawnSync(['scripts/landing/merge-drivers.sh', this.dir]);
  }
  git(...args: string[]): number {
    const who = ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid'];
    return Bun.spawnSync(['git', ...who, ...args], { cwd: this.dir, stderr: 'ignore' }).exitCode;
  }
  commit(files: Files): this {
    for (const [file, text] of Object.entries(files)) {
      mkdirSync(dirname(join(this.dir, file)), { recursive: true });
      writeFileSync(join(this.dir, file), text);
    }
    this.git('add', '-A');
    this.git('commit', '-q', '-m', 'x');
    return this;
  }
  // Main and a branch from one fork, a commit for each version, the branch rebased: did it go through?
  static of(fork: Files, main: Files[], branch: Files[]): { clean: boolean; read: (file: string) => string } {
    const repo = new Rebase().commit(fork);
    repo.git('checkout', '-q', '-b', 'work');
    for (const files of branch) { repo.commit(files); }
    repo.git('checkout', '-q', 'main');
    for (const files of main) { repo.commit(files); }
    repo.git('checkout', '-q', 'work');
    const clean = repo.git('rebase', '-q', 'main') === 0;
    return { clean, read: file => readFileSync(join(repo.dir, file), 'utf8') };
  }
}
afterAll(() => { for (const dir of made) { rmSync(dir, { recursive: true, force: true }); } });

describe('the ratchet ledger, rebased', () => {
  const file = 'ratchets.json';
  const ledger = (words: number, specs = 5) => ({ [file]:
    `{\n  "specs": {"direction":"max","value":${specs}},\n  "words": {"direction":"min","value":${words}}\n}\n` });
  it('takes a branch that gives back part of its own fall, no weaker than main', () => {
    const { clean, read } = Rebase.of(ledger(100), [ledger(100, 6)], [ledger(80), ledger(84)]);
    expect([clean, read(file)]).toEqual([true, ledger(84, 6)[file]!]);
  });
  it('stops at a rise against main, the branch\'s first or after its own fall', () => {
    expect(Rebase.of(ledger(100), [ledger(100, 6)], [ledger(101)]).clean).toBe(false);
    expect(Rebase.of(ledger(100), [ledger(90, 6)], [ledger(80), ledger(95)]).clean).toBe(false);
  });
  it('keeps main\'s loosening, ruled there, under a branch that left the key alone', () => {
    const { clean, read } = Rebase.of(ledger(100), [ledger(120)], [ledger(100, 6)]);
    expect([clean, read(file)]).toEqual([true, ledger(120, 6)[file]!]);
    expect(Rebase.of(ledger(100), [ledger(120)], [ledger(90)]).clean).toBe(false);
  });
});
describe('the kept times, rebased', () => {
  const file = 'test/timings.json';
  const kept = (files: Record<string, number>) => ({ [file]: LedgerMerge.text({ version: 1, files }) });
  it('keep each side\'s new specs, a later reading over an earlier, and no spec gone', () => {
    const { clean, read } = Rebase.of(kept({ a: 1, b: 2, gone: 3 }), [kept({ a: 5, b: 2, gone: 3, main: 9 })],
      [kept({ a: 7, b: 2, work: 8 })]);
    expect([clean, JSON.parse(read(file)).files]).toEqual([true, { a: 7, b: 2, main: 9, work: 8 }]);
  });
});
describe('the registers, rebased', () => {
  const bugs = 'doc/architecture/bugs.md', feature = 'doc/features/VI-platform/testing.feature';
  const rows = (...all: string[]) => ({ [bugs]: `| id | what |\n|---|---|\n${all.map(r => `| ${r} |\n`).join('')}` });
  it('keep the rows each side filed, closed or changed', () => {
    const { clean, read } = Rebase.of(rows('OR-1 | a', 'OR-2 | b', 'OR-3 | c'), [rows('OR-1 | a', 'OR-2 | main', 'OR-4 | m')],
      [rows('OR-1 | work', 'OR-2 | b', 'OR-3 | c', 'OR-5 | w')]);
    expect([clean, read(bugs)]).toEqual([true, rows('OR-1 | work', 'OR-2 | main', 'OR-4 | m', 'OR-5 | w')[bugs]!]);
  });
  it('stop at a row both changed', () => {
    expect(Rebase.of(rows('OR-1 | a'), [rows('OR-1 | main')], [rows('OR-1 | work')]).clean).toBe(false);
  });
  it('keep the scenarios both added at one place, and stop at one both changed', () => {
    const said = (...names: string[]) => ({ [feature]: `Feature: x\n${names.map(n => `\n  Scenario: ${n}\n`).join('')}` });
    const { clean, read } = Rebase.of(said('one'), [said('one', 'main')], [said('one', 'work')]);
    expect([clean, read(feature)]).toEqual([true, said('one', 'main', 'work')[feature]!]);
    expect(Rebase.of(said('one'), [said('main')], [said('work')]).clean).toBe(false);
  });
});
