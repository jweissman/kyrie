import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { MemoryBundleSource } from '../../src/campaign/memory-bundle-source';
import { ModuleSymbols } from '../../src/campaign/module-symbols';
import { describe, expect, it } from 'bun:test';
import { CompiledModules, type Compiled } from '../../src/campaign/compiled-modules';
import type { Module, SemanticRecord } from 'kyr-lang';

// A module compiled before is kept by its texts, not by where its files were: one loading names a country's files
// absolutely, another from where it runs. Taken again, its semantic records say this loading's own files, and the one
// kept is not changed (the AX-04 harness, red only on CI's kept store: wren's situations filed under the other's path).
describe('a module compiled before', () => {
  const record = (file: string) => ({ id: 'situation:region/lost', kind: 'situation', name: 'lost', words: 'lost',
    span: { line: 3, column: 3, file }, participants: [], phases: [] }) as unknown as SemanticRecord;
  const kept: Compiled = { id: 'region', told: [], files: ['world-wren/region/company.kyr'],
    module: { id: 'region', semantic: [record('world-wren/region/company.kyr')] } as unknown as Module };
  it('gives a player the same source span from the installed tree and the bundled files', () => {
    const path = 'data/world/region.kyr', disk = NodeBundleSource.shared;
    const local = { ...kept.module, semantic: [record(disk.resolve(path))] };
    const browser = { ...kept.module, semantic: [record(path)] };
    const original = local.semantic[0]!;
    ModuleSymbols.portable(local, disk, [{ path: disk.resolve(path), text: '' }], 'region');
    ModuleSymbols.portable(browser, new MemoryBundleSource({}), [{ path, text: '' }], 'region');
    expect(JSON.stringify(local.semantic)).toBe(JSON.stringify(browser.semantic));
    expect(local.semantic[0]?.span?.file).toBe(path);
    expect(original.span?.file).toBe(disk.resolve(path));
  });
  it('says its records are of the files this loading read', () => {
    const now = CompiledModules.filed(kept, ['/runner/world-wren/region/company.kyr']);
    expect(now.semantic!.map(r => r.span?.file)).toEqual(['/runner/world-wren/region/company.kyr']);
    expect(kept.module.semantic![0]!.span?.file).toBe('world-wren/region/company.kyr');
  });
  it('is the one kept where its files are named as they were', () => {
    expect(CompiledModules.filed(kept, ['world-wren/region/company.kyr'])).toBe(kept.module);
  });
});
