// A front matter's entry said over more than one line (OR-11118). A line set in below an entry goes on with it:
//   unclocked: the market's man may search no house, and sits there
//     until somebody talks
// and where the entry's own line says nothing, each line set in is one of a list, `name: words` being `name (words)`:
//   bound:
//     home: the house, a place
//     near: somebody in the town, or nobody
// So a list reads as a glossary does, a line each, and is read as the one line it stands for:
// `bound: home (the house, a place), near (somebody in the town, or nobody)`.
export class FrontMatter {
  static value(own: string, more: readonly string[]): string {
    const first = own.trim(), lines = more.map(m => m.trim());
    return first ? [first, ...lines].join(' ') : lines.map(l => this.item(l)).join(', ');
  }
  // The line a text says an entry at (its first is 1), or, where it is a list set in below, the one that names this.
  static line(text: string, key: string, name?: string): number {
    const lines = text.split('\n'), at = lines.findIndex(l => l.startsWith(`${key}:`));
    for (let i = at + 1; name && /^[ \t]+\S/.test(lines[i] ?? ''); i++) {
      if (lines[i]!.trimStart().split(/[ :,(]/)[0] === name) { return i + 1; }
    }
    return at + 1;
  }
  private static item(line: string): string {
    const m = /^([^(),:]+):\s+(.+)$/.exec(line);
    return m ? `${m[1]!.trim()} (${m[2]!.trim()})` : line;
  }
}
