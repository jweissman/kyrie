import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { ModuleWriter } from 'kyr-lang';
import { PlaySession } from '../src/session/play-session';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame, Request } from '../src/creation/protocol';
import type { Choice } from '../src/presentation/choice-list';
import { Walked } from '../web/reader/walked';
import { TalkQuestion } from '../src/frame/talk-question';
import { AdventureHeads } from '../src/world/adventure-heads';
import { Countries } from '../src/world/countries';
import { Explored, type Came, type Met } from '../src/frame/explored';

// Gosse and Hepzibah lead somewhere after their first lines (US-06): the week's first step is the book, in a parcel
// left with Merriman for whoever played the Fool, and the proof is Gosse's old playbill in the property chest. Each
// link is said by someone the company meets, by the labels a player sees.
const city = 'test/fixtures/gosse/city.campaign.json';
const knows = (j: Journey, fact: string) => j.holds('knows', 'party', `pentrice__${fact}`);

describe('Gosse and Hepzibah lead on from their first lines', () => {
  it('in the loft before the yard, both send the company to Merriman for the book', async () => {
    const j = await Journey.start(city, 'g1', { pages: 'read' });
    await j.play('To the Westgate', 'Into the Painted Moon', 'stable loft');
    expect(j.offers('Ask Hepzibah what she is waiting for')).toBe(true);
    await j.play('Ask Gosse what the company needs before its night');
    expect(knows(j, 'book_awaited')).toBe(true);
  }, 120000);
  it('told of the parcel for the Fool, Gosse owns to it and names the bill in Hepzibah\'s chest', async () => {
    const j = await Journey.start(city, 'g1', { pages: 'read' });
    await j.play('To the Westgate', 'Into the Painted Moon', 'Ask Merriman whether anything', 'stable loft');
    expect(j.offers('Ask Gosse what the company needs before its night')).toBe(false);
    const said = await j.play('Tell Gosse a parcel waits in the yard');
    expect(said).toMatch(/property chest/);
    await j.play('Ask Gosse whether the company needs', 'Tell Gosse you will take service');
    expect(j.offers('Ask Hepzibah to open the property chest')).toBe(true);
  }, 120000);
});

// Gosse's hat over the march (NP-19's follow-up): gone west from the green bareheaded (the players' going-on teaches
// hat_gone), he is not told asleep in the wood at Pentrice "with his hat over his ear" (rep_wood), but with his bare
// head on his arms; where the hat came home, or the green was never played, he has it. The campaign that plays both,
// its Pentrice reading the green's fact by import (players.hat_gone).
describe("Gosse's hat at Pentrice", () => {
  it('is over his ear only where the world gave it back to him', async () => {
    const s = await PlaySession.start('data/campaigns/gosses-company.campaign.json', 'hat', NodeBundleSource.shared);
    const c = s.campaign, call = ModuleWriter.call;
    c.commitWorld(c.world.apply(['e4Rested', 'e4Hunt'].map(n => ({ kind: 'assert' as const,
      call: call(`pentrice__${n}`, 'pentrice__rierdan') }))));
    const told = () => (c.module.observations ?? []).filter(o => /gosse_rested/.test(o.id) && c.world.test(o.when!))
      .map(o => o.text).join(' ');
    expect(told()).toContain('with his hat over his ear');
    c.commitWorld(c.world.apply([{ kind: 'assert', call: call('knows', 'party', 'players__hat_gone') }]));
    const bare = told();
    expect(bare).toContain('his bare head on his arms');
    expect(bare).not.toContain('his hat');
  }, 30000);
});

// A life put ashore at the Salt Quay, walked as the explorer walks it: by what is here, a press, and what came of it.
class Ashore {
  private constructor(private readonly host: EngineHost, private frame: Frame) {}
  static async start(): Promise<Ashore> {
    const host = new EngineHost(() => undefined);
    return new Ashore(host, await host.handle({ kind: 'begin', campaign: 'data/campaigns/dun-rierdan.campaign.json',
      seed: 'quay', apart: true, party: [{ name: 'Wren', raceId: 'human', classId: 'bard' }] } as Request) as Frame);
  }
  get came(): Came { return Explored.came(this.frame); }
  get page(): Frame { return this.frame; }
  get ebba(): Met { return this.came.here.people.find(p => p.name === 'Ebba Garrow')!; }
  async press(row: Choice | undefined): Promise<Came> {
    this.frame = await this.host.handle(Explored.press(this.frame, row!)!) as Frame;
    return this.came;
  }
  // A row of the talk by its words, or the way that goes by its name.
  async say(label: string): Promise<Came> {
    const { rows = [] } = this.came.talk ?? {}, row = rows.find(r => r.label === label);
    if (!row) { throw new Error(`no "${label}" among ${rows.map(r => r.label).join('; ')}`); }
    return this.press(row);
  }
  async go(...ways: string[]): Promise<Came> {
    for (const way of ways) { await this.press(this.came.here.ways.find(w => w.way === way)?.row); }
    return this.came;
  }
  // A row of the page's own, where the explorer has no arena.
  async read(label: string): Promise<Came> {
    return this.press(this.frame.question?.place?.rows.find(r => r.label === label));
  }
}
const labels = (rows: readonly Choice[] | undefined) => rows?.map(r => r.label);

describe('a life walked at the Salt Quay', () => {
  it('has the quay, whoever works there where the arena has her stand, and the ways out by their own names', async () => {
    const { came, ebba } = await Ashore.start();
    expect([came.page, came.here.place.name, came.here.arena]).toEqual([false, 'the Salt Quay', 'harbour-bay']);
    expect([ebba.stand, ebba.talk?.label, ebba.note]).toEqual(['at_the_slab', 'Talk to Ebba Garrow',
      'a herring-wife of the guild of Salt, gutting the morning\'s catch']);
    expect(came.here.ways.map(w => w.way).sort()).toEqual(['quay_draper', 'row_quay', 'sack_ladder', 'salt_in', 'water_stair']);
  }, 60_000);
  it('asks nothing of the life until a press, and then has the very rows of the page, and ends where it began', async () => {
    const life = await Ashore.start(), before = JSON.stringify(life.page);
    expect([life.came.talk, life.ebba.portrait?.src]).toEqual([undefined, expect.stringMatching(/./)]);
    expect(JSON.stringify(life.page)).toBe(before);
    const { talk } = await life.press(life.ebba.talk);
    expect(talk?.rows).toEqual(TalkQuestion.menu(life.page)!.choices);
    expect([talk?.name, labels(talk?.rows), talk?.portrait]).toEqual(['Ebba Garrow', ['Ask Ebba what a stranger should see of the city',
      'Ask Ebba about her work', 'Ask Ebba why she looks at the water',
      'To Mistress Pardew\'s draper\'s'], life.ebba.portrait]);
    const left = await life.press(talk!.leave);
    expect([left.talk, left.page, left.here.arena]).toEqual([undefined, false, 'harbour-bay']);
    // And she can be spoken with again, by a row that the floor is told of and the page has.
    const again = Walked.told(life.page)?.people.find(p => p.name === 'Ebba Garrow')?.row;
    expect(Walked.rows(life.page).map(r => r.id)).toContain(again!);
    expect((await life.press(life.ebba.talk)).talk?.name).toBe('Ebba Garrow');
    expect([Walked.shows(life.page), Walked.told(life.page)?.held]).toEqual(['talk', true]);
    // A way is walked there: in the place of its row is the one that ends the talk.
    const over = Walked.over(life.page).question!.talk!;
    expect([over.onward, labels(over.rows)?.at(-1)]).toEqual([undefined, 'Leave it there…']);
    expect((await life.press(over.rows.at(-1))).talk).toBeUndefined();
  }, 60_000);
  it('keeps what was said: her boat is looked for from a roof with no arena, which is its page, and told of', async () => {
    const life = await Ashore.start();
    await life.press(life.ebba.talk);
    await life.say('Ask Ebba why she looks at the water');
    await life.say('I\'ll go up and look for her');
    await life.press(life.came.talk!.leave);
    expect(life.page.screen.objectives.join()).toContain('the Lapwing\'s brown sail');
    const row = await life.go('row_quay');
    expect([row.page, row.here.place.name, row.here.arena]).toEqual([true, 'Playhouse Row', undefined]);
    await life.go('to_row', 'to_lamps', 'lamps_roof');
    await life.read('Look out past the bar for a brown sail');
    expect(life.came.told.join(' ')).toContain('She is coming home');
    const back = await life.go('lamps_roof', 'to_lamps', 'to_row', 'row_quay');
    expect([back.page, back.here.arena]).toEqual([false, 'harbour-bay']);
    // She is told by the press that opens the talk, as the page has it where an aim is ended so.
    expect((await life.press(life.ebba.talk)).told.join(' ')).toContain('the knives stop');
    expect(life.page.screen.objectives.join()).not.toContain('Lapwing');
  }, 90_000);
  it('has her at the slabs by daylight, and the world says so when she has gone in', async () => {
    const j = await Journey.start('data/campaigns/dun-rierdan.campaign.json', 'quay');
    const ebba = () => j.at('pentrice__herring_wife');
    expect(ebba()).toBe('pentrice__salt_quay');
    await j.play('=18:30');
    expect([ebba(), j.seen()]).toEqual(['pentrice__salt_hall',
      expect.stringContaining('empty of its wives')]);
    await j.play('=day 2 06:30');
    expect(ebba()).toBe('pentrice__salt_quay');
  }, 60_000);
});

// The quay's four storeys (OR-14373), had on the pages: one is heard of from another, and nobody is told twice.
describe('the four storeys of the Salt Quay', () => {
  const quay = () => Journey.start('data/campaigns/dun-rierdan.campaign.json', 'quay');
  const is = (j: Journey, fact: string) => j.holds(`pentrice__${fact}`, 'party');
  it('leads to whoever is met on each, before the ways on, with four things to press', async () => {
    const life = await Ashore.start(), first = () => labels(life.page.question?.place?.rows)!;
    expect([first()[0], first().length]).toEqual(['Talk to Ebba Garrow', 4]);
    for (const [way, who] of [['water_stair', 'Digory Garrow'], ['water_stair', 'Ebba Garrow'],
      ['sack_ladder', 'the Salt-Wives'], ['winding_stair', 'Orrin, a page of the Rotunda']] as const) {
      await life.go(way);
      expect([way, first()[0]!.replaceAll('\u00a0', ' '), first().length]).toEqual([way, `Talk to ${who}`, 4]);
    }
    // He goes on by the name that he is known by, for his own is the King's Players' to tell.
    await life.go('row_quay', 'row_quay');
    await life.press(life.came.here.people.find(p => p.talk)!.talk);
    await life.press(life.came.talk!.rows.find(r => r.label.includes('goes down in the basket')));
    expect(labels(life.came.talk!.rows)).toContain('Ask Orrin to go on');
  }, 60_000);
  it('has its ways in the adventure\'s head, with the flag that one of them is open by', async () => {
    const country = Countries.provinces.find(c => c.bundle.includes('gosses'))!;
    const { files } = await AdventureHeads.files(NodeBundleSource.shared, country);
    const head = Object.entries(files).find(([f]) => f.endsWith('quay.scene.kyr'))![1];
    expect([/Passage boat_plank/.test(head), /Relation lapwingHome/.test(head)]).toEqual([true, true]);
  }, 60_000);
  it('has somebody on each by day, and each of them elsewhere after dark but the raker', async () => {
    const j = await quay(), at = (who: string) => j.at(`pentrice__${who}`)!.replace('pentrice__', '');
    const all = () => ['salt_raker', 'herring_wife', 'salt_wives', 'oriel'].map(at);
    await j.play('To the gallery', 'To Playhouse Row');
    expect(all()).toEqual(['salt_cellars', 'salt_quay', 'salt_gallery', 'playhouse_row']);
    await j.play('=18:30');
    expect(all()).toEqual(['salt_cellars', 'salt_hall', 'salt_hall', 'rot_wings']);
  }, 60_000);
  it('burns a lamp for a boat that is late, which the gallery knows of and the cellars do not know that it does', async () => {
    const j = await quay();
    await j.play('To the salt cellars');
    expect([j.seen().includes('no rope on it'), j.takes('To the Lapwing')]).toEqual([true, false]);
    await j.play('Ask Digory about the lamp', 'To the Salt Quay', 'To the gallery');
    expect(j.seen()).toContain('one line has none');
    await j.play('about the line with no stroke', 'To the Salt Quay', 'To the salt cellars');
    expect(await j.play('Tell Digory the Salt-Wives know')).toContain('four of us waiting');
  }, 60_000);
  it('sends word down the rope, and the boat is seen from the rail before she is come to from below', async () => {
    const j = await quay(), count = 'why the Lapwing still has no stroke';
    await j.play('Ask Ebba why she looks', 'go up and look', 'To Playhouse Row', 'Ask the page what goes down',
      'To the Concourse', 'To Lamp Hill', 'To the roof', 'Look out past');
    // Whoever has learned what the rope is for is led to it, and anybody else to the slab.
    expect(j.screen().objectives.join()).toContain('Send word down the rope');
    await j.play('To Lamp Hill', 'To the Concourse', 'To Playhouse Row', 'Send Ebba word');
    expect([is(j, 'sailTold'), is(j, 'sentByRope')]).toEqual([true, true]);
    await j.play('To the Salt Quay');
    expect([j.offers('Tell Ebba'), j.offers('Ask Ebba about the scrap of sacking')]).toEqual([false, true]);
    await j.play('=day 2 07:00');
    expect([j.seen().includes('Lapwing'), j.offers('how her son does')]).toEqual([false, true]);
    await j.play('To the gallery');
    expect([j.seen().includes('brown sail'), j.offers(count)]).toEqual([true, true]);
    await j.play('To the Salt Quay', 'To the salt cellars', 'To the Lapwing');
    // Nobody wakes him for a bed of their own, as weary as they are (OR-14403).
    const lies = () => j.holds('restsAbed', 'pentrice__lapwing_son');
    expect([lies(), j.offers('after a bed')]).toEqual([true, false]);
    await j.play('what he steered by', 'what he brought home', 'To the salt cellars');
    expect(await j.play('Tell Digory what the Lapwing steered by')).toContain('It smokes');
    // His mother was told nothing by whoever plays: he has said it himself, and works beside her.
    await j.play('To the Salt Quay');
    expect([j.at('pentrice__lapwing_son'), lies(), j.offers('how her son does')]).toEqual(['pentrice__salt_quay', false, false]);
    expect(await j.play('about the second knife')).toContain('I have not told him');
    await j.play('To the gallery');
    expect([j.seen().includes('a new one, small'), j.offers(count)]).toEqual([true, false]);
  }, 90_000);
});
