import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MercyPerks } from 'kyr-lang';
import { AtomicFile } from '../src/cli/atomic-file';
import { PerkNames } from '../src/canon/perk-names';

export class PerkReading {
  static async write(root: string): Promise<void> {
    const source = 'data/rules/perks.mercy';
    const text = await readFile(join(root, source), 'utf8');
    await AtomicFile.write(join(root, 'src/canon/perks.read.generated.json'),
      `${JSON.stringify(PerkNames.checked(MercyPerks.read(text, source), source))}\n`);
  }
}

// Booted when run, and not as it loads: the install makes this file's text before there is a game to boot.
if (import.meta.main) {
  await import('../src/boot/preload');
  await PerkReading.write(process.argv[2] ?? process.cwd());
}