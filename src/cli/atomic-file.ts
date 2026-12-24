import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

// A file written whole or not at all, and left alone where it says the same already: a spec generating into the tree
// (test/small/perk-map) had put a temporary file there while others beside it read the tree's hash (OR-10827).
export class AtomicFile {
  private static same(target: string, text: string): boolean {
    return existsSync(target) && readFileSync(target, 'utf8') === text;
  }
  static writeSync(target: string, text: string): void {
    if (this.same(target, text)) { return; }
    const temporary = `${target}.${randomUUID()}.tmp`;
    try {
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(temporary, text);
      renameSync(temporary, target);
    } finally { rmSync(temporary, { force: true }); }
  }
  static async write(target: string, text: string): Promise<void> {
    if (this.same(target, text)) { return; }
    const temporary = `${target}.${randomUUID()}.tmp`;
    try {
      await mkdir(dirname(target), { recursive: true });
      await writeFile(temporary, text);
      await rename(temporary, target);
    } finally { await rm(temporary, { force: true }); }
  }
}