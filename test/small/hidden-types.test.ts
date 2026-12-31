import { describe, expect, it } from 'bun:test';
import { HiddenTypes } from '../../scripts/hidden-types';

// No type that a declaration leaves out may be leaned on by another part of the tree (scripts/typecheck.ts says so of
// the tree itself, each time it is run; OR-13822).
describe('the types a declaration leaves out', () => {
  const loader = 'export class Loader {\n  static load(...a: Parameters<typeof Loader.loading>) { return 1; }\n'
    + '  private static loading(id: string) { return this.kept[id]; }\n  private readonly kept = {};\n}\n';
  const found = (texts: Record<string, string>) =>
    HiddenTypes.found(new Map(Object.entries(texts)), new Set(Object.keys(texts).filter(f => f.startsWith('src/'))));
  it('are found where a class says a type through its own private member, and not where the member is open', () => {
    expect(found({ 'src/loader.ts': loader })).toEqual(['src/loader.ts: typeof Loader.loading']);
    expect(found({ 'src/loader.ts': loader.replace('private static loading', 'static loading') })).toEqual([]);
    // Read by nobody, it is read by its source.
    expect(found({ 'test/loader.test.ts': loader })).toEqual([]);
  });
  it('are found where another file reaches one by its name in quotes, by its class or by a value of it', () => {
    const open = loader.replace('typeof Loader.loading', 'typeof Loader.load');
    const spec = (text: string) => found({ 'src/loader.ts': open, 'test/loader.test.ts': text });
    expect(spec('Loader[\'loading\'](\'a\');')).toEqual(['test/loader.test.ts: Loader[\'loading\']']);
    expect(spec('type A = Parameters<(typeof Loader)[\'loading\']>;'))
      .toEqual(['test/loader.test.ts: Loader)[\'loading\']']);
    expect(spec('made[\'kept\'];')).toEqual(['test/loader.test.ts: made[\'kept\']']);
    expect(spec('Loader[\'load\'](\'a\'); row[\'label\'];')).toEqual([]);
    expect(spec('interface Loader { kept: number }\nlet a: Loader[\'kept\'];')).toEqual([]);
  });
});
