import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { TypecheckFast } from '../scripts/typecheck-fast';

// The inner loop's typecheck keeps what it found and checks what changed (OR-13820). On a project of three files, by
// the very command the tree is checked with: what is kept never hides an error, wherever a change makes one, and an
// edit that changes no declaration is checked where it was made alone. The whole tree is checked afresh on every push.
const project = {
  'tsconfig.json': JSON.stringify({ compilerOptions: { target: 'ESNext', module: 'Preserve', strict: true, types: [],
    moduleResolution: 'bundler', noEmit: true, skipLibCheck: true }, include: ['*.ts'] }),
  'hub.ts': 'export class Hub { static read(): number { return 1; } }\n',
  'caller.ts': 'import { Hub } from \'./hub\';\nexport const said: number = Hub.read();\n',
  'apart.ts': 'export const apart = 1;\n',
};
describe('the typecheck of what changed', () => {
  let dir = '';
  const write = (file: string, text: string) => writeFileSync(join(dir, file), text);
  const check = () => {
    const [, , ...rest] = TypecheckFast.command('root');
    const run = Bun.spawnSync([resolve('node_modules/.bin/tsgo'), ...rest, '--extendedDiagnostics'], { cwd: dir });
    const said = run.stdout.toString();
    const errors = [...said.matchAll(/^(\w+\.ts)\(.*error (TS\d+)/gm)].map(m => `${m[1]} ${m[2]}`);
    return { red: run.exitCode !== 0, errors, types: Number(/^Types:\s+(\d+)/m.exec(said)?.[1]) };
  };
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'typecheck-fast-'));
    mkdirSync(join(dir, TypecheckFast.kept), { recursive: true });
    for (const [file, text] of Object.entries(project)) { write(file, text); }
    expect(check().errors).toEqual([]);
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('says an error where a change to another file makes one, and again until it is mended', () => {
    write('hub.ts', project['hub.ts'].replace('number { return 1', 'string { return \'1\''));
    for (let n = 0; n < 2; n++) { expect(check()).toMatchObject({ red: true, errors: ['caller.ts TS2322'] }); }
    write('hub.ts', project['hub.ts']);
    expect(check()).toMatchObject({ red: false, errors: [] });
  });

  // The first edit of a file since everything was checked: without the declarations written out it went to each caller.
  it('reads nobody who calls it where a body alone changed', () => {
    const typesAfter = (hub: string) => {
      write('hub.ts', project['hub.ts']);
      rmSync(join(dir, TypecheckFast.kept), { recursive: true });
      check();
      write('hub.ts', hub);
      const { red, types } = check();
      expect(red).toBe(false);
      return types;
    };
    const declared = typesAfter(project['hub.ts'].replace('{ static', '{ static readonly also = 1; static'));
    expect(typesAfter(project['hub.ts'].replace('return 1', 'return 2'))).toBeLessThan(declared - 1);
    write('hub.ts', project['hub.ts'].replace('return 1', 'return \'one\''));
    expect(check().errors).toEqual(['hub.ts TS2322']);
  });
});
