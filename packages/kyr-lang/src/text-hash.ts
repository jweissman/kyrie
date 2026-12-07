import { Caches } from './caches';

// A text's hash and length: two texts alike in both are taken for the same (53 bits, and the length besides). For
// keeping things by a text without keeping the text (the browser's parses, the shared rules' edition); the same in a
// process with a file system and in the browser, which has no node:crypto.
export class TextHash {
  // A long text's hash, kept for the texts last hashed: a module's file is hashed again and again as it is read (its
  // parse's key, the bundle's, the store's), and in a worker begun cold that had been 0.3 s of a country drawn in the
  // page (OR-1138). Kept by the text itself, which the map's own hashing reads natively; a few hundred at most.
  private static readonly kept = Caches.make<string, string>('text hashes', 'kyr', k => Caches.text(k) + 48, 256);
  static readonly long = 4096;
  static of(text: string): string {
    if (text.length < TextHash.long) { return TextHash.hashed(text); }
    const known = TextHash.kept.get(text);
    if (known !== undefined) { return known; }
    const hash = TextHash.hashed(text);
    TextHash.kept.set(text, hash);
    return hash;
  }
  private static hashed(text: string): string {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return `${(4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)}.${text.length.toString(36)}`;
  }
}
