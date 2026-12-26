import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Tiny } from '../support/tiny';
import { ModuleWriter } from 'kyr-lang';

// The pedlar bleeding in the ditch takes the company as one hurt does (OR-7267): "The pedlar sets down what he is
// doing. 'Well?'" had been his greeting as the talk opened, a line of what he owed the company, read without his
// state.
// The pedlar as data/origins/prologue.kyrt writes him, on a road and at an inn, with the thanks he owes.
const template = readFileSync(join(import.meta.dir, '../../data/origins/prologue.kyrt'), 'utf8');
const section = template.split(/^--- road pedlar/m)[1]!;
const own = [/ {2}Person pedlar [\s\S]*?\n {2}\}\n/, / {2}Rule pedlar_bound [^\n]*\n/].map(r => r.exec(section)![0])
  .join('').replaceAll('{approach}', 'road').replaceAll('{inn}', 'inn').replaceAll('{folk}', 'human');
const road = `
  Place road "the road in" is room outdoors.
  Place inn "the inn" is room indoors.
  Passage gate "the gate" is path between road and inn.
  Company party "You" of 1 at road.
  Relation thanked(group). Relation answered(group).
${own}
  Topic thanks with pedlar "Hear the pedlar's thanks" when not thanked(actor) once {
    Says "'Thank you,' says the pedlar.". On discuss { Assert thanked(actor). Increase quantity(actor, gold) by 2. } }
  Goal false.`;
const greeted = async (seed: string, at?: string) => {
  const t = await Tiny.start(road, { seed, horizon: ['inhabitants'] });
  if (at) {
    t.campaign.commitWorld(t.world.apply([{ kind: 'retract', call: ModuleWriter.call('at', 't__pedlar', 't__road') },
      { kind: 'assert', call: ModuleWriter.call('at', 't__pedlar', at) },
      { kind: 'retract', call: ModuleWriter.call('at', 'party', 't__road') },
      { kind: 'assert', call: ModuleWriter.call('at', 'party', at) }]));
    await t.perform('wait');
  }
  await t.perform('talk_to(t__pedlar)');
  return { told: (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' '),
    bound: t.world.test(ModuleWriter.call('state', 't__pedlar', 't__bandaged')) };
};
describe('the pedlar in the ditch', () => {
  it('greets the company as one hurt, never setting down what he is doing', async () => {
    for (const seed of ['p0', 'p1', 'p2', 'p3']) {
      const { told } = await greeted(seed);
      expect([seed, told]).not.toEqual([seed,
        expect.stringMatching(/sets down what he is doing|looks up as you come/)]);
      expect(told.length).toBeGreaterThan(0);
    }
  });
  it('has his head bound once he is at the inn', async () => {
    expect((await greeted('p0', 't__inn')).bound).toBe(true);
    expect((await greeted('p0')).bound).toBe(false);
  });
});
