// A text's hash and length: two texts alike in both are taken for the same (53 bits, and the length besides). For
// keeping things by a text without keeping the text (the browser's parses, the shared rules' edition); the same in a
// process with a file system and in the browser, which has no node:crypto.
export class TextHash {
  // A text's hash, worked out each time: a memo of the long texts last hashed held 42 MB and saved no measurable time
  // (cache-spike.md, 7 December).
  static of(text: string): string { return TextHash.hashed(text); }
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
