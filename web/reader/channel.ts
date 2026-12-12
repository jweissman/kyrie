// The page's channel (the owner, 4 December): the release at the site's root, published only when beta's readiness
// and the smoke allow it, and /next/ beside it, following main. Both are served from one origin, and there is no
// save-compatibility promise between versions, so a game kept by one is never read by the other: each name the page
// keeps in the browser carries its channel ('' at the root, '.next' under /next/). The release, an older build,
// keeps the names it always had.
// And each world keeps its own (the owner, 15 December: Tethys chosen at the door had opened Westernesse's kept game):
// a page opened on a campaign of its own (?campaign=, the door's way into a world) keeps its games under that
// campaign's name, so that one world's game is never continued, or replaced, by another's.
export class Channel {
  static suffix(path = globalThis.location?.pathname ?? '', search = globalThis.location?.search ?? ''): string {
    return `${/\/next\//.test(path) ? '.next' : ''}${Channel.world(search)}`;
  }
  static named(name: string, path?: string, search?: string): string { return `${name}${this.suffix(path, search)}`; }
  // The campaign the address opens, by its file's name ("tethys" of data/campaigns/tethys.campaign.json), as a suffix.
  static world(search: string): string {
    const asked = new URLSearchParams(search).get('campaign');
    const name = asked?.split('/').pop()?.replace(/\.campaign\.json$/, '').replace(/[^a-z0-9-]/gi, '');
    return name ? `.${name.toLowerCase()}` : '';
  }
}
