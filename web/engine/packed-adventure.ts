import { inflateSync, strFromU8 } from 'fflate';

// The worker is one script even from a file. Keep an adventure compressed in that script
// until the source asks for one of its files. The path list and the texts share their order.
export class PackedAdventure {
  static readonly prefix = '\0deflate:';
  private texts?: string[];
  private constructor(private readonly encoded: string) {}
  static open(key: string, encoded: string, into: Record<string, string | (() => string)>): void {
    const paths = JSON.parse(key.slice(this.prefix.length)) as string[], book = new PackedAdventure(encoded);
    for (const [i, path] of paths.entries()) { into[path] = book.read.bind(book, i); }
  }
  private read(index: number): string {
    this.texts ??= this.unpack();
    return this.texts[index]!;
  }
  private unpack(): string[] {
    const raw = atob(this.encoded), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) { bytes[i] = raw.charCodeAt(i); }
    return JSON.parse(strFromU8(inflateSync(bytes))) as string[];
  }
}
