import { open, rename, rm, writeFile } from 'node:fs/promises';

// A file kept whole or not at all: written beside its place, flushed to the disk, and put there by one rename. Stopped
// anywhere before that, what stood there last still stands, and the half written is another file that nobody reads.
// flush: false for one that can be made again from the others (the rooms' index).
export class KeptFile {
  static async write(path: string, text: string, flush = true): Promise<void> {
    const temporary = `${path}.${crypto.randomUUID()}.tmp`;
    try {
      await writeFile(temporary, text, { mode: 0o600, flush });
      await rename(temporary, path);
    } catch (error) {
      await rm(temporary, { force: true }).catch(() => undefined);
      throw error;
    }
  }
  // The names in a directory put on the disk too: what was renamed there is there before anything written after this.
  static async settled(directory: string): Promise<void> {
    const folder = await open(directory, 'r');
    try { await folder.sync(); } finally { await folder.close(); }
  }
  static absent(error: unknown): boolean { return (error as NodeJS.ErrnoException).code === 'ENOENT'; }
}
