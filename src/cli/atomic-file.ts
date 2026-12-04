import { randomUUID } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export class AtomicFile {
  static async write(target: string, text: string): Promise<void> {
    const temporary = `${target}.${randomUUID()}.tmp`;
    try {
      await mkdir(dirname(target), { recursive: true });
      await writeFile(temporary, text);
      await rename(temporary, target);
    } finally { await rm(temporary, { force: true }); }
  }
}