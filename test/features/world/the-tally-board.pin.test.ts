import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Runner, type Said } from '../../../src/cli/runner';
import { RunnerFight } from '../../../src/cli/runner-fight';
import { ModuleWriter } from 'kyr-lang';
import { TalkWay } from '../../support/talk-way';
import { RunnerFind } from '../../support/runner-find';
import { ItemKnown } from '../../../src/presentation/item-known';
import { KnownNames } from '../../../src/presentation/known-names';
import { TradeModel } from '../../../src/presentation/trade-model';
import { Knowing } from '../../../src/presentation/knowing';
import { DeepKnown } from '../../../src/world/deep/deep-known';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The tally-board (the owner, 29 November,
// evening: "some kind of reliable quest-giver in town, some kind of institutions you can get involved with, a clearer
// idea of where you can go"; doc/design/direction-2026-11-29-anchors.md (archived: docs-prune-2026-12-28)). A level-1
// warrior on s0, a few coin in hand,
// comes over the hills to Oakhythe and finds the board at the herb-wife's house (the opening's aim leads there); takes
// three jobs in a row off it, each a different kind and each down in the barrow under the stones (a band put down, a
// lost tally-hand's stick brought back, the ledge's lamp lit), joins the Company for ten coin, and rises to delver on
// the three deeds it records; and is pointed at the deep from the town: the board names it, the keeper says what lies
// below the company's tally, and the next job is a level down. At every step there is a next thing to do: an aim held
// for the job taken, or the job owed. Every act by the rows the runner offers; about a minute, CI's suite.
type Row = { id: string; label: string; opens?: Row[] };
const flat = (rs: Row[]): Row[] => rs.flatMap(r => [r, ...flat(r.opens ?? [])]);
const rows = (s: Said): Row[] => flat([...s.offer?.primary ?? [], ...s.offer?.rest ?? [],
  ...Object.values(s.offer?.lenses ?? {}).flat()] as Row[]);
describe('World › The tally-board', () => {
  it('gives a warrior three jobs in a row down in the deep, a place in the Company and a rank, and the deep below', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    let s = r.said('look');
    const P = (x: string) => `region__s1_${x}`, at = () => c.world.one('at', 'party');
    const n = (name: string, ...args: string[]) => c.world.number(ModuleWriter.call(name, ...args));
    const holds = (name: string, ...args: string[]) => c.world.test(ModuleWriter.call(name, ...args));
    const told = () => s.scene.lines.join(' ');
    const say = async (id: string) => {
      const said = await r.ask(JSON.stringify({ act: id }));
      expect([id, 'error' in said ? said.error : '']).toEqual([id, '']);
      s = await RunnerFind.heard(r, said as Said);
      for (let i = 0; i < 40 && s.moment === 'fight' && !s.end; i++) {
        s = await r.ask(JSON.stringify({ act: RunnerFight.through })) as Said;
      }
    };
    // The way itself, where who is heard in there could be drawn out besides.
    const to = (place: string) => {
      const way = `exit:${P(place)}`;
      return say(rows(s).some(x => x.id === `${way}/0:Go`) ? `${way}/0:Go` : way);
    };
    const act = async (words: string) => {
      const way = await TalkWay.find(r, s, x => new RegExp(words, 'i').test(x.label)), found = way.o;
      s = way.said;
      if (!found) { throw new Error(`${words} at ${at()}: ${rows(s).map(x => x.label).join(' | ')}`); }
      await say(found.id);
    };
    const maybe = async (words: string) => {
      const way = await TalkWay.find(r, s, x => new RegExp(words, 'i').test(x.label)), found = way.o;
      s = way.said;
      if (found) { await say(found.id); }
      return !!found;
    };
    const lit = async () => {
      if (/pitch dark|gutters out|burns down/.test(told())) { await maybe('light a torch|light a candle'); }
    };
    const dealer = c.module.entities.find(e => e.id === P('innkeeper'))!.name.split(', ')[0]!;
    const co = c.module.entities.find(e => e.id === P('co'))!.name;
    const heart = c.module.entities.find(e => e.id === P('green'))!.name;
    const job = (k: number) => P(`job${k}`);
    // What the keeper asks unasked, answered: a question put holds the talk until it is.
    const answered = async () => {
      for (let i = 0; i < 4 && await maybe('^Say you (have come for|do not know|would rather not)'); i++) { /* answered */ }
    };
    // What to do next, at every point: an aim the job taken holds, or the coin it is owed.
    const next = () => c.world.related('knows').some(f => f.args[0] === 'party' && /_job\d$/.test(f.args[1]!))
      || [1, 2, 3, 4].some(k => holds('region__s1_done', job(k)) && !holds('region__s1_paid', job(k)));
    const foundBy = (k: number) => holds('region__s1_done', job(k));
    // The way down, as the reference loop walks it (test/features/world/the-reference-loop): up through the woods to
    // the stones, a light, the ledge.
    let first = true;
    const ledge = async () => {
      await to('green'); await to('wood_edge'); await to('wood_ride');
      if (first) { await act('^Search here'); await maybe('^Pick the woundwort'); await to('wood_stones'); }
      else { await to('wood_burners'); await to('wood_stones'); }
      if (first) { await act('^Wait an hour'); first = false; }
      await maybe('^Light a torch'); await to('ud'); await lit();
    };
    // The rooms of the first level from one of them to the one the job's words name, each a step from the last.
    const ways = (from: string, said: string): string[] => {
      const words = said.replaceAll('’', "'"), named = (id: string) => words.includes(c.module.entities.find(e => e.id === id)?.name ?? '?');
      const paths = [[P(from)]], been = new Set(paths[0]);
      for (const path of paths) {
        if (named(path.at(-1)!)) { return path.slice(1).map(id => id.slice(P('').length)); }
        for (const [way, a, b] of c.world.related('connects').map(r => r.args)) {
          if (a !== path.at(-1) || !b!.startsWith(P('ud_barrow_')) || been.has(b!) || DeepKnown.crosses(way!)) { continue; }
          been.add(b!); paths.push([...path, b!]);
        }
      }
      throw new Error(`No room of the first level is named by ${said}`);
    };
    const back = async () => {
      if (!await maybe('^Hide in the cleft|^Wait until first light')) { /* nothing hunts the way out */ }
      // Whoever stops the company on its way out is fought, and it goes on.
      // Stopped among the trees, it goes on by the way it came.
      const on: Record<string, string> = { wood_stones: 'wood_ride', wood_ride: 'wood_edge', wood_edge: 'green' };
      for (let i = 0; i < 8 && at() !== P('green'); i++) {
        const next = on[at()!.slice(P('').length)];
        if (await maybe(`^Out to ${heart}`)) { continue; }
        if (next) { await to(next); } else { await act('^Attack '); await lit(); }
      }
      await to('taproom');
    };
    await to('green');
    // The store: torches for the dark, as any company buys them.
    await to('shop');
    await act('^(Talk to|Ask) '); await act('^Buy a torch'); await maybe('^Buy a torch');
    await to('green'); await to('taproom');
    // The board, by the door, as the keeper says the first time: the deep named from the town.
    expect(told()).toMatch(/The jobs on the tally-board pay better, all of them under the woods/);
    // Someone at the fire who would come along, as the loop takes them on.
    await act('^(Talk to .*come along|.*: whether .* would come along)'); await act('to join the company');
    // Who would come along, asked first: a stranger asks after work once the keeper has been asked it (OR-423, DR-510).
    await act('who would come along');
    await answered();
    // The first job: whatever the board has chalked first, its kind as drawn for s0.
    const done: string[] = [];
    for (let k = 1; k <= 3; k++) {
      await act('what work there is');
      expect([k, holds('region__s1_taken', job(k))]).toEqual([k, true]);
      expect(next()).toBe(true);
      const said = told();
      done.push(said);
      await ledge();
      if (/lamp/.test(said)) { await act("^Fill and light the Company's lamp"); }
      else {
        // To the room the job names, by the level's own ways, whatever snare is on them sprung with the pole.
        for (const room of ['ud_barrow_mouth', ...ways('ud_barrow_mouth', said)]) {
          await maybe(RunnerFind.snare); await maybe('pole'); await lit(); await to(room); await lit();
        }
        if (/put down/i.test(said) || !foundBy(k)) { await maybe('^Attack the'); await lit(); }
        // (The search, as the aim's step, is called by the aim's words: "Search the back-stone".)
        // Begun again after whatever breaks it off (beetles come to the light), until the stick is found.
        for (let i = 0; i < 4 && /tally-stick/.test(said) && !foundBy(k); i++) {
          await maybe('^Attack the'); await lit(); await act('^Search (here|the )'); await maybe('tally-stick');
        }
      }
      expect([k, foundBy(k)]).toEqual([k, true]);
      expect(next()).toBe(true);
      await back();
      const coin = s.purse?.coin ?? 0;
      await act(`^(Tell ${dealer} the (lamp|mark|work)|Give ${dealer} .*tally-stick)`);
      expect(s.purse!.coin).toBeGreaterThan(coin);
      // Paid, it joins the Company (the first time, ten coin), and the next job is posted.
      if (k === 1) {
        // (What the keeper asks unasked, answered first: a question put holds the talk until it is.)
        await answered();
        await act(`^Ask ${dealer} about ${co}`); await act(`^Pay ${dealer} 10 coin to join`);
        expect(n('rankIn', 'party', P('co'))).toBe(1);
      }
    }
    // Three jobs, each its own kind; three deeds recorded, the company's tally the first level, and the rank risen
    // where the board is (the world's measure, not a word said).
    expect(new Set(done.map(x => /lamp/.test(x) ? 'lamp' : /tally-stick/.test(x) ? 'lost' : 'slay')).size).toBe(3);
    expect(n('deedsFor', 'party', P('co'))).toBe(3);
    expect(n('region__s1_deepest', 'party')).toBeGreaterThanOrEqual(1);
    if (n('rankIn', 'party', P('co')) < 2) { await say('focus:place'); await act('^Wait'); }
    expect(n('rankIn', 'party', P('co'))).toBe(2);
    // Pointed at the deep: what lies below the tally, and the next job a level down.
    await act('what lies below your tally');
    expect(told()).toMatch(/Below the passage-grave is the halls of the dead/);
    await act('what work there is');
    expect(told()).toMatch(/in the halls of the dead/);
  }, 600000);
  // OR-7709: every thing in the reference town says a known use or an owner: each ware is its seller's, with the
  // catalog's own fact of its use beside it. The kinds with none are counted (OR-7790), a census that may only fall.
  it("every thing in Oakhythe is a seller's ware or someone's, and says its use where the engine knows one", async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none']));
    const c = journey.session.campaign, w = c.world, names = new KnownNames(c);
    const town = [...new Set(w.related('at').map(r => r.args[1]!))]
      .filter(p => p.startsWith('region__s1_') && !p.includes('_ud') && !p.includes('_wood'));
    const gaps = new Set<string>();
    let wares = 0;
    for (const place of town) {
      for (const counter of TradeModel.at(w, place, names, c.catalog)) {
        for (const ware of counter.sells.filter(s => !s.good)) {
          wares++;
          expect(counter.name).toBeTruthy();
          if (!ware.use) { gaps.add(ware.kind); }
        }
      }
      for (const r of w.relatedTo('at', place)) {
        const item = r.args[0]!, kind = w.relates('itemKind') ? w.one('itemKind', item) : undefined;
        if (!kind || w.test(ModuleWriter.call('forSale', item))) { continue; }
        const owner = Knowing.theirs(w, item, c.playerActor ?? 'party');
        if (!owner && !ItemKnown.use(c.catalog, kind)) { gaps.add(kind); }
      }
    }
    console.log(`OR-7709 census: ${wares} wares; no known use: ${[...gaps].sort().join(', ')}`);
    expect(wares).toBeGreaterThan(10);
    expect([...gaps].length).toBeLessThanOrEqual(10);
  });
});
