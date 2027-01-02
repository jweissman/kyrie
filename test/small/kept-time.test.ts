import { describe, expect, it } from 'bun:test';
import { KeptTime } from '../../scripts/kept-time';
import { FeatureFiles } from '../../scripts/features/file';
import kept from '../../ratchets.json';

// The suite's kept time, whole, a ratchet that only falls, and by aspect, said and not held (scripts/kept-time.ts; the
// lead, 30 December, OR-13828).
describe('the suite\'s kept time', () => {
  it('is no more than it was: a dear spec added is paid for by another made cheaper', () => {
    expect(KeptTime.minutes()).toBeGreaterThan(0);
    expect(KeptTime.held()).toBeLessThanOrEqual(kept['suite.minutes'].value);
    expect([KeptTime.held({ a: 30 * 60_000 }), KeptTime.held({ a: 30 * 60_000, b: 1 })]).toEqual([30, 60]);
  });
  it('has the browser specs apart, each once and by their own ratchet', () => {
    const suite = Object.keys(KeptTime.times()), browser = KeptTime.times(KeptTime.browser), own = Object.keys(browser);
    expect([suite.filter(s => s.endsWith('-browser.test.ts')), own.filter(s => !s.endsWith('-browser.test.ts'))])
      .toEqual([[], []]);
    expect(KeptTime.held(browser)).toBeLessThanOrEqual(kept['browser.minutes'].value);
  });
  it('is of each spec a scenario names, and not the last of them alone', () => {
    const file = FeatureFiles.parse('Feature: F\n\n  Scenario: S\n    Spec: one\n    Test: t\n    Spec: two\n    Test: u\n',
      'I-play/a.feature');
    expect([...KeptTime.named([file])]).toEqual([['one', new Set(['I-play'])], ['two', new Set(['I-play'])]]);
  });
  it('falls to the aspects whose scenarios name a spec, shared alike, and to nobody where none does', () => {
    const file = (aspect: string, spec: string) => FeatureFiles.parse(
      `Feature: F\n\n  Scenario: S\n    Spec: ${spec}\n    Test: t\n`, `${aspect}/a.feature`);
    const named = KeptTime.named([file('I-play', 'one'), file('II-world', 'one'), file('II-world', 'two')]);
    expect(KeptTime.byAspect({ one: 120_000, two: 60_000, three: 240_000 }, named)).toEqual([
      { aspect: KeptTime.nobody, minutes: 4, specs: 1 }, { aspect: 'II-world', minutes: 2, specs: 2 },
      { aspect: 'I-play', minutes: 1, specs: 1 }]);
  });
});
