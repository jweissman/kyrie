import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';

// A place's own line never tells of a thing that stands there and says for itself how it stands (OR-12760): the page
// tells both, one under the other, and the place's goes on saying it once the thing has changed. A careful reader
// (v3-13, P95) was told twice of the great clock open on the clockmaker's bench, and with the clock hung over the
// shrine's door the shop would have told of it on the bench still. Read from the files as they are written.
class SaidTwice {
  private static readonly slight = new Set(('all and are but for from had has have her his into its not off one out over that the '
    + 'their them then there they this under was were when where which who with').split(' '));
  private static words(t: string): Set<string> {
    return new Set((t.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter(w => !this.slight.has(w)));
  }
  private static sentences(t: string): Set<string>[] { return t.split(/(?<=[.!?])\s+/).map(s => this.words(s)); }
  // Two sentences that say the same: three words of meaning shared, or most of the shorter's.
  private static same(a: Set<string>, b: Set<string>): boolean {
    const n = a.intersection(b).size;
    return n >= 3 || (n >= 2 && n >= 0.6 * a.size);
  }
  static of(kyr: string): string[] {
    const scenes = [...kyr.matchAll(/Observe \S+ at (\S+) as fixture when true "([^"]+)"/g)];
    return [...kyr.matchAll(/Thing (\S+) "[^"]+" at (\S+) \{(.*?)\n\s*\}/gs)].flatMap(([, thing, at, body]) => {
      const said = scenes.filter(s => s[1] === at).flatMap(s => this.sentences(s[2]!));
      return [...body!.matchAll(/State (\S+) "([^"]+)"/g)]
        .filter(s => this.sentences(s[2]!).some(a => said.some(b => this.same(a, b)))).map(s => `${thing} ${s[1]}`);
    });
  }
}
describe('a place and what stands in it', () => {
  it('are told apart, each thing by its own line alone', async () => {
    const twice: string[] = [];
    for await (const f of new Glob('data/**/*.{kyr,kyrt}').scan('.')) {
      twice.push(...SaidTwice.of(await Bun.file(f).text()).map(s => `${f}: ${s}`));
    }
    expect(twice).toEqual([]);
  });
  it('are caught where the place tells it too', () => {
    expect(SaidTwice.of(`Observe scene at shop as fixture when true "Clocks cover every wall. On the bench a great clock lies open.".
      Thing clock "the last clock" at shop {
        State open "The great clock lies open on the bench.".
        State hung "The last clock hangs over the shrine's door.".
      }`)).toEqual(['clock open']);
  });
});
