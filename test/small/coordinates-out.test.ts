import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { CoordinatesOut } from '../../scripts/coordinates-out';

// No Place says where on a map it is (the owner, 25 December, on the bible's own example: "I thought we got rid of
// those and it was all topology"; DR-426, OR-9202). The language refuses one in whatever it reads (kyr-lang's
// world-constructs); what it never reads, a manual's example and the Kyr the scaffold writes, is held here, with the
// script that takes them out of an adventure written before.
class Where {
  // (Written apart, so that the script leaves this file as it is.)
  static readonly at = 'at';
  static out(kyr: string): string { return CoordinatesOut.of(kyr.replaceAll('@', this.at)).text; }
}
describe('a Place without a coordinate', () => {
  it('is what the script makes of one with: in a module, a template, and a string of Kyr', () => {
    expect(Where.out('Place a "A, at 1, 2" is room within b @ 1, -2 outdoors. Place c "C" is level within b @ 0, 4.'))
      .toBe('Place a "A, at 1, 2" is room within b outdoors. Place c "C" is level within b.');
    expect(Where.out('Place {e} "the hut on {water}" is room within {within} @ {x}, {y}{!seen}.'))
      .toBe('Place {e} "the hut on {water}" is room within {within}{!seen}.');
    expect(Where.out('`Place t${c} "${n[0]}" is room within ${wild} @ ${c % W}, ${Math.floor(c / W)} indoors.`'))
      .toBe('`Place t${c} "${n[0]}" is room within ${wild} indoors.`');
    expect(CoordinatesOut.pieces("replace('is room @ 0, 0 outdoors', 'is room within a @ 0, 0')".replaceAll('@', Where.at)))
      .toEqual({ text: "replace('is room outdoors', 'is room within a')", gone: 2 });
    const kept = 'Person wat "Wat" at hall. The rows, at 1280, 820 and 390.';
    expect(CoordinatesOut.of(kept)).toEqual({ text: kept, gone: 0 });
    expect(CoordinatesOut.pieces(kept)).toEqual({ text: kept, gone: 0 });
  });
  it('is all the books, the scaffold and the data have', () => {
    const files = CoordinatesOut.files(['doc/BIBLE.md', 'doc/dev', 'packages/kyr-lang/README.md', 'packages/kyr-lang/doc',
      'packages/kyr-lang/src', 'src/cli', 'src/world', 'data']);
    expect(files.length).toBeGreaterThan(500);
    expect(files.filter(f => CoordinatesOut.of(readFileSync(f, 'utf8')).gone)).toEqual([]);
  });
});
