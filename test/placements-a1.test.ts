import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { CountryCache } from '../src/campaign/country-cache';
import { PendingPlacements } from '../src/campaign/pending-placements';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import type { Frame, Message, Request } from '../src/creation/protocol';
import { PlayerView } from '../src/presentation/player-view';
import { Digest } from '../src/session/digest';
import type { PlaySession } from '../src/session/play-session';
import { ScreenModel } from '../src/ui/screen-model';
import { EngineHost } from '../web/engine/engine-host';
import { EngineTakeUp } from '../web/engine/engine-take-up';
import { AtOnce } from './support/at-once';

// The PL-07 placements in a1 (the lead's decisions of 13 November,
// doc/architecture/mission-21/rules/placements.md (archived: docs-prune-2026-12-28)):
// no work's den holds a single of a kind that dens two or more; the vault under the first town is kept by the barrow
// ghoul alone, not Orsino's ghoul, and the ossuary's brood is Orsino's still; and the spiders of the old workings are
// told at the adit, before the gallery, to anyone with a light (in a quarry that has them).
describe('the first fights of a1, as placed', () => {
  const start = () => PlayTool.start(PlayTool.parse(['--world', 'a1', '--as', 'human/warrior/Wat'])).then(s => s.journey);
  it('places the barrow ghoul in the vault alone, Orsino\'s in the ossuary, and every den at least a pair', async () => {
    const j = await start(), creatures = j.campaign.readout.creatures;
    const of = (group: string) => creatures.filter(c => c.id.replace(/_person(_\d+)?$/, '') === `region__${group}`);
    expect(of('s1_u_keeper').map(c => [c.raceId, c.base.maxHp])).toEqual([['ghoul/barrow', 13]]);
    // As many as the company is one or more (a brood is two for a company, one for one alone), Orsino's each.
    expect(of('s1_u_dead').map(c => c.raceId)).toEqual(['ghoul']);
    const dens = [...new Set(creatures.map(c => c.id.replace(/_person(_\d+)?$/, '')).filter(id => id.endsWith('_denned')))];
    expect(dens.length).toBeGreaterThan(3);
    for (const den of dens) { expect([den, of(den.replace(/^region__/, '')).length >= 2]).toEqual([den, true]); }
  }, 120000);
  // In kahitude, whose quarry has the spiders (a1's has the she-bear since the pit's second cause).
  it('tells the spiders at the adit, before the gallery', async () => {
    const j = await PlayTool.start(PlayTool.parse(['--world', 'kahitude', '--as', 'human/warrior/Wat']))
      .then(s => s.journey);
    // The notice read first: a job is asked after only by one who has heard of it (OR-370).
    // Re-pinned on purpose: OR-8722's rename in the library's Common (Thornhaven is Brookwatch).
    for (const step of ['To the landing at Brookwatch', 'Read the notice', 'Into the Stormy Horn', 'Ask .* about the old quarry',
      'To the landing at Brookwatch', 'To the old quarry pit', '^Down to the quarry adit$', 'a candle: Light']) {
      await j.step(step);
    }
    expect(j.latest).toMatch(/Things hang in the web across the cutting ahead/);
  }, 120000);
});
// What a world holds back is made before a life's first page only where the company stands among it: a way offered to
// a place, its row and its mark, is told of the place alone (PendingPlacements.framed, OR-7850). In a1 the company
// begins on the road into its first town, one way off the green, where eight of the stories held back begin:
// all eight, and the raiders one of them names, had been made before the first page, for the town's plan to be set out
// round them. The one batch made after the page is all that waited on it, projected once (OR-9362, OR-9363).
describe('the first page of a life in a1', () => {
  // What the page and the terminal tell of the place: the words and rows, the ways, the town's plan.
  const told = (s: PlaySession) => {
    const said = new Runner(s).said(), { exits, plan, place, people, things } = ScreenModel.of(s.framed());
    return JSON.stringify({ said, rows: PlayerView.choices(s.campaign), exits, plan, place, people, things });
  };
  const done = (s: PlaySession) => s.transcript.steps.map(x => x.command.replace(/^(take-up):.*/, '$1'));
  // A press comes by a message, heard only as the loop turns.
  const later = () => new Promise(go => { setTimeout(go, 20); });
  const countries = new CountryCache();
  const opened = async () => (await PlayTool.start({ ...PlayTool.parse(['--world', 'a1', '--as', 'human/warrior/Wren',
    '--frame']), countries })).journey.session;
  // One such life drawn for the presses below, each a copy of it.
  let life: Promise<PlaySession> | undefined;
  const begun = async () => (await (life ??= opened())).copy();
  it('has none of the stories one way off made for it, and says what it says once they are', async () => {
    const s = await opened();
    // However many the corpus has grown to: more than the eight that begin on the green.
    const first = told(s), held = PendingPlacements.held(s.campaign).length;
    expect(held).toBeGreaterThan(8);
    expect(PendingPlacements.neared(s.campaign)).toEqual([]);
    await s.soon();
    expect(PendingPlacements.neared(s.campaign).length).toBeGreaterThan(8);
    expect(told(s)).toBe(first);
    expect([await s.takeUp(), s.transcript.steps.length]).toEqual([false, 1]);
    // The same batch where a journey is set out on before the page has come to it, those held to their day with it: the
    // two had been two worlds (test/journey-receipt on kite, OR-9363).
    const other = await opened(), [to] = ScreenModel.of(other.framed()).exits;
    await other.command({ key: `travel:${to!.destination.id}` });
    expect(other.transcript.steps[0]).toEqual(s.transcript.steps[0]);
  }, 120000);
  // What is done on the road in and stays there asks nothing of them (PendingPlacements.first, OR-9363): it is answered
  // first, and told as it is with them made. The world is then the same as well: a toll's price on a ration in two
  // towns further on had waited for the country's next watch, and is settled as the raiders join (LazyUnit.settles,
  // OR-13896).
  it('answers what is done beside the road before they are made, and the world is the same a command later', async () => {
    const [soon, late] = [await begun(), await begun()], both = [soon, late], talk = 'talk_to(origin__carter)';
    const facts = (s: PlaySession) => s.campaign.world.snapshot.relations.map(f => `${f.name}(${f.args.join()})`);
    await soon.soon();
    for (const s of both) { await s.command({ key: talk }); }
    expect([done(soon), done(late)]).toEqual([['take-up', talk], [talk]]);
    expect(told(late)).toBe(told(soon));
    await late.soon();
    expect(told(late)).toBe(told(soon));
    const has = new Set(facts(late)), priced = ['region__s4_toll_priced()', 'region__s5_toll_priced()'];
    expect([facts(soon).filter(f => !has.has(f)), priced.filter(f => !has.has(f))]).toEqual([[], []]);
    for (const s of both) { await s.command({ key: 'wait' }); }
    expect([told(late) === told(soon), late.campaign.world.key() === soon.campaign.world.key()]).toEqual([true, true]);
    // More than one, and an hour waited, for the first hour of the life and no longer; and never the way to the green,
    // where most of them stand.
    const [long, going] = [await begun(), await begun()], way = 'go(region__s1_approach_way,region__s1_green)';
    for (const key of [talk, 'wait_hour', 'wait']) { await long.command({ key }); }
    await going.command({ key: way });
    expect([done(long), done(going)]).toEqual([[talk, 'wait_hour', 'take-up', 'wait'], ['take-up', way]]);
  }, 120000);
  // The page takes them up as the player reads (EngineTakeUp), and hears a press between one of their modules and the
  // next: they are given up for such a press, the world put back as it was. They come in two parts, those a way offered
  // needs (AtOnce, below) and the rest, and any other press waits for the part it needs.
  it('gives them up for such a press while the page is making them, and for no other', async () => {
    const s = await begun(), up = new EngineTakeUp(() => ({ toward: [] }), () => undefined);
    const was = [s.campaign.world.key(), told(s)];
    const taking = up.soon(s);
    await later();
    await up.yieldTo('wait_hour');
    expect([await taking, s.holding(), s.campaign.world.key(), told(s)]).toEqual([false, true, ...was]);
  }, 120000);
  // Given up part-way and made again they had joined in another order, 551 of a1's 748 creatures out of their places:
  // the give-up had put back the world and not where each joins it, so a replay's digest was not the game's (OR-12299).
  it('are the same however often they were given up, and wherever', async () => {
    const one = await begun(), whole = one.copy();
    let asks = 0;
    await whole.soon(() => { asks++; return Promise.resolve(false); });
    // As its first modules go in, and before each part of what the last is followed by: everyone projected, the world
    // settled, and the watches they waited run through.
    for (const at of [1, 3, asks - 3, asks - 2, asks - 1]) {
      let asked = 0;
      const s = one.copy(), given = s.soon(() => Promise.resolve(asked++ >= at));
      expect([await given.then(() => 'made', () => 'given up'), s.holding()]).toEqual(['given up', true]);
      await s.soon();
      expect([at, Digest.of(s.campaign)]).toEqual([at, Digest.of(whole.campaign)]);
    }
  }, 120000);
  const hosted = async (post: (m: Message) => void = () => undefined) => {
    const s = await begun(), host = new EngineHost(post);
    host.adopt(s);
    await later();
    expect([s.acting, done(s)]).toEqual([true, []]);
    return { s, host };
  };
  it('answers such a press first on the page, and begins them again after it', async () => {
    const way = 'go(region__s1_approach_way,region__s1_green)', pressed = [];
    for (const command of ['wait_hour', way]) {
      const { s, host } = await hosted();
      await host.handle({ kind: 'perform', command });
      const first = done(s);
      await later();
      await host.handle({ kind: 'idle' });
      pressed.push([first, done(s)]);
    }
    // (A way that is the aim's own step takes the aim up as it is gone by, OR-13284.)
    const gone = ['take-up', 'follow:origin__work', way];
    expect(pressed).toEqual([[['wait_hour'], ['wait_hour', 'take-up']], [gone, [...gone, 'take-up']]]);
  }, 120000);
  // Turning to someone and taking leave of them change nothing of the world (Focusing): the two Escapes that leave a
  // talk for the page's own rows had waited behind them (test/way-out-browser).
  it('takes leave of someone at once while the page is making them, and makes them after', async () => {
    const { s, host } = await hosted(), said = ['talk_to(origin__carter)', 'focus:place'];
    for (const command of said) { await host.handle({ kind: 'perform', command }); expect(done(s).at(-1)).toBe(command); await later(); }
    await host.handle({ kind: 'idle' });
    expect(done(s)).toEqual([...said, 'take-up', 'take-up']);
  }, 120000);
  // Between two of their modules the world stands half made: what else the page asks of it then, and a keep, wait.
  it('reads nothing of the world for the page while they are being made', async () => {
    const { s, host } = await hosted(), read: boolean[] = [], keeping = s.keeping.bind(s);
    s.keeping = (...a) => { read.push(s.acting); return keeping(...a); };
    EngineHost.keeps = true;
    try {
      const asked = (['lens', 'receipts', 'unbind'] as const).map(kind => host.handle({ kind }));
      await Promise.all(asked.slice(1).map(x => x.then(() => read.push(s.acting))));
      await later();
    } finally { EngineHost.keeps = false; }
    expect([read.length > 2, read.includes(true), done(s)]).toEqual([true, false, ['take-up', 'take-up']]);
  }, 120000);
  // The keep that had waited for them, let go by the press, went on as the next keep began them again: the page said
  // that the game could not be kept, at the first word of a life (the contact sheets of 26 December, OR-12299).
  it('keeps the game after such a press, and never says that it could not', async () => {
    // The press answered well within the moment a new game waits before it is kept, as on a quick machine.
    const said: string[] = [], { crossing } = EngineTakeUp; EngineHost.keeps = true; EngineTakeUp.crossing = 1000;
    try {
      const { s, host } = await hosted(m => { if (m.kind === 'saved' || m.kind === 'unkept') { said.push(m.kind); } });
      await host.handle({ kind: 'perform', command: 'wait_hour' });
      for (let i = 0; i < 400 && !said.includes('saved'); i++) { await Bun.sleep(25); }
      expect([[...new Set(said)], done(s)]).toEqual([['saved'], ['wait_hour', 'take-up']]);
      await host.letGo();
    } finally { EngineHost.keeps = false; EngineTakeUp.crossing = crossing; }
  }, 120000);
});
describe('a press made at once after a life\'s first page', () => {
  // More than half of the eighteen acts walked are done with some still held, so that the sameness says something.
  for (const world of ['s0', 'kite', 'a1']) {
    it(`comes to the page one made later does, on ${world}`, async () => {
      const life = await AtOnce.life(world);
      let early = 0;
      for (let walk = 0; walk < 2; walk++) {
        const pair = await AtOnce.of(life, 7 + walk * 1009);
        early += await pair.walk(9);
        expect(await AtOnce.settled(pair.once)).toBe(await AtOnce.settled(pair.after));
      }
      expect(early).toBeGreaterThan(9);
    }, 300000);
  }
  // Whether a press that needs none takes some up along with it turns on how long the page has been read, by the clock
  // of the machine (TakingUp.reading): neither the world, the faces nor the words do, at any press or once all is in.
  // The two did take up otherwise, or nothing would be said by it.
  for (const world of ['s0', 'a1']) {
    it(`comes to the same world, faces and words whichever way the clock has it, on ${world}`, async () => {
      const pair = AtOnce.clocked(await AtOnce.life(world), 7), early = await pair.walk(9);
      const [read, hurried] = pair.taken();
      expect([early > 4, hurried!.length > read!.length]).toEqual([true, true]);
      expect(await AtOnce.settled(pair.once)).toBe(await AtOnce.settled(pair.after));
      expect(AtOnce.page(pair.once, undefined)).toBe(AtOnce.page(pair.after, undefined));
    }, 300000);
  }
  // On the page: s0's way to the green is gone by before anything is taken up, none of it being there, and kite's after
  // the six placements that stand there and before the rest; and the next press there, which needs none, takes up the
  // two that wait at the inn, where the third would have waited for them (PendingPlacements.alongside, OR-13897). They
  // come as the player reads, and the record of either plays again to the same game.
  it('is answered on the page before the rest is taken up, and its record plays again', async () => {
    const taken: string[][] = [], green = 'go(region__s1_approach_way,region__s1_green)';
    const barracks = 'go(fellowship__door_a,fellowship__hall_a)';
    for (const [world, ...ways] of [['s0', green], ['kite', green, barracks]]) {
      const life = await AtOnce.life(world!), again = life.copy(), host = new EngineHost(() => undefined);
      host.adopt(life);
      await Bun.sleep(20);
      expect([life.acting, life.transcript.steps.length]).toEqual([true, 0]);
      for (const to of ways) { await host.handle({ kind: 'perform', command: to }); }
      taken.push([world!, ...life.transcript.steps.map(x => x.command).filter(c => c.startsWith('take-up:'))]);
      await Bun.sleep(20);
      await host.handle({ kind: 'idle' });
      await host.letGo();
      expect(AtOnce.held(life)).toBe(0);
      await again.replay(life.transcript.steps);
      expect(Digest.of(again.campaign)).toBe(Digest.of(life.campaign));
    }
    expect(taken).toEqual([['s0'], ['kite', 'take-up:unquiettower,circus,boundhowe,silentlord,fellowship,walking',
      'take-up:factors,arcology']]);
  }, 300000);
});
// Whoever closes the page a moment after a press finds their life where they left it (OR-13909). A life begun was kept
// only once all the rest had been taken up again and its world written out, five to eight seconds after a press that
// went before them: a page loaded again within four had no Continue (test/kept-browser). What was done is noted with
// the frame (LifeNotes), and done again from there.
type Noted = Extract<Message, { kind: 'noted' }>;
type Saved = Extract<Message, { kind: 'saved' }>;
describe('a press made while the world still holds some back', () => {
  const paged = () => {
    const noted: Noted[] = [], saved: Saved[] = [];
    const host = new EngineHost(m => { if (m.kind === 'noted') { noted.push(m); } if (m.kind === 'saved') { saved.push(m); } });
    return { host, noted, saved };
  };
  const press = (f: Frame): Request => ({ kind: 'perform',
    command: f.screen.exits.flatMap(e => e.acts).find(a => a.command?.startsWith('go('))!.command! });
  // The page as a reader has it: where they are, what is offered there, and the story so far.
  const page = (f: Frame) => JSON.stringify([f.screen.place, f.screen.exits, f.screen.people, f.entries]);
  const until = async (is: () => boolean) => {
    for (let i = 0; i < 800 && !is(); i++) { await Bun.sleep(25); }
    expect(is()).toBe(true);
  };
  // What is taken up a while after a frame, a part at a time, is put off: both lives are compared with the same done.
  const { grace } = EngineTakeUp;
  beforeAll(() => { EngineHost.keeps = true; EngineTakeUp.grace = 1e9; });
  afterAll(() => { EngineHost.keeps = false; EngineTakeUp.grace = grace; });
  it('is kept with its frame, and the same life goes on from it', async () => {
    for (const [seed, origin] of [['a1', 'kin'], ['kite', 'wanderer']] as const) {
      const one = paged(), again = paged(), third = paged(), last = paged();
      for (const r of [{ kind: 'world', seed, opening: 'none' }, { kind: 'creation' }] as Request[]) { await one.host.handle(r); }
      const first = await one.host.handle({ kind: 'set-out', rolled: true, origin, opening: 'none' }) as Frame;
      const frame = await one.host.handle(press(first)) as Frame, note = one.noted.at(-1)!;
      // Closed here: no game of it kept yet, some of the world still held back, and the note all there is.
      expect([one.saved.length, one.host.played!.holding(), note.note.length < 60000]).toEqual([0, true, true]);
      const came = await again.host.handle({ kind: 'resume', saved: '', noted: note.note }) as Frame;
      expect(page(came)).toBe(page(frame));
      expect(again.host.played!.holding()).toBe(true);
      // The rest taken up after in both, it is one life.
      for (const h of [one, again]) { await until(() => h.saved.length > 0 && !h.host.played!.holding()); await h.host.handle({ kind: 'idle' }); }
      const digest = Digest.of(one.host.played!.campaign);
      expect(Digest.of(again.host.played!.campaign)).toBe(digest);
      // What is done after a game was kept is noted beside it, and done again after it.
      const kept = { kind: 'resume', saved: one.saved.at(-1)!.save, world: one.saved.findLast(m => m.world)!.world!.text } as const;
      const next = await one.host.handle({ kind: 'perform', command: 'wait' }) as Frame, after = one.noted.at(-1)!.note;
      expect(page(await third.host.handle({ ...kept, noted: after }) as Frame)).toBe(page(next));
      expect(Digest.of(third.host.played!.campaign)).toBe(Digest.of(one.host.played!.campaign));
      // One that comes out otherwise, or another build's, is let go, and the game opens as it was kept.
      const other = JSON.parse(after) as { steps: { digest?: string }[]; build?: string };
      for (const noted of [{ ...other, steps: other.steps.map(x => ({ ...x, digest: 'other' })) }, { ...other, build: 'another' }]) {
        await last.host.handle({ ...kept, noted: JSON.stringify(noted) });
        expect(Digest.of(last.host.played!.campaign)).toBe(digest);
      }
      for (const h of [one, again, third, last]) { await h.host.letGo(); }
    }
  }, 240000);
});
