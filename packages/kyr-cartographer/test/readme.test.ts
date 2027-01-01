import { expect, it } from 'bun:test';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// The example on the package's page is the first thing a reader copies.
it('the page\'s example lays a floor that is true, and paints and names it', async () => {
  const [example] = /(?<=```ts\n)[^]*?(?=```)/.exec(readFileSync(join(import.meta.dir, '../README.md'), 'utf8'))!;
  const at = join(import.meta.dir, `readme-example-${process.pid}.ts`);
  writeFileSync(at, `${example.replace("'kyr-cartographer'", "'../src/index'")}\nexport { names, picture, plan, wrong };\n`);
  try {
    const { names, picture, plan, wrong } = await import(at) as { names: { text: string }[]; wrong: string[];
      picture: { wide: number; tall: number; rgba: { length: number } }; plan: { rooms: { id: string }[] } };
    expect([wrong, plan.rooms.map(r => r.id)]).toEqual([[], ['porch', 'nave']]);
    expect([picture.rgba.length, JSON.stringify(names).includes('The nave')]).toEqual([picture.wide * picture.tall * 4, true]);
  } finally { rmSync(at); }
});
