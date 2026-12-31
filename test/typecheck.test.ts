import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { Typecheck } from '../scripts/typecheck';

// The tree typechecked by its parts (OR-13820, OR-13822), on a tree of nine files, by the very projects and command the
// whole is checked with: an error is said in whichever part a change makes it, and again until it is mended; what a
// change cannot reach is not checked again; and a package may import nothing of the game's. What a declaration
// leaves out is scripts/hidden-types'.
const pack = (name: string, dependencies = {}) => JSON.stringify({ name, exports: { '.': './src/index.ts' }, dependencies });
const tree: Record<string, string> = {
  'tsconfig.json': JSON.stringify({ compilerOptions: { target: 'ESNext', module: 'Preserve', strict: true, types: [],
    moduleResolution: 'bundler', noEmit: true, skipLibCheck: true } }),
  // Beneath by its name, and not by the alphabet: a package's part comes after those it names.
  'packages/alpha/package.json': pack('alpha', { zeta: 'workspace:*' }),
  'packages/alpha/tsconfig.json': '{ "extends": "../../tsconfig.json" }',
  'packages/alpha/src/index.ts': 'import { zeta } from \'zeta\';\nexport const alpha: number = zeta;\n',
  'packages/zeta/package.json': pack('zeta'),
  'packages/zeta/tsconfig.json': '{ "extends": "../../tsconfig.json" }',
  'packages/zeta/src/index.ts': 'export const zeta = 1;\n',
  'packages/zeta/test/zeta.test.ts': 'import { zeta } from \'../src/index\';\nexport const held: number = zeta;\n',
  'data/table.json': '{ "rows": 3 }',
  'src/hub.ts': 'import { alpha } from \'alpha\';\nimport table from \'../data/table.json\';\n'
    + 'export class Hub { static read(): number { return alpha + table.rows; } }\n',
  'web/page.ts': 'import { Hub } from \'../src/hub\';\nexport const drawn: number = Hub.read();\n',
  'scripts/tool.ts': 'import { Hub } from \'../src/hub\';\nexport const told: number = Hub.read();\n',
  'test/small/hub.test.ts': 'import { Hub } from \'../../src/hub\';\nexport const small: number = Hub.read();\n',
  'test/tool.test.ts': 'import { told } from \'../scripts/tool\';\nexport const spec: number = told;\n',
};
describe('the parts of the tree itself', () => {
  it('hold every file of it once, but for the shapes each reads', () => {
    const files = ['*.{ts,tsx,mts}', '{src,web,scripts,test,packages}/**/*.{ts,tsx,mts}']
      .flatMap(p => [...new Bun.Glob(p).scanSync('.')]).filter(f => !f.includes('node_modules/'));
    const held = new Typecheck().parts().flatMap(p => p.files), all = new Set(held), seen = new Set<string>();
    expect(files.length).toBeGreaterThan(6000);
    expect(files.filter(f => !all.has(f))).toEqual([]);
    expect(held.filter(f => !f.endsWith('.d.ts') && (seen.has(f) || !seen.add(f)))).toEqual([]);
  });
});
describe('the typecheck by parts', () => {
  let dir = '';
  const write = (file: string, text: string) => {
    mkdirSync(join(dir, dirname(file)), { recursive: true });
    writeFileSync(join(dir, file), text);
  };
  const check = () => {
    const typecheck = new Typecheck(dir);
    typecheck.write();
    const run = Bun.spawnSync([...typecheck.command(), '--verbose'], { cwd: dir }), said = run.stdout.toString();
    return { red: run.exitCode !== 0,
      errors: [...said.matchAll(/^(\S+\.ts)\(.*error (TS\d+)/gm)].map(m => `${m[1]} ${m[2]}`).sort(),
      built: [...said.matchAll(/Building project '[^']*parts\/([\w/-]+)\.json'/g)].map(m => m[1]!).filter(p => p !== 'whole') };
  };
  const changed = (file: string, from: string, to: string) => {
    write(file, tree[file]!.replace(from, to));
    return check();
  };
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'typecheck-'));
    for (const [file, text] of Object.entries(tree)) { write(file, text); }
    mkdirSync(join(dir, 'node_modules'));
    for (const p of ['alpha', 'zeta']) { symlinkSync(join(dir, 'packages', p), join(dir, 'node_modules', p)); }
    expect(check()).toEqual({ red: false, errors: [],
      built: ['packages/zeta', 'packages/alpha', 'sources', 'tools', 'small', 'specs', 'packages/zeta-specs'] });
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('checks nothing again where nothing changed, and a change of a body where it was made alone', () => {
    expect(check().built).toEqual([]);
    expect(changed('src/hub.ts', 'alpha + table.rows', 'table.rows')).toEqual({ red: false, errors: [], built: ['sources'] });
    expect(changed('src/hub.ts', 'return alpha', 'return `${alpha}`').errors).toEqual(['src/hub.ts TS2322']);
    write('src/hub.ts', tree['src/hub.ts']!);
    expect(check().red).toBe(false);
  });
  it('says every error a change makes in the parts above, and again until it is mended', () => {
    for (let n = 0; n < 2; n++) {
      expect(changed('src/hub.ts', 'number { return alpha', 'string { return `${alpha}`').errors)
        .toEqual(['scripts/tool.ts TS2322', 'test/small/hub.test.ts TS2322', 'web/page.ts TS2322']);
    }
    write('src/hub.ts', tree['src/hub.ts']!);
    expect(check()).toMatchObject({ red: false, errors: [] });
    expect(changed('packages/zeta/src/index.ts', '1', '\'one\'').errors)
      .toEqual(['packages/alpha/src/index.ts TS2322', 'packages/zeta/test/zeta.test.ts TS2322']);
    write('packages/zeta/src/index.ts', tree['packages/zeta/src/index.ts']!);
    expect(check().red).toBe(false);
  });
  it('refuses a package an import of the game\'s', () => {
    write('packages/zeta/src/more.ts', 'export { Hub } from \'../../../src/hub\';\n');
    expect(check()).toMatchObject({ red: true });
    rmSync(join(dir, 'packages/zeta/src/more.ts'));
    expect(check()).toMatchObject({ red: false, errors: [] });
  });
});
