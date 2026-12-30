import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import type { Person } from 'kyr-lang';
import { Cast } from '../../src/campaign/cast';
import { BandNames } from '../../src/narrative/band-names';
import { Bestiary } from '../../src/ports/bestiary';
import { Content } from '../../src/content';
import { Canon } from '../../src/canon/canon';
import { ItemCatalog } from '../../src/item-catalog';
import { ProperNames } from '../../src/rules/proper-names';

// Whoever would have a name has one (the owner, 29 December, DR-587: "many intelligent monster races (all fey, dragons,
// celestials, demons etc) at least some beasts … should have proper names (not just "Pseudodragon 1")").
class Den {
  static async of(kind: string, n: number, name: string) {
    const { campaign } = (await Tiny.start(`
      Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.
      Person band "${name}" at yard { Role "${name}". Species ${kind}. Numbers ${n}. Level 1. Temperament territorial. }`,
    { horizon: ['inhabitants'] })).journey, told = BandNames.of(campaign), ids = campaign.readout.inhabitants.t__band!;
    return { own: campaign.readout.creatures.filter(c => ids.includes(c.id)).map(c => c.name),
      told: ids.map(id => told.get(id)!) };
  }
  static bearers(): string[] {
    return Canon.catalogued.filter(id => ProperNames.borne(ItemCatalog.canon, id));
  }
}
describe('whoever would have a name', () => {
  it('has one of their own where their kind thinks, each of a band another, and is told by it', async () => {
    for (const kind of ['pixie', 'pseudodragon']) {
      const { own, told } = await Den.of(kind, 3, `three ${kind}s`);
      expect(new Set(own).size).toBe(3);
      expect(own.filter(n => /\d|pixie|dragon/i.test(n))).toEqual([]);
      expect(told).toEqual(own);
      expect((await Den.of(kind, 3, `three ${kind}s`)).own).toEqual(own);
    }
  });
  it('is introduced as the fight opens, for every line after tells it by its name', async () => {
    const t = await Tiny.start(`
      Place hall "the hall" is room. Place glade "the glade" is room outdoors.
      Passage door "the door" is door between hall and glade. Company party "You" of 1 at hall.
      Person band "two pixies" at glade { Role "two pixies". Species pixie. Numbers 2. Temperament territorial. }`,
    { horizon: ['inhabitants'], party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', level: 3 }] });
    const r = new Runner(t.session);
    await r.ask(JSON.stringify({ act: 'go(t__door,t__glade)' }));
    const page = await r.ask(JSON.stringify({ act: 'attack(t__band)' })), { campaign } = t.journey;
    if ('error' in page) { throw new Error(page.error); }
    const [one, two] = campaign.readout.inhabitants.t__band!.map(id => BandNames.of(campaign).get(id)!);
    expect(page.scene.lines).toContain(`They call to each other: ${one} and ${two}.`);
    expect(page.scene.lines.join(' ')).not.toMatch(/pixie \d/i);
  });
  it('has it alone too, where a place drew one called by no more than its kind, and never over what an author wrote', () => {
    const person = (name: string) => ({ id: 'den', name, role: name, actions: [] }) as unknown as Person;
    const called = (name: string, drawn: Record<string, unknown>) =>
      Cast.group(ItemCatalog.canon, person(name), drawn).map(m => m.context.name);
    expect(called('the drake', { raceId: 'drake' })).toEqual([ProperNames.ofBand(ItemCatalog.canon, 'drake', 'den', 0)]);
    expect(called('the drake of the high tarn', { raceId: 'drake' })).toEqual(['the drake of the high tarn']);
    expect(called('the bear', { raceId: 'bear' })).toEqual(['the bear']);
  });
  it('is no wild beast: a pack is told by its kind, and numbered', async () => {
    expect(await Den.of('wolf', 2, 'two wolves')).toEqual({ own: ['Wolf 1', 'Wolf 2'], told: ['the wolf', 'the wolf'] });
  });
  it('is every fey, dragon, celestial and demon, and whatever else speaks but the dead', () => {
    const thinking = Canon.catalogued.filter(id => ['fey', 'dragon', 'celestial', 'demon'].includes(Bestiary.creature(id).type ?? ''));
    expect(thinking.length).toBeGreaterThan(15);
    expect(thinking.filter(id => !Den.bearers().includes(id))).toEqual([]);
    // Each from a list of its kind's own or its type's, never the beasts'.
    expect(Den.bearers().filter(id => [undefined, 'beast'].includes(ProperNames.group(ItemCatalog.canon, id)))).toEqual([]);
    expect(Den.bearers().filter(id => Bestiary.creature(id).type === 'undead')).toEqual([]);
  });
  it('is a beast that comes when it is called, by a name for its kind', () => {
    for (const kind of ['wolf', 'raven', 'badger']) {
      const { name } = new Content('called').creature(kind, 'summoned_1', 'fighters');
      expect(name).toMatch(/^\p{Lu}/u);
      expect(Array.from({ length: 24 }, (_, i) => ProperNames.ofBand(ItemCatalog.canon, kind, 'x', i))).toContain(name);
    }
  });
});
