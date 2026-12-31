// What the site ships of the authored world, the parses (ParsePack) and the texts (AuthoredTexts), held as the bytes it
// is written in and each entry read as it is asked for. Read all at once, the parses were 16 MB of a page's engine for
// as long as it ran and the texts some 39, for some that a life asks once and most that it never does (OR-14084). The
// bytes stay: a second life begun in the page, and a story near taken up late, ask for them again, and whoever asks
// keeps what it is given within the caches' budget (ParseCache).
export class PackedLines<T> {
  private constructor(private readonly bytes: Uint8Array,
    private readonly lines: ReadonlyMap<string, [number, number]>) {}
  // As JSON, an entry to a line: no line breaks within one, for JSON writes a text's own as \n.
  static written(entries: readonly (readonly [key: string, json: string])[]): string {
    return `{\n${entries.map(([key, json]) => `${JSON.stringify(key)}:${json}`).join(',\n')}${entries.length ? '\n' : ''}}`;
  }
  // Of that, or of a script that gives it a name. One cut short, or that is something else, is refused.
  static of<T>(written: string | Uint8Array): PackedLines<T> {
    const bytes = typeof written === 'string' ? new TextEncoder().encode(written) : written, said = new TextDecoder();
    const lines = new Map<string, [number, number]>();
    const [line, quote, comma, end] = [...'\n",}'].map(c => c.charCodeAt(0));
    let from = bytes.indexOf(line!) + 1;
    while (from && bytes[from] === quote) {
      const to = bytes.indexOf(line!, from), named = bytes.indexOf(quote!, from + 1);
      if (to < 0) { break; }
      lines.set(said.decode(bytes.subarray(from + 1, named)), [named + 2, bytes[to - 1] === comma ? to - 1 : to]);
      from = to + 1;
    }
    if (!from || bytes[from] !== end) { throw new Error('These texts were packed by an older build: run scripts/bootstrap-artifacts.sh'); }
    return new PackedLines<T>(bytes, lines);
  }
  get size(): number { return this.lines.size; }
  // Read afresh, and the asker's own.
  get(key: string): T | undefined {
    const at = this.lines.get(key);
    return at && JSON.parse(new TextDecoder().decode(this.bytes.subarray(...at))) as T;
  }
}
