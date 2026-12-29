import { expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';
import { Counted } from '../../src/counted';
import { RegionUndertown } from '../../src/world/region-undertown';
import undertown from '../../data/generation/town/undertown.kyrt' with { type: 'text' };

// "The rats in the charnel passage darts at your ankles", of the one rat a lone warrior meets there (six second
// outings, 27 December: OR-12526); and two of them were "Rats 1" and "Rats 2". One is told of as one, by whatever
// names it, and a band called by the name of them all is "they".
const bands = (company: number) => {
  const values = RegionUndertown.values('t', 'Hythe', company, { merchant: 'm', priest: 'p', innkeeper: 'i' });
  const said = (undertown as unknown as string).replace(/\{([a-z]+)\}/g, (whole, key: string) => values[key] ?? whole);
  return [...said.matchAll(/^ {2}Person \S+ "([^"]*)"[^{]*\{\n(?:(?! {2}\})[^\n]*\n)*?[^\n]*\bNumbers (\d+)/gm)]
    .map(m => ({ name: m[1]!, numbers: Number(m[2]) }));
};
it('names no foe under a town as many where a lone company meets one', () => {
  for (const company of [1, 3]) {
    const all = bands(company);
    expect(all.length).toBeGreaterThan(12);
    expect(all.filter(b => Counted.several(b.name) !== b.numbers > 1)).toEqual([]);
  }
});

it('numbers each of a band by one of it, and tells one left of it by a name its line agrees with', async () => {
  const t = await Tiny.start(`
    Place hall "the hall" is room.
    Place lane "the charnel passage" is room.
    Passage door "the door" is door between hall and lane.
    Company party "You" of 1 at hall.
    Person rats "the rats in the charnel passage" at lane { Role "rats". Species rat. Numbers 2. Level 1.
      Temperament territorial. }
    Initially Assert bandSort(rats, sort_beast).
    Goal false.`, { horizon: ['inhabitants'], party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', level: 3 }] });
  const r = new Runner(t.session), pages: string[] = [];
  let page = await r.ask(JSON.stringify({ act: 'go(t__door,t__lane)' }));
  for (const row of [/^Attack the rats/, /^Melee Attack/, /^Flee/, /^To the charnel passage/]) {
    if ('error' in page) { throw new Error(page.error); }
    pages.push(page.scene.lines.join(' '));
    page = await r.ask(JSON.stringify({ act: RunnerOffer.act(page.offer.primary.find(o => row.test(o.label))!) }));
  }
  if ('error' in page) { throw new Error(page.error); }
  pages.push(page.scene.lines.join(' '));
  expect(pages.join(' ')).not.toMatch(/\bRats \d/);
  expect(pages[2]).toMatch(/\bRat 2\b/);
  expect(pages.at(-1))
    .toMatch(/the charnel passage would still have you gone\. Stay, and in \d+ minutes they will be/);
});
