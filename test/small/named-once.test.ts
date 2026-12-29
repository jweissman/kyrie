import { describe, expect, it } from 'bun:test';
import { Introduced } from '../../src/presentation/introduced';
import type { Exchange } from '../../src/presentation/narrator';
import type { Glance } from '../../src/presentation/glance-types';
import type { Screen } from '../../src/presentation/screen-types';
import { Tiny } from '../support/tiny';

// A danger named by the glance as the company comes is not named again by what it does (cold play 5, CL-37's 19:
// "The rats under the corn-store are here, each a brown rat … / The rats under the corn-store stand their ground").
const rats = { id: 'rats', name: 'the rats under the corn-store', kind: 'creature', many: true };
const glance = { life: { text: 'The rats under the corn-store are here, each a brown rat of the barns.', subject: 'rats',
  danger: true } } as unknown as Glance;
const exchange = (text: string): Exchange => ({ lines: [{ text, kind: 'event' }], notes: [], tone: 'act' });
const said = (leaf: { exchange: Exchange; glanced?: { unsaid?: string[] } }, people = [rats]) =>
  Introduced.said(leaf, glance, { people } as unknown as Pick<Screen, 'people'>).exchange.lines.map(l => l.text);
describe('a danger the glance has named', () => {
  it('is "They" in what it does next, not named again', () => {
    expect(said({ exchange: exchange('The rats under the corn-store stand their ground and watch you.') }))
      .toEqual(['They stand their ground and watch you.']);
  });
  // One of a level's wanderers, come to where the company comes: here, by the glance, and no more on its way ("The dead
  // of the mound are here … Something is coming along the passage toward you: the dead of the mound.").
  it('is not said to be coming where the glance says it is here, known by the rule that brought it', () => {
    const coming = { text: 'Something is coming along the passage toward you: the rats.', kind: 'event' as const };
    const leaf = (source: string) => Introduced.said({ exchange: { lines: [{ ...coming, source }], notes: [], tone: 'act' } as
      Exchange, glanced: {} as { unsaid?: string[] } }, glance, { people: [rats] } as unknown as Pick<Screen, 'people'>);
    expect(leaf('rule:rats_wanders').glanced.unsaid).toEqual([coming.text]);
    expect(leaf('rule:hounds_wanders').glanced.unsaid).toBeUndefined();
  });
  it('keeps its name where the glance did not name it first, or is someone, or the line is held back', () => {
    const line = 'The rats under the corn-store stand their ground and watch you.';
    expect(said({ exchange: exchange(line), glanced: { unsaid: [line] } })).toEqual([line]);
    expect(said({ exchange: exchange(line) }, [{ ...rats, kind: 'person' }])).toEqual([line]);
    expect(said({ exchange: exchange('Gesk sneers.') })).toEqual(['Gesk sneers.']);
  });
});

// And a band is named so that "… are here" reads: "Rats in the cellar are here." (cold play 5, CL-37's 19).
describe('a band a generated place is written with', () => {
  it('is named with its article', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const files = readdirSync('data/generation', { recursive: true }).map(String).filter(f => f.endsWith('.kyrt'));
    const bare = files.flatMap(f => [...readFileSync(`data/generation/${f}`, 'utf8')
      .matchAll(/Person \{\w\}_\w+ "([a-z][^"]*)"/g)].map(m => m[1]!))
      .filter(n => !/^(the|a|an|some|two|three|four) /.test(n));
    expect(bare).toEqual([]);
  });
});

// And played, not staged (CL-37's remainder): the company comes down into the rats' cellar, the glance names them as
// they are come to, and what they do in the same telling is theirs as They, never their name again.
const cellar = `
  Place yard "the yard" is room outdoors.
  Place cellar "the cellar under the corn-store" is room.
  Passage hatch "the hatch" is path between yard and cellar.
  Company party "You" of 1 at yard.
  Person rats "the rats under the corn-store" at cellar { Role "rats". Species rat. Numbers 3. Level 1.
    Temperament territorial. Lair cellar. Warns "The rats under the corn-store stand their ground and watch you.". }
  Goal false.`;
describe('a danger come to in play', () => {
  it('is named by the glance once, and is They in what it does as it is come to', async () => {
    const t = await Tiny.start(cellar, { horizon: ['inhabitants'] });
    await t.perform(t.glance.acts.find(a => a.command?.startsWith('go('))!.command!);
    expect(t.glance.life).toMatchObject({ subject: 't__rats', danger: true });
    expect(t.glance.life?.text).toMatch(/^The rats under the corn-store are here/);
    const lines = (t.leaf.exchange?.lines ?? []).map(l => l.text);
    expect(lines[0])
      .toMatch(/^They stand their ground and watch you\. Stay, and in \d+ minutes they will be on you\.$/);
    expect(lines.filter(l => /rats under the corn-store/.test(l))).toEqual([]);
  });
});
