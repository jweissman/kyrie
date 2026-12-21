import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FeatureMigration } from '../../scripts/features/migrate';
import { MigrationManifest } from '../../scripts/features/manifest';
import { RegisterKinds } from '../../scripts/register-kinds';
import { RegisterTickets } from '../../scripts/register-tickets';

// The register moved into the two registers (the owner, 29 November: "declare bankruptcy on our current story
// list"; doc/architecture/registers.md). No row is lost: every id the migration moved is a row of the buglist or the
// record, or a scenario of a feature file; the buglist took every live defect the record held, and holds defects
// only; a bankrupt row is closed in the record, dated (its reason in its full text, at docs-compact-2026-12-28 for
// the batch of 29 November); and the record holds no live row, so that a row
// filed there since fails here, naming the migration that moves it (`bun scripts/features.ts migrate --apply`).
const root = RegisterTickets.root;
const manifest = MigrationManifest.read(readFileSync(join(root, FeatureMigration.manifest), 'utf8'));
const all = new Map(RegisterTickets.every().map(r => [r.id, r]));
const bugs = RegisterTickets.rows(readFileSync(join(root, RegisterTickets.bugs), 'utf8'));
describe('the registers\' migration', () => {
  it('loses no row: every id moved is in the buglist, a feature file or the record', () => {
    const moved = Object.entries(manifest.moved);
    expect(moved.length).toBeGreaterThan(900);
    expect(moved.filter(([id]) => !all.has(id)).map(([id]) => id)).toEqual([]);
    const wanted = moved.filter(([, to]) => to.startsWith('doc/features/'));
    // Live, it is a wanted scenario still; met, or closed in the record as a duplicate, it may have left its file.
    expect(wanted.filter(([id]) => RegisterTickets.live.includes(all.get(id)!.state) && !all.get(id)!.wanted)
      .map(([id, to]) => `${id}: ${to}`)).toEqual([]);
  });
  it('moved every live defect the record held to the buglist, which holds defects only', () => {
    const defects = manifest.runs.reduce((n, r) => n + r.defects, 0);
    const listed = Object.values(manifest.moved).filter(to => to === 'bugs').length;
    expect(listed).toBe(defects);
    expect(manifest.runs[0]).toMatchObject({ date: '2026-11-29', defects: 297, wanted: 435, bankrupt: 175 });
    const kinds = RegisterKinds.read();
    expect(bugs.filter(r => RegisterKinds.kind(r.id, kinds) !== 'defect').map(r => r.id)).toEqual([]);
    expect(bugs.filter(r => !r.capability).map(r => r.id)).toEqual([]);
  });
  it('closes each bankrupt row in the record, dated, never silently', () => {
    const out = Object.entries(manifest.moved).filter(([, to]) => to === 'bankrupt').map(([id]) => all.get(id)!);
    expect(out.filter(r => r.state !== 'closed' || !/^bankrupt \(\d+ \w+\)/.test(r.status))
      .map(r => r.id)).toEqual([]);
    expect(out.filter(r => RegisterKinds.kind(r.id) === 'defect').map(r => r.id)).toEqual([]);
  });
  it('leaves no live row in the record: a row filed there since is moved by the migration', () => {
    const record = RegisterTickets.rows(readFileSync(join(root, RegisterTickets.record), 'utf8'));
    expect(record.filter(r => RegisterTickets.live.includes(r.state)).map(r => r.id)).toEqual([]);
    expect(FeatureMigration.plan()).toEqual([]);
  });
});
// Read against the record at the revision the migration read, where this checkout has it (CI's shallow clone does
// not): every row live there is moved, each to where its kind sends it.
describe('the registers\' migration, against its base', () => {
  const base = manifest.runs[0]?.base ?? '';
  const there = Bun.spawnSync(['git', 'cat-file', '-e', `${base}^{commit}`], { cwd: root }).exitCode === 0;
  it.skipIf(!base || !there)('moved every row live in the record at its base, and nothing else', () => {
    const was = RegisterTickets.rows(RegisterTickets.text(base)).filter(r => RegisterTickets.live.includes(r.state));
    const first = Object.keys(manifest.moved).slice(0, manifest.runs[0]!.defects + manifest.runs[0]!.wanted
      + manifest.runs[0]!.bankrupt);
    expect(was.map(r => r.id).sort()).toEqual([...first].sort());
    // A defect the buglist took and register-kinds.json has since reclassified (was: defect, with why) has moved on
    // from where the migration put it, to its feature file.
    const kinds = RegisterKinds.read();
    const since = (id: string) => manifest.moved[id] === 'bugs' && kinds.rows[id]?.was === 'defect';
    expect(was.filter(r => !since(r.id))
      .filter(r => (RegisterKinds.kind(r.id, kinds) === 'defect') !== (manifest.moved[r.id] === 'bugs'))
      .map(r => r.id)).toEqual([]);
  });
});
