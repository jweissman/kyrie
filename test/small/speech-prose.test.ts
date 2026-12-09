import { describe, expect, it } from 'bun:test';
import { SpeechCorpus, type SpeechLine } from '../../src/cli/speech-corpus';
import { SpeechLint, type SpeechCount } from '../../src/cli/speech-lint';
import { SpeechProse, type SpeechRule } from '../../src/presentation/speech-prose';
import { Ratchets } from '../../scripts/ratchet-ledger';

// The prose rules on dialogue (OR-2502, the owner's play of 29 November: "No cluster words, avoid overused words in the
// corpus, avoid sentences with clutter and flotsam and run-ons and endless lists"): each rule finds what it names and
// passes what is plain; each is a census over every speech line of the corpus and of what every first hour meets,
// held by a ratchet that may only fall (lower `held` as lines are edited, never raise it); a line put into the corpus
// breaking a rule is counted against it, and taken out again the census is as it was; and `bin/kyrie lint` advises
// each fault at its line. The first hour's speakers are held to none (test/first-hour-speakers).
// Raised once, 3 December, where the census had been blind (never to pass a worse corpus): it had not read a
// template's lines for the generator (">>"), the undertown's notices and the woods' spoken directions, so their words
// were speech it could not see; read (SpeechCorpus.told), the corpus's clusters were 1436 (1434), its overused words
// 8765 (8755) and its run-ons 3375 (3374), and the first hour's clusters 103 (101) and run-ons 64 (63).
// Then lowered as the first deep's three approaches said their way in fewer words (overused 8762, first hour 506),
// and to 8759 when Cleave's dialogue was raised into scene scripts, and 8756 as raise-1214's were.
// Lowered again (defects-1223, OR-7226) once a mark after a dash closed a speech broken off: the narration after
// such a line had been read as speech, its marks paired wrong (clusters 1434, overused 8745, run-ons 3364, lists 1335,
// clutter 926). Lowered 24 December (srd-align-1224): a Deem template's expression ("=dig(#_feat, 'name')") is
// no words, and its quoted keys had been read as speech (overused 8734, run-ons 3360; the first hour's overused 503).
const held: { corpus: SpeechCount; firstHour: SpeechCount } = {
  corpus: Ratchets.group('speech.corpus') as SpeechCount,
  firstHour: Ratchets.group('speech.firstHour') as SpeechCount,
};
const lines = SpeechCorpus.lines(), overused = SpeechLint.overused(lines);
const faults = SpeechLint.faults(lines, overused);
const counted = (extra: SpeechLine[] = []) => SpeechLint.count([...faults,
  ...SpeechLint.faults(extra, overused)]);
const rules = (text: string) => [...new Set(SpeechProse.faults(text, overused).map(f => f.rule))];
const broken: Record<SpeechRule, string> = {
  cluster: "'Something is up there, they say.'",
  overused: "'The old man came in at night.'",
  'run-on': "'Go up by the field path and keep to the ride and bring back the woundwort that grows in the gap where the "
    + "oak came down and the sun gets in.'",
  list: "'Bring rope, oil and a lamp.'",
  clutter: "'It is just a wood.'",
};
describe('the prose rules on dialogue', () => {
  it('finds each fault in the words said, and passes what is plain and the narration around it', () => {
    for (const [rule, text] of Object.entries(broken)) { expect(rules(text)).toContain(rule as SpeechRule); }
    expect(rules("'Go up by the field path. Bring back woundwort.'")).toEqual([]);
    // Only the words between the marks: the narration's "something" is not said.
    expect(rules("Something moves behind the counter. 'Woundwort, then,' says Orym.")).toEqual([]);
    expect(rules("'You'd rather pay with your feet.'")).toEqual([]);
    expect(rules("'Rain on the thatch, and the price of skins.'")).toEqual([]);
    expect(SpeechProse.lists("I will not pray for you, nor heal you, nor sit up with your dead")[0]?.rule)
      .toBe('list');
    expect(SpeechProse.clutter('He went slowly, carefully up')[0]?.match).toBe('slowly, carefully');
    expect(SpeechProse.overused(lines.map(l => l.text)).map(w => w.word)).toContain('night');
  });
  it('is no worse in the corpus, nor in what every first hour meets, than it was', () => {
    const census = SpeechLint.census(faults);
    for (const rule of SpeechProse.rules) {
      expect(census.corpus[rule], rule).toBeLessThanOrEqual(held.corpus[rule]);
      expect(census.firstHour[rule], rule).toBeLessThanOrEqual(held.firstHour[rule]);
    }
  });
  it('counts a line put in breaking each rule, and is as it was once the line is taken out', () => {
    for (const rule of SpeechProse.rules) {
      const line = { file: 'data/voice/broken.json', line: 1, text: broken[rule] };
      expect(counted([line])[rule], rule).toBeGreaterThan(held.corpus[rule]);
      expect(counted()[rule], rule).toBeLessThanOrEqual(held.corpus[rule]);
    }
  });
  it('reads as said a template\'s words for the generator, and no flag', () => {
    expect(SpeechCorpus.told('>> advice: Go up by the field path and keep to the old ride'))
      .toEqual(["'Go up by the field path and keep to the old ride'"]);
    expect(SpeechCorpus.told(">> 'RATS in the old corn-store, a nest of them.'")).toEqual(["'RATS in the old corn-store, a nest of them.'"]);
    for (const flag of ['>> lead', '>> from: burners', '>> topx: 2', '>> practises {t}_hesper tinkering']) {
      expect(SpeechCorpus.told(flag), flag).toEqual([]);
    }
    expect(lines.some(l => l.file === 'data/generation/town/undertown.kyrt' && l.text.startsWith("'RATS"))).toBe(true);
  });
  it('advises each fault in `bin/kyrie lint`, at its file and line', () => {
    const advice = SpeechLint.findings(faults);
    expect(advice.length).toBe(faults.length);
    expect(advice.every(f => f.level === 'advice' && /^data\/.+:\d+$/.test(f.where))).toBe(true);
    expect(advice.some(f => f.check === 'speech run-on')).toBe(true);
  });
});
