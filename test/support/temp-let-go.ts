import { afterAll } from 'bun:test';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

// Every spec process has a temporary folder of its own, and gives it back when its specs are done: they make theirs
// under tmpdir(), and most had left them there, some five thousand folders in three days on one machine (26 December;
// the disk is held under 50 GB, DR-371). A server or a command a spec starts is given the same folder. Run isolated,
// each file has its own (the preload is read again for each), so the folder before it is put back.
export class TempLetGo {
  private static readonly before = tmpdir();
  static readonly folder = mkdtempSync(join(TempLetGo.before, 'kyrie-spec-'));
  static after(this: void): void {
    process.env['TMPDIR'] = TempLetGo.before;
    rmSync(TempLetGo.folder, { recursive: true, force: true });
  }
}
process.env['TMPDIR'] = TempLetGo.folder;
afterAll(TempLetGo.after);
