import { describe, expect, it } from 'bun:test';
import { SpeechCorpus, type SpeechLine } from '../../src/cli/speech-corpus';
import { SpeechLint } from '../../src/cli/speech-lint';
import { SpeechProse, type SpeechRule } from '../../src/presentation/speech-prose';

// The prose rules on dialogue (OR-2502, the owner's play of 29 November: "No cluster words, avoid overused words in the
// corpus, avoid sentences with clutter and flotsam and run-ons and endless lists"): each rule finds what it names and
// passes what is plain; `bin/kyrie lint` advises each fault at its line, and a line put into the corpus breaking a rule
// is counted. The census is a report, held by no ratchet: the reader's judgment is what mends a line.
// The first hour's speakers are held to none (test/first-hour-speakers).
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
  it('counts a line put in breaking each rule', () => {
    const as = counted();
    for (const rule of SpeechProse.rules) {
      const line = { file: 'data/voice/broken.json', line: 1, text: broken[rule] };
      expect(counted([line])[rule], rule).toBeGreaterThan(as[rule]);
    }
  });
  it('reads as said a template\'s words for the generator, and no flag', () => {
    expect(SpeechCorpus.told('>> advice: Go up by the field path and keep to the old ride'))
      .toEqual(["'Go up by the field path and keep to the old ride'"]);
    expect(SpeechCorpus.told(">> 'RATS in the old corn-store, a nest of them.'")).toEqual(["'RATS in the old corn-store, a nest of them.'"]);
    for (const flag of ['>> lead', '>> from: burners', '>> stands lake 100 water', '>> practises {t}_hesper tinkering']) {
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
