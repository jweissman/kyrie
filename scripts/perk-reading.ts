import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MercyPerks } from 'kyr-lang';
import { AtomicFile } from '../src/cli/atomic-file';

export class PerkReading {
  static async write(root: string): Promise<void> {
    const source = 'data/rules/perks.mercy';
    const text = await readFile(join(root, source), 'utf8');
    await AtomicFile.write(join(root, 'src/canon/perks.read.generated.json'),
      `${JSON.stringify(MercyPerks.read(text, source))}\n`);
  }
}

if (import.meta.main) { await PerkReading.write(process.argv[2] ?? process.cwd()); }