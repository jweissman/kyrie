// Which page a blind session opens, and which world its about.txt says it played (blind-page.ts). A world asked for is
// the game's own page's to read: the front page's doors carry nothing of the address on, and a run asked for tovenalu
// there had played a world drawn anew, its about.txt saying tovenalu (careful-reader-v3-14; OR-12963).
export class BlindAddress {
  // at: a deployed address, the front page of its site or one of its pages; world: the world asked for, or none.
  static page(at: string, world: string): URL {
    const url = new URL(at);
    if (!world) { return url; }
    const page = url.pathname.endsWith('/') || url.pathname.endsWith('/index.html') ? new URL('mono.html', url) : url;
    page.searchParams.set('world', world);
    return page;
  }
  // What about.txt says once the life is kept: the world played by the life's own word, what was asked for being only
  // what was asked for.
  static played(about: string, transcript: string): string {
    const { seed } = JSON.parse(transcript) as { seed?: string };
    return `${about.replace(/^played: .*\n/m, '')}played: ${seed ?? 'no world of a seed'}\n`;
  }
}
