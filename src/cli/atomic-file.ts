import { randomUUID } from 'node:crypto';
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export class AtomicFile {
  static writeSync(target: string, text: string): void {
    const temporary = `${target}.${randomUUID()}.tmp`;
    try {
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(temporary, text);
      renameSync(temporary, target);
    } finally { rmSync(temporary, { force: true }); }
  }
  static async write(target: string, text: string): Promise<void> {
    const temporary = `${target}.${randomUUID()}.tmp`;
    try {
      await mkdir(dirname(target), { recursive: true });
      await writeFile(temporary, text);
      await rename(temporary, target);
    } finally { await rm(temporary, { force: true }); }
  }
}