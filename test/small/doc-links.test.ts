import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { DocLinks } from '../../scripts/doc-links';
import generated from '../../scripts/generated-outputs.json';
import { DocInventory } from '../../scripts/doc-inventory';
import { DocArchive } from '../../scripts/doc-archive';

// The documentation stays findable (the owner, 14 November: the README a mess, still naming old missions, and earlier
// consolidations had not reached the cause). Every link in it and every doc/ path the code cites finds what it names;
// and the entry points say only what lasts: neither the README nor the index names a mission or a date, since what is
// current is said in doc/STATUS.md alone, and they had gone stale with every mission.
const months = 'January|February|March|April|May|June|July|August|September|October|November|December';
const dated = new RegExp(`\\b[Mm]ission[- ]\\d+|\\b20\\d\\d-\\d\\d-\\d\\d\\b|\\b\\d{1,2} (${months})\\b`);

describe('the documentation', () => {
  // Its build is asked for (bun scripts/reports.ts inventory), and not made here (OR-8706: the folders' dates from
  // git's history had been 1.8 of the file's 2.5 seconds).
  it('builds the inventory without counting its own output', () => {
    expect(DocInventory.walk('doc')).not.toContain(DocInventory.out);
  });
  it('builds declared install outputs and keeps generated outputs out of Git', () => {
    const outputs = generated.outputs, tracked = Bun.spawnSync(['git', 'ls-files', '-z']);
    expect(tracked.exitCode).toBe(0);
    const files = new Set(tracked.stdout.toString().split('\0'));
    expect(new Set(outputs.map(output => output.path)).size).toBe(outputs.length);
    expect(outputs.filter(output => !existsSync(output.producer)).map(output => output.producer)).toEqual([]);
    expect(outputs.filter(output => output.when === 'install' && !existsSync(output.path)).map(output => output.path))
      .toEqual([]);
    expect(outputs.filter(output => files.has(output.path)).map(output => output.path)).toEqual([]);
  });
  it('finds what every link names, and every path the code cites', () => {
    expect([...DocLinks.broken(), ...DocLinks.uncited()]).toEqual([]);
  });
  // The documents taken out of the tree are read at a tag, and cited with its note (the owner, 28 December): each such
  // citation names a path the manifest (doc/ARCHIVE.md) lists, none of the removed history is cited without it, and
  // nothing the manifest lists is still in the tree.
  it('cites an archived document only as archived, and only one the manifest lists', () => {
    expect(DocLinks.unarchived()).toEqual([]);
    expect(DocArchive.paths().filter(path => existsSync(path))).toEqual([]);
  });
  it('says only what lasts at its entry points, and where things stand in STATUS.md alone', () => {
    for (const file of ['README.md', 'doc/README.md']) {
      const text = readFileSync(file, 'utf8');
      expect([file, text.split('\n').filter(l => dated.test(l))]).toEqual([file, []]);
      expect(text).toContain('STATUS.md');
    }
  });
  // Read whole at the start of every session (the owner, 31 December: "make sure our CLAUDE.md is under 200 lines").
  it('keeps the instructions every session reads under 200 lines', () => {
    const lines = ['CLAUDE.md', 'AGENTS.md'].map(page => readFileSync(page, 'utf8').trimEnd().split('\n').length);
    expect(lines.reduce((sum, count) => sum + count, 0)).toBeLessThan(200);
  });
});
