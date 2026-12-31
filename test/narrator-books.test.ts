import { describe, expect, it } from 'bun:test';
import { MemorySessionRepository } from '../src/cli/service/memory-session-repository';
import { PlayBooks } from '../src/cli/service/play-books';
import { PlayRuling } from '../src/cli/service/play-ruling';
import { PlayService } from '../src/cli/service/play-service';
import { MercyBook } from '../src/cli/service/books/mercy-book';
import { RulingVet } from '../src/cli/service/play-ruling-vet';
import { PlaySession } from '../src/session/play-session';

type Plan = { country: { name: string; people: string; deity: string; adventures: { id: string }[] };
  wants?: { want: string; near: { name: string; line?: string }[]; instead?: string }[];
  refused: { asked: string; why: string; nearest?: string }[];
  start: { world: string; country: object; plan?: string } };
class Narrator {
  readonly rooms = new MemorySessionRepository();
  readonly service = new PlayService(this.rooms);
  async call<T = Record<string, unknown>>(operation: string, input: object = {}, role: 'dm' | 'player' = 'dm'): Promise<T> {
    return await this.service.call({ operation, input: { ...input } }, { role }) as T;
  }
  async book(book: string, of: object = {}): Promise<string> {
    return (await this.call<{ text: string }>('study', { book, ...of })).text;
  }
}

// What a narrator is given before play (DR-675): the books are made from what the game reads, so what is held is that
// each is whole, and that what it says can be asked for is taken.
describe('the narrator\'s five books', () => {
  it('are listed for the narrator alone, and each is read whole in one call', async () => {
    const table = new Narrator(), { books } = await table.call<{ books: { id: string }[] }>('capabilities');
    expect(books.map(b => b.id)).toEqual(PlayBooks.ids);
    expect(await table.call('capabilities', {}, 'player')).not.toHaveProperty('books');
    await expect(table.call('study', { book: 'world' }, 'player')).rejects.toThrow('DM authority');
    await expect(table.call('study', { book: 'kingdom' })).rejects.toThrow('Which kingdom?');
    for (const { id } of books) {
      const text = await table.book(id, id === 'kingdom' ? { seed: 's0', country: { terrain: 'marsh' } } : {});
      expect(text).toStartWith('# ');
      expect(text.split(/\s+/).length).toBeWithin(400, 2400);
      expect(text).not.toMatch(/undefined|\[object|\n## [^\n]+\n*(\n## |$)/);
      if (id !== 'mercy') { expect(text).not.toMatch(/[{}]/); }
    }
  }, 60000);
  it('say of a country whose it is and what faith it keeps, before all else', async () => {
    const table = new Narrator(), { country, start } = await table.call<Plan>('plan_story',
      { seed: 's0', country: { people: 'dwarf', faith: 'death' } });
    const text = await table.book('kingdom', { seed: start.world, country: start.country });
    expect(text.split('\n\n')[1]).toMatch(new RegExp(`^${country.name} is .* country\\. Most of its people are dwarf.* They pray to ${country.deity}, for death`));
  }, 60000);
  it('give no phrase of Mercy that a ruling will not take, and one whole ruling that is rolled as it stands', async () => {
    const table = new Narrator(), sessionId = 'mercy', refused: string[] = [];
    await table.call('start_session', { sessionId, world: 's0', character: { name: 'Wren', calling: 'warrior' } });
    const text = await table.book('mercy'), at = { sessionId, expectedRevision: 0 };
    const { module, schemas } = PlaySession.resume((await table.rooms.read(sessionId))!.checkpoint).campaign;
    const own = module.entities.filter(e => e.id.startsWith('region__')), of = (type: string) => own.find(e => e.type === type)!;
    const fact = [...RulingVet.findable(schemas)].find(f => own.some(e => e.id === f))!, told = fact;
    const holes: Record<string, string> = { person: of('group').name.split(',')[0]!, n: '1', kind: 'torch', fact, told,
      thing: of('thing').id, now: of('condition').id };
    const said = PlayRuling.phrases().flatMap(p => p.readings);
    for (const line of said) { expect(text).toContain(`- ${line}\n`); }
    // Four or so at a time, those alike apart, as a ruling moves only so much. Vetted, and then not to be had here, as
    // from someone who is elsewhere, is taken.
    const times = Math.ceil(said.length / 4);
    for (let turn = 0; turn < times; turn++) {
      const success = said.filter((_, i) => i % times === turn)
        .map(line => line.replace(/\{(\w+)\}/g, (_, id: string) => holes[id]!));
      await table.call('propose_ruling', { ...at, ...MercyBook.example, intent: success.join(', '), success }).catch((e: Error) => {
        if (!/does not hold here/.test(e.message)) { refused.push(`${success.join('; ')}: ${e.message}`); }
      });
    }
    expect(refused).toEqual([]);
    // Somebody of a story's, on the country's own road.
    const carter = { ...at, ...MercyBook.example, intent: 'I sing to him', with: 'the wagoner', success: ['the wagoner liked that'] };
    const sung = await table.call<{ proposalId: string }>('propose_ruling', carter);
    expect(sung).toMatchObject({ terms: { with: 'origin__carter' } });
    expect(await table.call('rule', { ...carter, proposalId: sung.proposalId, requestId: 'to-him' })).toMatchObject({ revision: 1 });
    at.expectedRevision = 1;
    const { proposalId } = await table.call('propose_ruling', { ...at, ...MercyBook.example });
    expect(await table.call('rule', { ...at, ...MercyBook.example, proposalId, requestId: 'sung' })).toMatchObject({ revision: 2 });
  }, 120000);
});

describe('a story planned before play', () => {
  it('is told all that can be asked of a country, a life and an opening', async () => {
    const all = await new Narrator().call<{ country: { terrain: string[]; adventures: { id: string; title: string }[] };
      openings: { id: string; title: string }[]; life: { calling: string[] } }>('plan_story');
    expect(all.country.terrain).toContain('marsh');
    expect(all.country.adventures.find(a => a.id === 'den')?.title).toBe('A den in the wild');
    expect(all.openings.every(o => o.title)).toBe(true);
    expect(all.life.calling).toContain('warrior');
  });
  it('is drawn the country nearest to it, told what is not there and the nearest, and kept as the room\'s first note', async () => {
    const table = new Narrator(), story = 'A sick child, and a brother who will not say what he put in the well.';
    const plan = await table.call<Plan>('plan_story', { story, seed: 's0', country: { terrain: 'a swamp', people: 'dwarves', faith: 'Arawn',
      adventures: ['brood-hollow', 'fever'] }, wants: ['a child sick with a fever', 'a zeppelin over Paris'], origin: 'debt' });
    expect(plan.start).toMatchObject({ world: 's0', country: { terrain: 'marsh', people: 'dwarf', faith: 'death', adventures: ['fever'] },
      origin: 'debt', plan: story });
    expect(plan.refused.map(r => [r.asked, r.nearest])).toEqual([['a swamp', 'marsh'], ['dwarves', 'dwarf'], ['Arawn', 'death'],
      ['brood-hollow', undefined]]);
    expect(plan.refused.at(-1)!.why).toContain('wants terrain');
    expect(plan.wants![0]!.near[0]!.name).toBe('A fever on the green');
    expect(plan.wants![1]).toMatchObject({ near: [], instead: expect.stringContaining('as told') });
    await table.call('start_session', { sessionId: 'planned', ...plan.start,
      character: { name: 'Wren', calling: 'warrior' } });
    expect(await table.call('note', { sessionId: 'planned' })).toMatchObject({ notes: [{ revision: 0, text: story }] });
    expect(await table.book('kingdom', { sessionId: 'planned' })).toBe(await table.book('kingdom', { seed: 's0', country: plan.start.country }));
  }, 120000);
});
