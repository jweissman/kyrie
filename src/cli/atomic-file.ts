import { randomUUID } from 'node:crypto';
import { rename, rm, writeFile } from 'node:fs/promises';

export class AtomicFile {
  static async write(target: string, text: string): Promise<void> {
    const temporary = `${target}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, text);
      await rename(temporary, target);
    } finally { await rm(temporary, { force: true }); }
  }
}