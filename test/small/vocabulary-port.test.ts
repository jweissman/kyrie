import { describe, expect, it } from 'bun:test';
import { VocabularyContext } from 'kyr-lang';
import { FantasyRules } from '../../src/canon/canon';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import { Content } from '../../src/content';

// The language reads a module against the setting's catalogs through a port the setting answers (platform
// separation's stage 3, canon-ports.md): the content's vocabulary is the fantasy rules' reading of the canon where it
// is loaded, a fresh one each time it is asked; an installation's own is read within its scope; one that brings none
// is refused by name.
describe('the vocabulary port', () => {
  it('is the canon\'s reading where the canon is loaded, fresh each time', () => {
    const one = Content.vocabulary(), two = Content.vocabulary();
    expect(one).toBeInstanceOf(VocabularyContext);
    expect(one).not.toBe(two);
  });
  it('is the installation\'s in scope', () => {
    const own = CanonVocabulary.context();
    const mine: InstalledDomain = { ...FantasyRules, id: 'mine', vocabulary: { context: () => own } };
    expect(Installed.within(mine, () => Content.vocabulary())).toBe(own);
    expect(Content.vocabulary()).not.toBe(own);
  });
  it('says so of an installation that brings none', () => {
    expect(() => Installed.within({ id: 'allotment' }, () => Content.vocabulary())).toThrow(/allotment installs no vocabulary/);
  });
});
