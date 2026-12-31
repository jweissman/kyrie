import type { Module } from 'kyr-lang';

// The parses the site ships (ParsePack), held as the bytes they are written in and each read as it is asked for. Read
// all at once, they were 16 MB of a page's engine for as long as it ran, beside their text, for some that a life asks
// once and most that it never does (OR-14084). The bytes stay: a second life begun in the page, and a story near taken
// up late, ask for them again, and whoever asks keeps what it is given within the caches' budget (ParseCache).
export class PackedParses {
  private constructor(private readonly bytes: Uint8Array,
    private readonly lines: ReadonlyMap<string, [number, number]>) {}
  // As JSON, an entry to a line: no line breaks within one, for JSON writes a text's own as \n.
  static written(entries: readonly (readonly [hash: string, json: string])[]): string {
    return `{\n${entries.map(([hash, json]) => `${JSON.stringify(hash)}:${json}`).join(',\n')}\n}`;
  }
  static of(text: string): PackedParses {
    const bytes = new TextEncoder().encode(text), lines = new Map<string, [number, number]>(), said = new TextDecoder();
    const [line, quote, comma] = ['\n', '"', ','].map(c => c.charCodeAt(0)) as [number, number, number];
    for (let from = bytes.indexOf(line) + 1; from; ) {
      const to = bytes.indexOf(line, from);
      if (to < 0) { break; }
      const named = bytes.indexOf(quote, from + 1);
      lines.set(said.decode(bytes.subarray(from + 1, named)), [named + 2, bytes[to - 1] === comma ? to - 1 : to]);
      from = to + 1;
    }
    if (!lines.size) { throw new Error('These are not the packed parses'); }
    return new PackedParses(bytes, lines);
  }
  get size(): number { return this.lines.size; }
  // Read afresh, and the asker's own.
  get(hash: string): Module | undefined {
    const at = this.lines.get(hash);
    return at && JSON.parse(new TextDecoder().decode(this.bytes.subarray(...at))) as Module;
  }
}
