import { describe, expect, it } from 'bun:test';
import { RegisterTickets } from '../../scripts/register-tickets';
import { FeatureCatalogFormat } from '../../scripts/features-format';
import { readdirSync, readFileSync } from 'node:fs';

// The register is read as tickets and its rows placed on features (the owner, 15 November: register items as specific
// issues, and a formal feature map from the defects, reports and requests). The map is held to the register and to the
// code: a new row must be placeable (by its id, its words or its prefix), a feature's files must exist, and a changed
// file finds its feature. An unplaced row is a failure with the fix named, not a silent gap.
const root = RegisterTickets.root, map = RegisterTickets.map();
// The record, the buglist and the feature files' scenarios with ids, read as one (doc/architecture/registers.md).
const rows = RegisterTickets.every(map);
describe('the register as tickets', () => {
  it('keeps each explicit OR id from a dated beta ask in the registers or the record', () => {
    const dir = `${root}/doc/architecture/mission-22/beta/asks`;
    const ids = new Set(rows.map(r => r.id));
    const asks = readdirSync(dir).filter(name => /^\d{4}-\d{2}-\d{2}-.*\.md$/.test(name));
    expect(asks.length).toBeGreaterThan(0);
    const missing = asks.flatMap(name => {
      const refs = readFileSync(`${dir}/${name}`, 'utf8').match(/\bOR-\d+\b/g) ?? [];
      return [...new Set(refs)].filter(id => !ids.has(id)).map(id => `${name} → ${id}`);
    });
    expect(missing).toEqual([]);
  });
  it('formats keyed placements without reordering priority rules', () => {
    const text = readFileSync(FeatureCatalogFormat.file, 'utf8');
    expect(JSON.parse(FeatureCatalogFormat.format(text))).toEqual(JSON.parse(text));
    expect(text).toBe(FeatureCatalogFormat.format(text));
  });
  it('reads both of its table layouts, each id once', () => {
    expect(rows.length).toBeGreaterThan(540);
    expect(rows.find(r => r.id === 'HP-01')).toMatchObject({ pri: 'P1', feature: 'undertakings' });
    expect(rows.find(r => r.id === 'FH-01')).toMatchObject({ pri: 'P2', feature: 'opening' });
    expect(new Set(rows.map(r => r.id)).size).toBe(rows.length);
  });
  // No row is partly (the owner, 20 November): half-done work is split into a closed row and its remainder. The rows
  // still partly are converted by the tribunal; their count only falls (203 on 20 November, 134 after the tribunal).
  it('holds no more rows partly than it did, and lets the count only fall', () => {
    expect(rows.filter(r => r.state === 'partly').length).toBe(0);
  });
  it('places every row on a feature that exists', () => {
    const known = new Set(map.features.map(f => f.id));
    const unplaced = rows.filter(r => !known.has(r.feature)).map(r => r.id);
    expect(unplaced).toEqual([]);
    const targets = [...Object.values(map.byPrefix), ...Object.values(map.rows), ...map.byText.map(([, f]) => f)];
    expect(targets.filter(f => !known.has(f))).toEqual([]);
  });
  // Files the repository holds, not the disk: a builder's worktree has no assets/ (tools/worktree.sh), and a path
  // there is the feature's all the same. A directory is held when a file under it is.
  it('holds every feature to files that exist', () => {
    const files = Bun.spawnSync(['git', 'ls-files', '-z'], { cwd: root }).stdout.toString().split('\0').filter(Boolean);
    const held = new Set(files.flatMap(f => f.split('/').map((_, i, parts) => parts.slice(0, i + 1).join('/'))));
    expect(held.size).toBeGreaterThan(1000);
    const gone = map.features.flatMap(f => f.paths.filter(p => !held.has(p.replace(/\/+$/, ''))).map(p => `${f.id}: ${p}`));
    expect(gone).toEqual([]);
  });
  it('says every spec that proves a met scenario, and not the last alone', () => {
    const several = rows.find(r => r.id === 'OR-12764')!;
    expect([several.state, several.status]).toEqual(['closed', 'met: test/features/interface/your-encyclopedia.pin.test.ts, '
      + 'test/small/party-aside.test.ts, test/small/aim-met-said.test.ts']);
  });
  it('says what a changed file could touch, and what is live there', () => {
    expect(RegisterTickets.touching('web/reader/stage/fight-moves.tsx', map).map(f => f.id)).toContain('fight');
    expect(RegisterTickets.touching('src/rules/spellcasting.ts', map).map(f => f.id)).toContain('spells');
    expect(RegisterTickets.list(rows, 'spells').length).toBeGreaterThan(0);
  });
  it('reads a status by its first words, and a closed row that still says open', () => {
    expect(RegisterTickets.state('**fixed (15 Nov):** it works. Open: the rest')).toEqual({ state: 'closed', loose: true });
    expect(RegisterTickets.state('partly (11 Nov)').state).toBe('partly');
    expect(RegisterTickets.state('duplicate of cb-01').state).toBe('duplicate');
  });
});
