// The page's channel (the owner, 4 December): the release at the site's root, published only when beta's readiness
// and the smoke allow it, and /next/ beside it, following main. Both are served from one origin, and there is no
// save-compatibility promise between versions, so a game kept by one is never read by the other: each name the page
// keeps in the browser carries its channel ('' at the root, '.next' under /next/). The release, an older build,
// keeps the names it always had.
export class Channel {
  static suffix(path = globalThis.location?.pathname ?? ''): string { return /\/next\//.test(path) ? '.next' : ''; }
  static named(name: string, path?: string): string { return `${name}${this.suffix(path)}`; }
}
