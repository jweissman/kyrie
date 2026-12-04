import { describe, expect, it } from 'bun:test';
import { Affordances, type Reading } from '../../src/presentation/affordances';
import type { Scene } from '../../src/presentation/scene';
import type { Screen } from '../../src/presentation/screen-types';

// A threat's gentle way past is an act that bears on it, never a talk that does not (OR-6902). In the undertown's
// ossuary the man with the black candle warns the company off; "Ask the man with the black candle who he is" and
// "Talk to the man with the black candle" had both been led as the danger's way past him, red, and neither changes
// anything of him (the laboratory's curious walk, test/laboratory-promises). Led as the danger's: what his standing
// turns on (telling him the raising ends, a check), and the attack. The question and the talk stay ordinary rows.
const reading = (touches: [string, string[]][]) => ({
  schema: new Map([['attack(party,raiser)', 'attack'], ['talk_to(raiser)', 'talk_to']]), args: new Map(),
  speakers: new Set(), touches: new Map(touches.map(([c, t]) => [c, new Set(t)])), authored: new Set(),
  named: new Set(), held: new Set(), toward: new Map(), inward: new Set(), here: 'ossuary', signs: new Map(), pointed: new Set(),
  done: new Set(), talked: new Set(),
  needs: { hungry: false, rations: 0, hurt: new Set(), night: false, weary: false, settled: true, open: false },
}) as unknown as Reading;
const screen = { people: [{ id: 'raiser', name: 'the man with the black candle',
  reckoning: { danger: 'fair', text: '' } }], exits: [], map: [], around: [], path: [],
  place: { id: 'ossuary', name: 'the ossuary' }, elapsed: 0 } as unknown as Screen;
const scene = (ends: boolean): Scene => ({ subjects: [{ id: 'raiser', kind: 'person', name: 'the man', danger: 'fair',
  choices: [{ id: 'raiser#talk', label: 'Talk to the man with the black candle', command: 'talk_to(raiser)',
    tone: 'person', children: [
      { id: 'raiser/who', label: 'Ask the man with the black candle who he is', command: 'raiser_who', tone: 'person',
        own: true },
      ...ends ? [{ id: 'raiser/ends', label: 'Tell the man with the black candle the raising ends now',
        command: 'raiser_ends', tone: 'person', own: true, risk: 'an even chance' }] : []] },
    { id: 'raiser#attack', label: 'Attack', command: 'attack(party,raiser)', tone: 'person' }] }], near: [], far: [],
  you: [] } as unknown as Scene);
const led = (ends: boolean) => Affordances.of(scene(ends), screen, reading([['talk_to(raiser)', ['raiser', 'party']],
  ['raiser_who', []], ['raiser_ends', ['raiser']], ['attack(party,raiser)', ['raiser']]]))
  .filter(c => c.whys.includes('danger')).map(c => c.command);
describe('a threat\'s gentle way past', () => {
  it('is never a question whose answer changes nothing of him, nor the talk that only begins', () => {
    expect(led(false)).not.toContain('raiser_who');
    expect(led(false)).not.toContain('talk_to(raiser)');
  });
  it('is what bears on him, where there is one (telling him the raising ends)', () => {
    expect(led(true)).toContain('raiser_ends');
    expect(led(true)).not.toContain('raiser_who');
  });
});
