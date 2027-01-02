// How long a file may be, of whatever kind (the owner, 2 January 2027: "There should be global limits in lint on source
// file length"). Eslint counts a TypeScript file's lines, its comments left out, and looks at no stylesheet, Kyr or
// page; a reader pays by the character, and for the comments too. So this counts bytes, in every kind of source.
// Files over the limit on that day are kept in file-lengths.json at the size they had: none may pass it, none may be
// added by hand, and one made shorter is written down again. What is looked up by name and only added to is left out.
//   bun scripts/file-lengths.ts [--write]   (a part of check:fast; --write lowers and drops, and never raises)
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';

type Kept = Record<string, number>;
export class FileLengths {
  static readonly limit = 24;
  static readonly kinds = /\.(?:[cm]?[jt]s|tsx|css|py|sh|kyr|md|feature)$/;
  static readonly lookedUp = new RegExp('^doc/(?:features/|DECISIONS\\.md$|NEWS\\.md$|architecture/(?:bugs|record)\\.md$'
    + '|architecture/mission-22/beta/asks/)');
  static readonly held = 'scripts/file-lengths.json';

  static counted(file: string): boolean { return FileLengths.kinds.test(file) && !FileLengths.lookedUp.test(file); }

  // What is wrong, a line each: a file over the limit that is not kept, or past the size it is kept at.
  static faults(sizes: Kept, kept: Kept): string[] {
    return Object.entries(sizes).filter(([file, size]) => size > (kept[file] ?? FileLengths.limit)).sort()
      .map(([file, size]) => `${file}: ${size} KB, and may be ${kept[file] ?? FileLengths.limit}`);
  }

  // The kept list made smaller: what is now within the limit dropped, what is shorter lowered, nothing raised or added.
  static lowered(sizes: Kept, kept: Kept): Kept {
    return Object.fromEntries(Object.entries(kept).sort(([a], [b]) => a < b ? -1 : 1)
      .map(([file, was]): [string, number] => [file, Math.min(was, sizes[file] ?? 0)])
      .filter(([, size]) => size > FileLengths.limit));
  }

  static sizes(): Kept {
    const listed = Bun.spawnSync(['git', 'ls-files', '-co', '--exclude-standard']);
    if (listed.exitCode !== 0) { throw new Error(`git ls-files: ${listed.stderr.toString()}`); }
    return Object.fromEntries(listed.stdout.toString().split('\n').filter(f => FileLengths.counted(f) && existsSync(f))
      .map(f => [f, Math.ceil(statSync(f).size / 1000)]));
  }

  static main(write: boolean): number {
    const sizes = FileLengths.sizes(), kept = JSON.parse(readFileSync(FileLengths.held, 'utf8')) as Kept;
    if (write) {
      writeFileSync(FileLengths.held, `${JSON.stringify(FileLengths.lowered(sizes, kept), null, 2)}\n`);
    }
    const faults = FileLengths.faults(sizes, kept);
    for (const fault of faults) { console.error(`too long: ${fault}`); }
    console.log(`${Object.keys(sizes).length} files, ${FileLengths.limit} KB each at most; ${
      Object.keys(FileLengths.lowered(sizes, kept)).length} longer ones kept, which may only shrink`);
    return faults.length ? 1 : 0;
  }
}
if (import.meta.main) { process.exitCode = FileLengths.main(process.argv.includes('--write')); }
