import { describe, expect, it } from 'bun:test';
import { FeatureCoverage } from '../../scripts/features/coverage';
import { FeatureFiles } from '../../scripts/features/file';
import { RegisterTickets } from '../../scripts/register-tickets';

// A feature file (doc/architecture/registers.md): a capability's words, then its proof. Its Feature and its about,
// its Background kept apart from its scenarios, a met scenario by its Spec, In and Test, a wanted one by its words and
// tags, a wrapped line read as its key's; and every capability of the map has a file of its own, each parsed whole.
const text = `# a comment
Feature: Looking, searching and reading a place
  What a player finds by looking.

  Background:
    Given a new life in the reference game

  Scenario: a search finds what was hidden
    Spec: test/small/search-told.test.ts
    In: a search
    Test: says it found nothing where nothing is put away, and tells what it finds where
      something is

  @OR-1297 @P1 @requirement @deferred
  Scenario: The start still sends the company to the map
    Wanted: The start still sends the company to the map: compactification's unity of place asks that the
      company #3 Status: stay
    Status: open (26 Nov)
    How: a way within the hex
`;
describe('a feature file', () => {
  const f = FeatureFiles.parse(text, 'doc/features/I-play/looking.feature');
  it('reads its Feature, its about and its Background apart from its scenarios', () => {
    expect([f.capability, f.title, f.about]).toEqual(['looking', 'Looking, searching and reading a place',
      'What a player finds by looking.']);
    expect(f.background).toEqual(['Given a new life in the reference game']);
    expect(f.scenarios.map(s => s.title)).toEqual(['a search finds what was hidden',
      'The start still sends the company to the map']);
  });
  it('reads a met scenario by its spec, its describes and its test, a wrapped line as its key\'s', () => {
    const [met, wanted] = f.scenarios as [typeof f.scenarios[0], typeof f.scenarios[0]];
    expect([FeatureFiles.met(met), met.spec, met.within, met.test]).toEqual([true, 'test/small/search-told.test.ts',
      ['a search'], 'says it found nothing where nothing is put away, and tells what it finds where something is']);
    expect(FeatureFiles.pattern(met)).toBe('(^| )a search says it found nothing where nothing is put away, and tells '
      + 'what it finds where something is$');
    expect([FeatureFiles.met(wanted), wanted.id, wanted.pri, wanted.kind, wanted.deferred]).toEqual([false, 'OR-1297',
      'P1', 'requirement', true]);
    expect(wanted.fields.Wanted).toBe('The start still sends the company to the map: compactification\'s unity of '
      + 'place asks that the company #3 Status: stay');
    expect([wanted.fields.Status, wanted.fields.How]).toEqual(['open (26 Nov)', 'a way within the hex']);
  });
  it('gives every capability of the map its own file, each parsed whole, its ids each in one scenario', () => {
    const files = FeatureFiles.all(RegisterTickets.root), map = FeatureCoverage.map(RegisterTickets.root);
    expect(map.filter(c => !files.some(x => x.capability === c.id && x.path === FeatureFiles.path(c.aspect, c.id)))
      .map(c => c.id)).toEqual([]);
    expect(files.filter(x => !map.some(c => c.id === x.capability)).map(x => x.path)).toEqual([]);
    expect(files.filter(x => !x.title).map(x => x.path)).toEqual([]);
    const ids = files.flatMap(x => x.scenarios.flatMap(s => s.id ? [s.id] : []));
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });
  // One said closed and naming no spec was counted live, on the status page and the asks' (four, 28 December).
  it('says no scenario closed that names no spec to prove it', () => {
    const wanted = FeatureFiles.all(RegisterTickets.root).flatMap(x => x.scenarios).filter(s => !FeatureFiles.met(s));
    expect(wanted.filter(s => RegisterTickets.state(s.fields.Status ?? 'open').state === 'closed').map(s => s.id))
      .toEqual([]);
  });
});
