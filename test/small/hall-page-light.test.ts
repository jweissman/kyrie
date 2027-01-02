import { expect, test } from 'bun:test';
import { dirname, join, relative } from 'node:path';

const root = join(import.meta.dir, '../..'), scan = new Bun.Transpiler({ loader: 'ts' });
// What a file of the tree brings with it, types left out.
const brings = async (file: string): Promise<string[]> => scan.scanImports(await Bun.file(file).text())
  .filter(i => i.path.startsWith('.')).map(i => `${join(dirname(file), i.path)}.ts`);

// Whoever opens the hall waits for its page first, and the rules are the worker's (1 January: one import of the words
// of the arts of arms brought the rules with it, and the whole language, and the page was five times as large).
test('the page of the hall brings none of the rules of a fight with it', async () => {
  const from = join(root, 'web/arenas/hall/hall-main.ts'), came = new Map([[from, '']]);
  for (const file of came.keys()) {
    if (!await Bun.file(file).exists()) { continue; }
    for (const next of await brings(file)) { if (!came.has(next)) { came.set(next, file); } }
  }
  expect(came.size).toBeGreaterThan(60);
  for (const not of ['src/survival/hall-rules.ts', 'src/survival/hall-fight.ts', 'src/effects.ts']) {
    const by = came.get(join(root, not));
    expect([not, by && relative(root, by)]).toEqual([not, undefined]);
  }
});
