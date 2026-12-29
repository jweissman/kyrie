import { describe, expect, it } from 'bun:test';
import { type Module, type WorldDelta, ModuleParser } from 'kyr-lang';
import { ActBrought } from '../../src/campaign/act-brought';

// Whether a change is the act's doing is looked for back through the rules, each fact asked once (OR-13459): fourteen
// facts, each written by a rule that reads all the others, had been asked by every way there is through them, and a won
// fight in the mill never came to its page.
describe('what an act brought about, among rules that read one another', () => {
  const facts = Array.from({ length: 14 }, (_, i) => `f${i}`), at = (f: string) => `${f}(leads)`;
  const brought = (first: string[]) => {
    const module = ModuleParser.parse(`Module t "T" {
      Place leads "the leads" is settlement. ${[...facts, 'lit'].map(f => `Relation ${f}(place).`).join(' ')}
      ${facts.map((f, i) => `Rule r${i} when ${[...i ? [] : first, ...facts.filter(x => x !== f)].map(at).join(' and ')}
        { Assert ${at(f)}. }`).join('\n')} }`) as unknown as Module;
    const changes = [...facts, 'lit'].map(name => ({ name, args: ['leads'] }));
    return new ActBrought(module, { changes } as unknown as WorldDelta).any(module.rules![1]!.when);
  };
  it('is no, where the rules answer only one another', () => { expect(brought([])).toBe(false); });
  it('is yes, where one of them answers a change no rule made', () => { expect(brought(['lit'])).toBe(true); });
});
