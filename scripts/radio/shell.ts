import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export class Shell {
  static which(cmd: string): string | undefined {
    const local = join(homedir(), '.local/bin', cmd);
    if (existsSync(local)) { return local; }
    const r = Bun.spawnSync(['sh', '-c', `command -v ${cmd}`]);
    return r.exitCode === 0 ? r.stdout.toString().trim() : undefined;
  }

  static run(cmd: string[], input?: string): Uint8Array {
    const r = Bun.spawnSync(cmd, { stdin: input === undefined ? undefined : Buffer.from(input), stderr: 'pipe' });
    if (r.exitCode !== 0) { throw new Error(`${cmd[0]} failed: ${r.stderr.toString().slice(-400)}`); }
    return r.stdout;
  }
}
