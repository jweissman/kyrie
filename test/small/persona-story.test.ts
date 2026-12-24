import { describe, expect, it } from 'bun:test';
import { PersonaStory, type Told } from '../../src/presentation/persona-story';
import { Persona } from '../../src/ports/persona';
import { Content } from '../../src/content';

// The owner's own example (28 December, asks/2026-12-22-sheet-encyclopedia-loops.md), word for word but for "form",
// said "manner" here so that a transparent one is not see-through.
const tilda: Told = { name: 'Tilda', pronouns: 'she', words: { vigor: 'flourishing', cunning: 'crafty',
  guile: 'beguiling', wealth: 'well-off', sophistication: 'savvy', worldliness: 'well-informed', sway: 'marginal',
  education: 'tutored', disposition: 'hopeful', valor: 'bold', wit: 'sardonic', empathy: 'benevolent',
  integrity: 'sound', beauty: 'radiant', warmth: 'affable', resolve: 'relentless', philosophy: 'narrow',
  faith: 'devout', demeanor: 'proud', justice: 'severe' }, well: {} };
const ill = ['crafty', 'marginal', 'sardonic', 'relentless', 'narrow', 'proud', 'severe'];
const judged = (t: Told, bad: string[]): Told => ({ ...t,
  well: Object.fromEntries(Object.entries(t.words).map(([a, w]) => [a, !bad.includes(w)])) });

describe('somebody told by their graded words', () => {
  it('turns on a but or a though only where one word is well said and the other ill', () => {
    expect(PersonaStory.told(judged(tilda, ill))).toBe('Tilda appears flourishing but she is crafty; her manner is '
      + 'beguiling. She is well-off: savvy and well-informed, though her clan is marginal. Her mind is tutored: she is '
      + 'hopeful and bold. Her personality is sardonic; she can be benevolent, sound, radiant, affable and devout, but '
      + 'also relentless, narrow, proud and severe.');
    const poor = judged({ ...tilda, pronouns: 'they', words: { ...tilda.words, vigor: 'unwell', wealth: 'impoverished',
      education: 'unlettered' } }, [...ill, 'unwell', 'impoverished', 'unlettered']);
    expect(PersonaStory.told(poor)).toStartWith('Tilda appears unwell and they are crafty; their manner is beguiling. '
      + 'They are impoverished, but savvy and well-informed; their clan is marginal. Their mind is unlettered, but they '
      + 'are hopeful and bold.');
    expect(PersonaStory.told(judged(tilda, []))).toEndWith('radiant, affable, relentless, narrow, devout, proud and severe.');
  });
  it('ends on the role they have at heart, and what it lets them do', () => {
    expect(PersonaStory.told({ ...judged(tilda, ill), role: 'provider' })).toEndWith('proud and severe. At heart she is a '
      + 'provider, and can find the company a day\'s food outside a town, once a day.');
    expect(PersonaStory.told({ ...judged(tilda, ill), role: 'inventor' })).toEndWith('At heart she is an inventor.');
  });
  it('has every word of every scale judged, well or ill', () => {
    new Content('judged');
    expect(Object.fromEntries(Object.entries(Persona.of.well).map(([a, w]) => [a, w.length])))
      .toEqual(Object.fromEntries(Object.entries(Persona.of.words).map(([a, w]) => [a, w.length])));
  });
});
