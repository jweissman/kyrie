import { afterAll, describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AuthorServe } from '../../scripts/author-serve';

// The author's server's reload (OR-9994): a record changed under data/ builds the books again in a process of its own,
// the stamp the page watches moves, and the book served holds the change; its place told to the page at run time. A
// checkout of its own in a temporary directory, its books' builder a few lines, so that no file of the repository is
// touched (the real books' rebuild is measured by hand: some two seconds, said in OR-9994's scenario).
const root = mkdtempSync(join(tmpdir(), 'kyrie-author-'));
afterAll(() => { rmSync(root, { recursive: true, force: true }); });
mkdirSync(join(root, 'data'), { recursive: true });
mkdirSync(join(root, 'scripts'), { recursive: true });
writeFileSync(join(root, 'data/beasts.json'), '{ "wolf": "a grey wolf" }\n');
writeFileSync(join(root, 'scripts/author-books.ts'), [
  "import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';",
  "import { join } from 'node:path';",
  "const out = process.argv[2]!, root = join(import.meta.dir, '..');",
  "mkdirSync(join(out, 'encyclopedia'), { recursive: true });",
  "writeFileSync(join(out, 'encyclopedia/book.js'), `self.kyrieBook=${readFileSync(join(root, 'data/beasts.json'), 'utf8')}`);",
].join('\n'));
const served = async (serve: AuthorServe, path: string) => (await serve.respond(new Request(`http://localhost${path}`))).text();
describe('the author\'s server', () => {
  it('builds the books again when a record changes, and serves the change under a new stamp', async () => {
    const serve = new AuthorServe(join(root, 'out'), root);
    await serve.books();
    expect(await served(serve, '/encyclopedia/book.js')).toContain('a grey wolf');
    const before = await served(serve, '/__stamp'), watcher = serve.watch();
    try {
      await Bun.sleep(50);
      writeFileSync(join(root, 'data/beasts.json'), '{ "wolf": "a black wolf" }\n');
      for (let i = 0; i < 200 && serve.now === before; i++) { await Bun.sleep(25); }
      expect(await served(serve, '/__stamp')).not.toBe(before);
      expect(await served(serve, '/encyclopedia/book.js')).toContain('a black wolf');
    } finally { watcher.close(); }
  });
  it('tells the page where the checkout is, and the WSL distribution where it is one', async () => {
    const serve = new AuthorServe(join(root, 'out'), root), was = process.env.WSL_DISTRO_NAME;
    try {
      process.env.WSL_DISTRO_NAME = 'Some-Distro';
      expect(JSON.parse(await served(serve, '/__author'))).toEqual({ root, distro: 'Some-Distro' });
      delete process.env.WSL_DISTRO_NAME;
      expect(JSON.parse(await served(serve, '/__author'))).toEqual({ root });
    } finally {
      if (was === undefined) { delete process.env.WSL_DISTRO_NAME; } else { process.env.WSL_DISTRO_NAME = was; }
    }
  });
});
