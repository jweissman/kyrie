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
import { SeenAbroad } from '../src/frame/seen-abroad';
import { Campaign } from '../src/campaign/campaign';
import { VisitedPlaces } from '../src/presentation/visited-places';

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

// The highborn begin in the city, in the one world with Wending Cross (OR-14422).
const country = 'data/campaigns/gosses-company.campaign.json';
const highborn = [{ name: 'Wren', raceId: 'human', classId: 'bard', standing: 'aristocrat' }];

// A life put ashore at the Salt Quay, walked as the explorer walks it: by what is here, a press, and what came of it.
class Ashore {
  private constructor(private readonly host: EngineHost, private frame: Frame) {}
  static async start(): Promise<Ashore> {
    const host = new EngineHost(() => undefined);
    return new Ashore(host, await host.handle({ kind: 'begin', campaign: country, seed: 'quay', apart: true,
      party: highborn } as Request) as Frame);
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
      'Ask Ebba why she looks at the water', 'Ask Ebba about her work',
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
    const j = await Journey.start(country, 'quay', { party: highborn });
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
  const quay = () => Journey.start(country, 'quay', { party: highborn });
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

// A life begun in the village (DR-752, OR-14421): two who may be won there, each by what one does; what each opens that
// one cannot open alone; the small things, several of them otherwise by who is along; and one world for the highborn
// and anybody else, each beginning in their own place (OR-14422).
const begun = (standing?: string) => Journey.start(country, 'village',
  { party: [{ name: 'Wren', raceId: 'human', classId: 'bard', ...standing && { standing } }] });
const along = (j: Journey, who: string) => j.holds('travelsWith', who, 'party');
const aims = (j: Journey) => j.screen().objectives.join();
const green = '>wending__cross_green', mill = '>wending__mill_room', chapel = '>wending__chapel_room';
const bettrys = [mill, 'Ask Bettrys who the coffin', '>wending__road_out', 'at the milestone', mill,
  'Tell Bettrys of the swift', 'Ask Bettrys Isgar to join'];
const lem = ['Ask Gosse what has happened', 'Ask Hepzibah about Lem', chapel, 'what the matter is', 'about the players',
  '>players__kiln', 'need not walk in alone', 'Ask Lem Coyle to join'];

describe('Wending Cross', () => {
  it('has Bettrys won by word of her father, who opens what nobody else can', async () => {
    const j = await begun();
    await j.play(mill, 'Ask Bettrys who the coffin');
    expect([j.offers('Isgar to join'), j.offers('let the water on'), aims(j)]).toEqual([false, false,
      expect.stringContaining('by the roads out of Wending Cross')]);
    await j.play(...bettrys.slice(2));
    expect(along(j, 'met__bettrys')).toBe(true);
    await j.play('let the water on', chapel, 'why the hatch is nailed', 'to open the hatch');
    expect(await j.play('Ring the bell')).toContain('Nobody is lost');
    expect(aims(j)).toContain('Go west with Bettrys Isgar');
    // The wheel goes still, as it is seen from the green and as it is read in the mill, and after a load (OR-14448).
    await j.play(mill);
    expect(j.seen()).toContain('The great wheel turns');
    for (const c of [j.campaign, Campaign.restore(JSON.parse(JSON.stringify(j.campaign.save())))]) {
      expect(SeenAbroad.of(c, 'wending__cross_green')).toEqual({ abroad: { mill_wheel: 'going' } });
      expect(SeenAbroad.of(c, 'pentrice__salt_quay')).toEqual({});
    }
  }, 60_000);
  it('has Lem won by walking in beside him, and Gosse and the bear are the ones to see it', async () => {
    const j = await begun();
    await j.play(...lem);
    expect(along(j, 'players__lem')).toBe(true);
    expect(j.latest).toContain('Then they will see you first');
    await j.play(green);
    expect(j.latest).toContain('You are late, Lem');
    expect(await j.play('Ask Perrin whether he knows Lem')).toContain('He is the bear man');
    await j.play('=+1');
    expect(j.holds('players__gone', 'players__gosse')).toBe(false);
  }, 60_000);
  it('has the cross raised by both of them and the bear, and by no fewer', async () => {
    const j = await begun();
    await j.play('under the edge of the slab');
    expect(j.offers('bring Patience to the slab')).toBe(false);
    await j.play(...lem, green, 'bring Patience to the slab');
    expect(j.offers('head of the cross on its stump')).toBe(false);
    await j.play(...bettrys, green);
    expect(aims(j)).toContain('Raise the cross on the green');
    expect(await j.play('head of the cross on its stump')).toContain('takes off his hat');
    expect(j.seen()).toContain('a bird in every fork');
  }, 60_000);
  it('has what each went west for at the Wheel in Pentrice', async () => {
    const j = await begun();
    await j.play(...lem, ...bettrys);
    expect(await j.play('>pentrice__wheel')).toContain('anybody at the back');
    expect(await j.play('>pentrice__under_stage', 'third rung')).toContain('It will not be wanted yet');
    expect(aims(j)).not.toContain('Go west with Bettrys');
  }, 90_000);
  it('answers otherwise by who is along', async () => {
    const plate = async (...first: string[]) => { const j = await begun(); return j.play(...first, chapel, 'button in the plate'); };
    expect([await plate(), await plate(...lem)]).toEqual([expect.stringContaining('just the size of the hole'),
      expect.stringContaining('the only thing anybody ever put in that has stayed')]);
  }, 60_000);
});

// As the explorer has the green: what answers there, by the page's own rows, and the place that each way goes to.
describe('the green, explored', () => {
  const host = new EngineHost(() => undefined);
  let frame: Frame;
  const press = async (row: Choice | undefined) => {
    frame = await host.handle(Explored.press(frame, row!)!) as Frame;
  };
  const go = async (...to: string[]) => {
    for (const t of to) { await press(Explored.here(frame).ways.find(w => w.to === `wending__${t}`)?.row); }
  };
  const say = async (words: string) => {
    await press(frame.question!.talk!.rows.find(r => r.label.includes(words)));
  };
  const bettrys = async () => {
    await press(Explored.here(frame).people.find(p => p.name === 'Bettrys Isgar')!.talk);
  };
  const told = () => Walked.told(frame)!, wheel = () => told().things.find(t => t.id === 'mill_wheel')!;
  it('has its things and its houses', async () => {
    frame = await host.handle({ kind: 'begin', campaign: country, seed: 'village',
      apart: true, party: [{ name: 'Wren', raceId: 'human', classId: 'bard' }] } as Request) as Frame;
    const { things, ways } = Explored.here(frame);
    expect(things.map(t => [t.id, t.rows.length])).toEqual([['pump', 1], ['slab', 1], ['bridge', 1], ['wagon', 0],
      ['cross_stump', 0]]);
    expect(ways.map(w => `${w.way} ${w.to}`).sort()).toEqual(['chapel_door wending__chapel_room',
      'east_road forest__forest_road',
      'mill_path wending__mill_room', 'sheaf_door wending__sheaf_taproom', 'shop_door wending__cobbet_room',
      'west_lane wending__road_out']);
  }, 60_000);
  // The mill's wheel is one wheel (OR-14448): what the floor is told of it is what the page has.
  it('has the wheel looked at by whoever comes alone, and let go, by the page\'s own row, with Bettrys along', async () => {
    expect(told()).toMatchObject({ place: 'cross_green', abroad: { mill_wheel: 'still' } });
    await go('mill_room');
    expect(told()).toMatchObject({ place: 'mill_room', arena: 'wending-cross' });
    expect(wheel()).toMatchObject({ rows: [], says: [expect.stringContaining('hangs still')] });
    await bettrys();
    await say('who the coffin');
    await press(frame.question!.talk!.dismiss);
    await go('cross_green', 'road_out');
    await press(frame.question!.place!.rows.find(r => r.label.includes('at the milestone')));
    await go('cross_green', 'mill_room');
    await bettrys();
    await say('to join');
    await press(frame.question!.talk!.dismiss);
    expect([told().along, told().people]).toEqual([[expect.objectContaining({ name: 'Bettrys Isgar', looks: ['wright', 0], stand: 'in_the_mill' })], []]);
    expect(Walked.told(frame, told().along[0]!.id)!.plays).toBe('met__bettrys');
    const { rows: [row] } = wheel();
    expect(row!.label).toBe('Ask Bettrys to let the water on to the wheel');
    await press(Walked.rows(frame).find(r => r.id === row!.row));
    expect(told().came.join(' ')).toContain('Now I can leave it');
    expect(wheel()).toMatchObject({ rows: [], says: [expect.stringContaining('The great wheel turns')] });
    await go('cross_green');
    expect(frame.abroad).toEqual({ mill_wheel: 'going' });
  }, 60_000);
});

// The road to the city (DR-757, OR-14429), by the page's own rows: each of its ways is called what the floor calls it.
describe('the forest road, explored', () => {
  it('is gone by from the green to the gate of the city, and back', async () => {
    const host = new EngineHost(() => undefined), went: string[] = [];
    let frame = await host.handle({ kind: 'begin', campaign: country, seed: 'road',
      apart: true, party: [{ name: 'Wren', raceId: 'human', classId: 'bard' }] } as Request) as Frame;
    const way = (id: string) => Explored.here(frame).ways.find(w => w.way === id)!;
    const over = (to: string) => Explored.here(frame).ways.find(w => w.to === to)!.row;
    for (const by of [() => way('east_road').row, () => over('pentrice__road_head'), () => way('to_the_city').row,
      () => way('road_to_the_city').row, () => over('forest__forest_road'), () => way('to_the_village').row]) {
      frame = await host.handle(Explored.press(frame, by())!) as Frame;
      const { arena, place } = Walked.told(frame)!;
      went.push(`${arena} ${place}`);
    }
    expect(went).toEqual(['forest-road forest_road', 'forest-road road_head', 'gatehouse river_gate',
      'forest-road road_head', 'forest-road forest_road', 'wending-cross cross_green']);
  }, 60_000);
});

describe('where a life begins', () => {
  it('is by its standing, in one world', async () => {
    const places = [];
    for (const standing of [undefined, 'commoner', 'aristocrat', 'prince']) {
      places.push((await begun(standing)).at('party'));
    }
    expect(places).toEqual(['wending__cross_green', 'wending__cross_green', 'pentrice__salt_quay', 'pentrice__salt_quay']);
  }, 60_000);
  it('is where they have been, and nowhere else, and is so after a load', async () => {
    const { campaign } = await begun('aristocrat'), loaded = Campaign.restore(JSON.parse(JSON.stringify(campaign.save())));
    for (const c of [campaign, loaded]) {
      expect([...VisitedPlaces.of(c, 'party')]).toEqual(['pentrice__salt_quay']);
      expect(c.world.related('been', 'party').map(r => r.args[1])).toEqual(['pentrice__salt_quay']);
    }
  }, 60_000);
  it('has the road between the two, either way', async () => {
    const low = await begun(), high = await begun('aristocrat');
    await low.play('>pentrice__salt_quay');
    await high.play(green);
    expect([low.at('party'), high.at('party')]).toEqual(['pentrice__salt_quay', 'wending__cross_green']);
  }, 90_000);
  // The city before the Trial is the city, and no act of the King's Players'; and the summons brings them there after.
  it('has the city, and not the play\'s fifth act, for whoever comes there unsummoned', async () => {
    const j = await begun(), called = () => j.holds('pentrice__royalCall', 'pentrice__pentrice');
    await j.play('>pentrice__river_gate', '>pentrice__concourse');
    expect(called()).toBe(false);
    const { campaign: c } = j;
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('pentrice__summoned', 'pentrice__pentrice') }]));
    await j.play('>pentrice__road_head');
    expect(called()).toBe(true);
  }, 90_000);
});
