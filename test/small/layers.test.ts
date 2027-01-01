import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { Layers, type Layer } from '../../scripts/layers';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { RatchetEdges } from '../../scripts/ratchet-edges';

interface Told {
  files: string[]; ignore: string[]; allow: Record<Layer, Layer[]>; modules: Record<string, string | string[]>;
}

// The layers held (MT-16): Kyr the language, the runtime, a generic player that knows no setting, the setting's
// modules, each importing only from those beneath it. Today's wrong-way imports are the baseline; a new one fails
// here, and one gone leaves the ledger at the landing (scripts/ratchets.ts update), so that the count only falls.
describe('the layers', () => {
  const kept = RatchetEdges.present(Ratchets.group('layers'));
  const now = Layers.edges();
  it('gain no import that goes the wrong way', () => {
    expect(now.filter(e => !kept.includes(e))).toEqual([]);
  });
  it('leave the cartographer alone: rooms, ways and hints in, a plan out, and nothing of the game or the language', () => {
    expect(Layers.outside('packages/kyr-cartographer/src')).toEqual([]);
    expect(Layers.outside('src/topology')).toContain('src/topology/floor-plans.ts -> kyr-cartographer');
  });
  // Whatever runs a world may be a page, which has no disk (DR-636): what reads one is the boots' and the tools'.
  it('leave the runtime no disk and no process to ask', () => {
    const runtime = Layers.files(`${Layers.root}/src`).filter(f => Layers.of(relative(Layers.root, f)) === 'runtime');
    expect(runtime.length).toBeGreaterThan(400);
    expect(runtime.filter(f => /from 'node:|from 'bun'|\bprocess\.(env|cwd|argv)\b|import\.meta\.dir/
      .test(readFileSync(f, 'utf8').replace(/\/\/.*$/gm, ''))).map(f => relative(Layers.root, f))).toEqual([]);
  });
  it('place each unit by its folder, and allow only downward', () => {
    expect(['packages/kyr-lang/src/module.ts', 'src/campaign/campaign.ts', 'src/ui/glance.ts', 'src/world/countries.ts',
      'web/reader/reader-app.tsx'].map(p => Layers.of(p))).toEqual(['lang', 'runtime', 'player', 'setting', 'client']);
    const pairs = [['player', 'runtime'], ['player', 'setting'], ['lang', 'runtime'], ['setting', 'runtime'],
      ['client', 'setting']] as const;
    expect(pairs.map(([a, b]) => Layers.allowed(a, b))).toEqual([true, false, false, true, true]);
  });
  // Haystack is told the five layers in its own file, the first pattern that matches a path naming its layer
  // (.haystack, boundary.layers; DR-421). src/topology had been the runtime's here and nobody's there.
  it('are the same to haystack, path by path', () => {
    const { boundary } = Bun.TOML.parse(readFileSync('.haystack', 'utf8')) as { boundary: { layers: Told } };
    const { files, ignore, allow, modules } = boundary.layers, order = Object.entries(modules);
    const matches = (globs: string | string[], path: string) => [globs].flat().some(g => new Bun.Glob(g).match(path));
    const told = (path: string) => order.find(([, globs]) => matches(globs, path))?.[0];
    const paths = Layers.seen.flatMap(d => Layers.files(`${Layers.root}/${d}`)).map(f => relative(Layers.root, f));
    expect(paths.length).toBeGreaterThan(1500);
    expect(paths.filter(p => !matches(files, p) || matches(ignore, p))).toEqual([]);
    expect(paths.filter(p => told(p) !== Layers.of(p)).map(p => `${p}: ${told(p)} there, ${Layers.of(p)} here`)).toEqual([]);
    const layers = Object.keys(Layers.rank) as Layer[];
    expect(Object.keys(allow).sort()).toEqual([...layers].sort());
    for (const a of layers) {
      expect([a, ...allow[a].toSorted()]).toEqual([a, ...layers.filter(b => b !== a && Layers.allowed(a, b)).sort()]);
    }
  });
});
