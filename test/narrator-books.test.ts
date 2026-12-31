import { describe, expect, it, spyOn } from 'bun:test';
import { MemorySessionRepository } from '../src/cli/service/memory-session-repository';
import { PlayBooks } from '../src/cli/service/play-books';
import { PlayRuling } from '../src/cli/service/play-ruling';
import { PlayService } from '../src/cli/service/play-service';
import { MercyBook } from '../src/cli/service/books/mercy-book';
import { RulingVet } from '../src/cli/service/play-ruling-vet';
import { PlaySession } from '../src/session/play-session';
import { PlayTool } from '../src/cli/play-tool';
import { CountryCache } from '../src/campaign/country-cache';
import type { FirstTurn } from '../src/first-turn';
import { Prologue } from '../src/presentation/prologue';
import { ClockAhead } from '../src/process/clock-ahead';
import type { Journey } from '../src/session/journey';
import { FirstTurns } from '../src/world/first-turns';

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
  // A life begun in kite's country on a first turn, and its way in walked to the inn.
  static readonly countries = new CountryCache();
  static async on(turn: FirstTurn): Promise<Journey> {
    return (await PlayTool.start({ ...PlayTool.parse(['--world', 'kite', '--as', 'human/warrior/Aud']), turn,
      countries: this.countries })).journey;
  }
  static meeting(j: Journey) { return Prologue.of(j.campaign, j.screen(), '')!.told.meeting!; }
  static async go(j: Journey, to: string): Promise<void> {
    const way = j.choices().find(c => new RegExp(`^\\w+\\([^)]*_${to}\\b`).test(c.command) && /^(To|Into) /.test(c.label))!;
    await j.perform(way.command, way.label);
  }
  static async inn(j: Journey): Promise<void> { await this.go(j, 'green'); await this.go(j, 'taproom'); }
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

// The first turn of a life (OR-13847; the owner, 30 December: "how amenable we can be to _preflight_ customization of
// the world in different ways to support whatever story the DM wants to tell"): one person on the way in who wants one
// thing, named by a plan with whoever and wherever it is about, or drawn. Of ten stories a narrator planned, none had
// begun as written: each had opened on one of three scenes of the road.
const maud = { who: 'Maud Tarrow', role: "a lighthouse keeper's widow", pronouns: 'she', other: 'Tam', where: 'moonlake' } as const;

describe('a first turn named by a plan', () => {
  it.each([['dead', 'a knife, from behind', 'dead_look'], ['gone', 'a light on the marsh', 'gone_search'],
    ['hire', 'whether the lamp is lit', 'hire_take'], ['shut', 'a plague of glass', 'shut_take'],
    ['wreck', 'a prison ship', 'wreck_lift'],
    ['word', 'read it to me', 'word_take']])('opens on %s, about whoever and wherever it names, and the inn remembers',
    async (id, what, act) => {
      const j = await Narrator.on({ id, ...maud, what }); j.roll('pass');
      const { text, choices } = Narrator.meeting(j);
      // One person who wants one thing: who she is and what is the matter in the plan's own words, and four at most.
      expect(text).toContain('I am Maud Tarrow'); expect(text).toContain("lighthouse keeper’s widow");
      expect(choices.length).toBeWithin(3, 5);
      // Nobody else stops the company in the same breath (the fever's mother, in this country).
      expect(j.screen().observed.map(o => o.id)).not.toContain('origin__incident');
      const knew = j.screen().knowledge.length;
      await j.perform(choices.find(c => c.command.includes(act))!.command);
      const known = j.screen().knowledge.map(k => k.text);
      expect(known.length).toBeGreaterThan(knew);
      expect(known.some(k => k.startsWith('On the way into Glenwatch') && k.includes('Maud Tarrow'))).toBe(true);
      expect(`${text} ${known.join(' ')}`.toLowerCase()).toContain(what);
      // At the inn, somebody of it has more to say, and the turn leads on to the place it named.
      await Narrator.inn(j);
      const more = () => j.choices().filter(c => new RegExp(`origin__${id}_(?!.*come)\\w+`).test(c.command) && !c.command.startsWith('talk'));
      expect(more().length + (['hire', 'word'].includes(id) ? 1 : 0)).toBeGreaterThan(0);
      const where = more().find(c => c.command.includes('_where'));
      if (where) { await j.perform(where.command); }
      if (id !== 'shut') { expect(j.holds('knows', 'party', 'region__w8_found')).toBe(true); }
    }, 60000);
  // The aim ends in meeting the innkeeper, whom anything asked is a way to meet: six things not to be asked yet had
  // each been looked for through a fortnight of the country's rules, twenty seconds of the step in (OR-14010).
  it('looks through no fortnight for what can be done now, stepping into the inn', async () => {
    const j = await Narrator.on({ id: 'dead', ...maud }), looked = spyOn(ClockAhead, 'soonest');
    await Narrator.go(j, 'green'); await Narrator.go(j, 'taproom');
    expect(j.screen().objectives[0]).toContain('Ask at the taproom');
    expect(looked.mock.calls.flatMap(([, acts]) => acts)).toEqual([]); looked.mockRestore();
  }, 60000);
  it('pays three coins to go and look, and eight to be told', async () => {
    const j = await Narrator.on({ id: 'hire', ...maud, what: 'whether the lamp is lit' }), had = j.screen().purse.coin;
    await j.perform(Narrator.meeting(j).choices[0]!.command);
    expect(j.screen().purse.coin).toBe(had + 3);
    expect(j.screen().objectives.join(' ')).toContain('Go to Moonlake for Maud, and find out whether the lamp is lit');
    // Gone to, looked at and told, it pays what was promised, once.
    j.put('party', 'region__w8'); await j.perform(j.choices().find(c => c.command.includes('turn_look'))!.command);
    j.put('party', 'region__s1_taproom'); j.put('origin__hire_stranger', 'region__s1_taproom');
    const told = () => j.choices().find(c => c.command.includes('hire_told'));
    await j.perform(told()!.command);
    expect(j.screen().purse.coin).toBe(had + 11); expect(told()?.command ?? 'hire_told again').toContain('again');
  }, 60000);
});

describe('a first turn in a plan\'s own words', () => {
  it('happens as it is told, to somebody who is what the plan says, and what it says is there is there to be found', async () => {
    const j = await Narrator.on({ id: 'word', who: 'Grey Hesk', role: 'a wolf who can speak', pronouns: 'he', where: 'moonlake',
      happened: 'a knock comes at the farmhouse door, low down', what: 'let me in until the hunters have gone by?',
      found: 'There are nine wolf skins here, on a line' });
    expect(Narrator.meeting(j).text).toBe('A knock comes at the farmhouse door, low down. A wolf who can speak turns to you. '
      + '‘I am Grey Hesk,’ he says. ‘Will you let me in until the hunters have gone by?’');
    expect(j.screen().people.find(p => p.id === 'origin__word_asker')?.entry).toMatchObject({ id: 'species-wolf' });
    await j.perform(j.choices().find(c => c.command.includes('word_take'))!.command);
    expect(j.screen().objectives.join(' ')).toContain('Go to Moonlake for Grey Hesk');
    j.put('party', 'region__w8');
    await j.perform(j.choices().find(c => c.command.includes('turn_look'))!.command);
    expect(j.latest).toContain('There are nine wolf skins here, on a line.');
    // A creature is not in the taproom afterwards, but where it was met; and is told there.
    const had = j.screen().purse.coin; j.put('party', 'region__s1_approach');
    await j.perform(j.choices().find(c => c.command.includes('word_told'))!.command);
    expect(j.screen().purse.coin).toBe(had + 6);
  }, 60000);
  it('is done where they stand, where it leads nowhere, and answered in the plan\'s words', async () => {
    const j = await Narrator.on({ id: 'word', who: 'Captain Brandt', role: 'the captain of the fort, who cannot read', pronouns: 'he',
      happened: 'The captain of the fort puts a sealed order into your hand', what: 'read it to me',
      found: 'It says that the fort is to be given up, and nobody is to be told', then: 'Read me that again' });
    // Told in what has happened, he is not told over again.
    expect(Narrator.meeting(j).text).toContain('into your hand. He turns to you. ‘I am Captain Brandt,’');
    await j.perform(j.choices().find(c => c.command.includes('word_take'))!.command);
    expect(j.latest).toContain('It says that the fort is to be given up, and nobody is to be told. ‘Read me that again.’');
    await Narrator.inn(j);
    expect(j.choices().map(c => c.label)).toContain('Ask Captain Brandt whether he would come with you');
  }, 60000);
  // Told over whole where she had a story to tell besides, for the sake of that one sentence (OR-14011).
  it('is told once as the room opens, whoever else has a story to tell', async () => {
    const turn = { id: 'word', who: 'Brunna', role: 'a dwarf miner on strike', pronouns: 'she', what: 'go down and see',
      happened: 'Something below the mine is knocking back', where: 'Rockhigh' };
    const { observation } = await new Narrator().call<{ observation: { scene: { lines: string[] } } }>('start_session',
      { sessionId: 'g', world: 'bb2c876f', country: { terrain: 'mountain', people: 'dwarf' }, origin: 'wanderer', turn,
        character: { name: 'Thora', calling: 'warrior' } });
    const said = observation.scene.lines.join('\n');
    expect(said.split('Something below the mine').length).toBe(2); expect(said).toContain('Brunna has a story to tell.');
  }, 60000);
  it('is what a plan is given whose turn is like none of the table\'s, and it is told what it has left unsaid', async () => {
    const table = new Narrator(), who = { who: 'Captain Brandt', role: 'the captain of the fort, who cannot read' };
    const { refused, start } = await table.call<{ refused: { why: string }[]; start: { turn: FirstTurn } }>('plan_story',
      { seed: 's0', turn: { id: 'the player is handed a sealed order', ...who, where: 'Rockgate' } });
    expect(start.turn).toEqual({ id: 'word', ...who, happened: 'the player is handed a sealed order', where: 'the vault under the church' });
    expect(refused.map(r => r.why).join('; ')).toMatch(/no first turn here is that.*nothing is said of what comes of it.*begins in a village/);
  }, 60000);
});

describe('a narrator\'s first turn', () => {
  it('is offered with all that can be asked, refused with the nearest, and is what the room opens on', async () => {
    const table = new Narrator();
    const all = await table.call<{ turns: { id: string; about: string }[] }>('plan_story', {});
    expect(all.turns.map(t => t.id)).toEqual(FirstTurns.ids);
    expect(all.turns.every(t => /what is/.test(t.about) && !/[{}]/.test(t.about))).toBe(true);
    const plan = await table.call<{ refused: { asked: string; nearest?: string }[]; start: { turn: FirstTurn; origin: string } }>('plan_story',
      { seed: 'kite', origin: 'debt', turn: { ...maud, id: 'a wreck', what: 'a prison ship', where: 'the green cave at the shore' } });
    expect(plan.refused.map(r => [r.asked, r.nearest])).toEqual([['a wreck', 'wreck'], ['the green cave at the shore', 'Green Cave'],
      ['debt', 'wanderer']]);
    expect(plan.start).toMatchObject({ origin: 'wanderer', turn: { ...maud, id: 'wreck', where: 'Green Cave' } });
    await table.call('start_session', { sessionId: 'wrecked', ...plan.start, character: { name: 'Wren', calling: 'warrior' } });
    const scene = JSON.stringify(await table.call('observe', { sessionId: 'wrecked', includeActions: true }));
    expect(scene).toContain('A prison ship lies wrecked'); expect(scene).toContain('Maud Tarrow');
    expect(scene).toContain('Get down and lift with Maud');
  }, 90000);
});
