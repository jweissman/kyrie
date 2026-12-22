import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { KyrCommand } from 'kyr-lang';

// The manual's first chapter (packages/kyr-lang/doc/manual/tutorial.md; OR-2221, Kyr 0.1's fourth item): the door grown
// into a small story, out of the cell (packages/kyr-lang/src/examples/cell.kyr). Every piece of Kyr the page shows is a
// piece of that file, every command it gives runs as it says, and the trace it shows is the one the reference
// interpreter writes. Kyrie's runtime is held to the same file, both ways through it, by test/small/kyr-reference.
class Manual {
  static readonly root = join(import.meta.dir, '..');
  static readonly page = readFileSync(join(this.root, 'doc', 'manual', 'tutorial.md'), 'utf8');
  static read(this: void, file: string): string {
    return readFileSync(join(Manual.root, 'src/examples', basename(file)), 'utf8');
  }
  // The page's fenced blocks of one language ('' for none), each its lines between its fences.
  static blocks(lang: string): string[] {
    const out: string[] = [];
    let open: { lang: string; lines: string[] } | undefined;
    for (const line of this.page.split('\n')) {
      if (!line.startsWith('```')) { open?.lines.push(line); continue; }
      if (open) { if (open.lang === lang) { out.push(open.lines.join('\n')); } open = undefined; }
      else { open = { lang: line.slice(3).trim(), lines: [] }; }
    }
    return out;
  }
}
// A command the page gives, as bin/kyrie kyr reads it: its words, each act quoted.
const commands = Manual.blocks('').flatMap(b => b.split('\n')).filter(l => l.startsWith('bin/kyrie kyr '))
  .map(l => [...l.slice('bin/kyrie kyr '.length).matchAll(/"([^"]*)"|(\S+)/g)].map(m => m[1] ?? m[2]!));
describe('the first chapter of Kyr\'s manual', () => {
  it('shows only Kyr that is the cell\'s, as it is written there', () => {
    const kyr = Manual.blocks('kyr');
    expect(kyr.length).toBeGreaterThanOrEqual(6);
    expect(kyr.filter(b => !Manual.read('cell.kyr').includes(b))).toEqual([]);
  });
  it('gives commands that run as it says: the door and the cell out, each to its goal', () => {
    expect(commands.map(c => c[0])).toEqual(['check', 'run', 'run']);
    for (const c of commands) {
      const { lines, status } = KyrCommand.main(c, Manual.read);
      expect([status, c[0] === 'check' ? lines[0]!.endsWith(': ok') : lines.at(-1)]).toEqual([0,
        c[0] === 'check' ? true : 'The goal is reached.']);
    }
  });
  it('shows the trace of the cell opened dry as the reference interpreter writes it', () => {
    const [shown] = Manual.blocks('text');
    const { lines } = KyrCommand.main(['run', 'cell.kyr', 'Search the straw', 'Pick up the key', 'Unlock the door',
      'Open the door'], Manual.read);
    const tail = shown!.split('\n');
    expect(lines.slice(-tail.length)).toEqual(tail);
    expect(lines.join('\n')).not.toContain('The goal is reached.');
  });
});
