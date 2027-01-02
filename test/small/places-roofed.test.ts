import { describe, expect, it } from 'bun:test';

// A place under a roof is said to be indoors, or a street of its town is painted for it in the fog (OR-14401).
describe('the places of the adventures that are out of doors', () => {
  it('are none that their own pages call a shop or a room', async () => {
    const roofed = /^[^.]*? is a (?:[a-z]+ ){0,3}(?:shop|room|parlour|kitchen|cellar|chamber|taproom)\b/;
    const wrong: string[] = [], texts = new Map<string, string>();
    for await (const f of new Bun.Glob('data/adventures/**/*.{kyr,scene}').scan()) {
      const of = f.split('/')[2]!;
      texts.set(of, `${texts.get(of) ?? ''}\n${await Bun.file(f).text()}`);
    }
    for (const [of, text] of texts) {
      const said = [...text.matchAll(/[*"]([^*"\n]{20,})/g)].map(m => m[1]!);
      for (const [, id, name] of text.matchAll(/Place (\w+) "([^"]+)" is room[^.\n]*outdoors/g)) {
        const own = name!.replace(/^the /i, '').toLowerCase();
        if (said.some(l => l.toLowerCase().replace(/^the /, '').startsWith(`${own} is a `) && roofed.test(l))) {
          wrong.push(`${of}: ${id}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});
