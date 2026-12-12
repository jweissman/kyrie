import { describe, expect, it } from 'bun:test';
import { FantasyRules } from '../../src/canon/canon';
import { GenerationSetting } from '../../src/canon/generation-setting';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import { Generation } from '../../src/ports/generation';
import { Content } from '../../src/content';

// The content draws from the setting's generation tables and templates through a port the setting answers (platform
// separation's stage 3, canon-ports.md): the fantasy rules' own generation setting where the canon is loaded; an
// installation's own within its scope (a made-up one whose people's names are all one name); one that brings none is
// refused by name.
const forename = { discriminator: 'any', groups: { hero: ['Wren'] } };
const one: InstalledDomain = { ...FantasyRules, id: 'one-name', generation: {
  tables: () => ({ ...GenerationSetting.tables, forename }), templates: () => GenerationSetting.templates } };
describe('the generation port', () => {
  it('is the fantasy rules\' generation setting where the canon is loaded', () => {
    expect(Generation.tables).toBe(GenerationSetting.tables);
    expect(Generation.templates).toBe(GenerationSetting.templates);
  });
  it('is the installation\'s in scope, and the canon\'s after', () => {
    expect(Installed.within(one, () => Generation.tables.forename)).toBe(forename);
    expect(Generation.tables.forename).toBe(GenerationSetting.tables.forename);
  });
  it('says so of an installation that brings none', () => {
    expect(() => Installed.within({ ...FantasyRules, id: 'allotment', generation: undefined },
      () => new Content('seed'))).toThrow(/allotment installs no generation/);
  });
});
