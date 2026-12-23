import { describe, expect, it } from 'bun:test';
import { PublicExports } from '../scripts/public-exports';

// The language behind a contract (OR-10369): what its entry exports is what exports.json keeps, at the version
// package.json and the changelog say. A change to the surface is meant: raise the version, say it in a line of
// CHANGELOG.md, and run `bun packages/kyr-lang/scripts/public-exports.ts --write`, which refuses without the two.
class Raised {
  static readonly was = { version: '0.2.0', world: { World: 'class { apply, test }' },
    language: { Call: 'interface { args, name }' }, both: {} };
  // Why today's surface, the kept one but for these, may not be kept at a version.
  static why(exports: Record<string, string>, version: string, changelog = [version]): string | undefined {
    return PublicExports.refused(this.was, { ...PublicExports.all(this.was), ...exports }, version, changelog);
  }
}
describe('the language\'s public exports', () => {
  const kept = PublicExports.kept();
  it('are the ones the contract keeps', () => {
    expect(PublicExports.differ(PublicExports.all(kept), PublicExports.now())).toEqual({ broken: [], added: [] });
  });
  it('are kept at the version the package and the first line of its changelog say', () => {
    expect([kept.version, PublicExports.changelog()[0]]).toEqual([PublicExports.version(), PublicExports.version()]);
  });
  it('show of the parser how Kyr is read, and none of its grammar\'s actions (OR-10451)', () => {
    const parser = PublicExports.all(kept).ModuleParser!, shown = [...parser.matchAll(/static (\w+)/g)].map(m => m[1]!);
    expect(shown).toContain('parse');
    expect(shown.filter(name => /^[A-Z]/.test(name) || ['ast', 'list', 'text'].includes(name))).toEqual([]);
  });
  it('are kept anew only at a raised version with its line, a minor one where a caller may break', () => {
    const grown = { World: 'class { apply, solve, test }', Goers: 'class { of }' }, lost = { World: 'class { test }' };
    expect(Raised.why({}, '0.2.0')).toBeUndefined();
    expect(Raised.why(grown, '0.2.0')).toContain('raise the version past 0.2.0');
    expect(Raised.why(grown, '0.2.1', ['0.2.0'])).toContain('CHANGELOG.md');
    expect(Raised.why(lost, '0.2.1')).toContain('a minor');
    expect(Raised.why({ Call: 'interface { args, at, name }' }, '0.2.1')).toContain('a minor');
    expect([Raised.why(grown, '0.2.1'), Raised.why({ Call: 'interface { args, at?, name }' }, '0.2.1'),
      Raised.why(lost, '0.3.0')]).toEqual([undefined, undefined, undefined]);
  });
  it('are each the world\'s, the language\'s, or both with why, a new one where it is said to be', () => {
    const { world, language, both } = kept, names = [world, language, both].flatMap(part => Object.keys(part));
    expect(new Set(names).size).toBe(names.length);
    expect(Object.values(both).filter(b => !b.why)).toEqual([]);
    const now = { ...PublicExports.all(Raised.was), Goers: 'class { of }', Stamps: 'class { at }' };
    const { parts, unsaid } = PublicExports.parted(Raised.was, now, { world: ['Stamps'], language: [] });
    expect([Object.keys(parts.world), Object.keys(parts.language), unsaid]).toEqual([['World', 'Stamps'], ['Call'],
      ['Goers']]);
  });
});
