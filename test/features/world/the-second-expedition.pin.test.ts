import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { HexBoundary } from '../../../src/hex-boundary';
import { TalkWay } from '../../support/talk-way';
import { TwoExpeditions } from '../../support/two-expeditions';
import { Wounded } from '../../support/wounded';
import { Called } from '../../support/called';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The second expedition (the owner's focus
// strike, 29 November, late night: "make the second expedition categorically different from the first";
// data/generation/town/notice.kyrt's return groups). The reference life on s0 (TwoExpeditions): a warrior's first job
// off the tally-board, down under the stones and out; met at the board by name and by what the world records of the
// trip; told who is overdue below the portal stone; given one of two things the Company stands, the other closed; down
// again by the way chalked on the board in one act, to a different problem (a delver to get up and bring out past the
// dead, a fight for the one who took a hand, no fight for the blessed); and back with a deed, coin and a man who owes
// the company his life. A gold-follower plays it, and at every turn the trust contracts hold (MarkTruth, TrustCensus:
// no mark without its witness, no gold without its aim, no reward unmarked). The first trip is walked once, and each
// goes on from it (TwoExpeditions.after): what the town leads to after it too, below. CI's suite.
const P = TwoExpeditions.P;
describe('World › The second expedition', () => {
  // A literal table, so that the feature file's names are read without running the spec (haystack).
  it.each([["the Company's hand", "hand"], ["the blessing", "bless"]] as const)(
    'meets the first return by name and deed, and sends the company down again to a new problem, with %s', async (_, choice) => {
      const w = await TwoExpeditions.after('first');
      await w.back(choice);
      // Someone in town remembers the first expedition, by name and by deed, read from the world (whoever held the
      // first level's gate, dead).
      expect(w.told.hail).toContain(`Wenna, who put down ${w.name('ud_barrow_back_stone_dwellers')},`);
      expect(w.told.hail).toMatch(/Your way down to the back-stone is chalked on the tally-board/);
      expect(w.told.hail).toMatch(/party went down the stair behind the portal stone three days ago and is not up/);
      // Two preparations, one stood: the other closed.
      expect(w.told.stands).toMatch(/One of two/);
      expect(w.holds(P('kit'), 'party')).toBe(true);
      expect(w.holds(P('blessed'), 'party')).toBe(choice === 'bless');
      // The dead at the stair's foot worn down first: on the SRD's blows (OR-11018) they put down a company that comes
      // straight back with Thea at four of fifteen, and this is of the trip they are met on, not of that fight's odds.
      Wounded.at(w.campaign, P('ud_halls_stair_foot_dwellers'), 3);
      // Nor of who else goes about the two levels: the savage of a level come on the company by its own draw
      // (sites.kyrt's wanders; the beetles at the back-stone, wraiths on the dead), so those are laid low before it.
      const others = Object.keys(w.campaign.readout.inhabitants).filter(g => w.holds('able', g)
        && /_ud_(barrow|halls)_.*_dwellers$/.test(g) && g !== P('ud_halls_stair_foot_dwellers'));
      for (const band of others) { Wounded.at(w.campaign, band, 0); }
      // The second descent: the way walked chalked on the board, gone down in one act; far fewer routine presses.
      await w.second(choice);
      expect(w.count('two')).toBeLessThan(w.count('one') / 2);
      // A different problem, changed by the choice: a fight for the hand with whoever is at the stair's foot (they come
      // at the company, or let it by and are fought for the delver), none for the blessed.
      expect(w.steps.filter(x => x.trip === 'two' && x.kind === 'fight').length).toBe(choice === 'hand' ? 1 : 0);
      expect(w.told.foot).toMatch(choice === 'bless' ? /turn from the ash on your brow/ : /come at you|are here|The fight is won/);
      // Back with something durable: the delver up, the deed recorded, and owing the company his life.
      expect(w.holds(P('saved'), 'party')).toBe(true);
      expect(w.n('standingWith', P('overdue'), 'party')).toBe(6);
      expect(w.told.owed).toMatch(/I go down with you, for nothing/);
      expect([w.breaches, w.path.breaches]).toEqual([[], []]);
      expect(w.path.judged).toBeGreaterThan(0);
    }, 600000);
  it('leads by gold that explains itself on the board\'s own second trip: the search where the stick lies, the next job asked', async () => {
    const w = await TwoExpeditions.after('home');
    await w.next();
    // At the back-stone the stick is searched for there, not the way on past the portal stone (the gold had gone to
    // its counterweight).
    const at = w.steps.findLast(x => x.trip === 'two' && /^(Down to|To) the back-stone/.test(x.label));
    expect(at?.gold).toContain('Search here');
    expect([w.breaches, w.path.breaches]).toEqual([[], []]);
    expect(w.path.judged).toBeGreaterThan(0);
  }, 600000);
});

// World › The town leads out (the owner, 1 December:
// the reference town may give one grounded lead per adventure province, seen in town, asked of one person, only after
// the company's first return from the deep; data/generation/town/notice.kyrt's returnlead, RegionGates.leads). The
// reference life on s0 (TwoExpeditions): down under the stones and back, and on the green, come home, a pedlar's cart
// of Lull cloth, half of it unravelled, which Finnan is asked about. She tells of the Lull and gives no
// map (hers had earned the world map unsaid: OR-9746). Its aim is the way in, which a gold-follower is led to, where
// the Lull is installed (Frontier.province): its way within the first town's own hex, a track off the old woods
// hidden until she tells of it (OR-8125), not its gate hexes off. Before the first return the green shows nothing of
// it. The trust contracts hold at every turn (MarkTruth, TrustCensus).
// OR-8722, 19 December: the first country's places named in Common, its names re-pinned on purpose (Oakhythe is
// Streamhold).
describe('World › The town leads out', () => {
  it('after the first return, a sign on the green is asked of one person, and its aim leads a life into the province',
    async () => {
      const w = await TwoExpeditions.after('home');
      const seen = (trip?: string) => w.steps.filter(x => !trip || x.trip === trip).map(x => x.told.join(' '))
        .filter(x => /handcart|Lull/.test(x)).join(' ');
      // The start stays empty: nothing of the province was seen in the town before the company went down.
      expect(seen('town')).toBe('');
      w.trip = 'lead';
      await w.to('green');
      // On the landing from the homecoming itself, on the way to the inn, met there or not (OR-8125).
      expect(seen()).toMatch(/good cloth on a pedlar[’']s handcart here has half unravelled/);
      await w.to('taproom');
      const called = Called.town(w.r.session);
      await w.act(called.say('^Ask {innkeeper} about the unravelled cloth'));
      const told = w.steps.at(-1)!.told.join(' ');
      expect(told).toMatch(called.like(/[‘']Lull cloth,[’'] says {innkeeper}/));
      expect(w.holds('knows', 'party', 'region__gate_lull_beyond')).toBe(true);
      expect(w.s.aim).toBe('Take the north track from the old ride toward the Lull.');
      expect(w.holds('earned', 'party', 'the_map')).toBe(false);
      // A gold-follower: the one row in the aim's gold, else out of the talk; nothing chosen for its words.
      // Its way in is in the town's own hex (OR-8125): a track off the old woods, hidden until Finnan told of it.
      for (let i = 0; i < 12 && w.at() !== 'region__way_lull' && !w.wiped(); i++) {
        const gold = w.rows().find(x => x.aspects.includes('undertaking'));
        const leave = w.rows().find(x => TalkWay.leaves(x));
        const next = gold ?? leave;
        if (!next) { throw new Error(`nothing leads on at ${w.at()}: ${w.rows().map(x => x.label).join(' | ')}`); }
        await w.say(next.id, next.label);
      }
      expect(w.at()).toBe('region__way_lull');
      expect(w.campaign.installed).toContain('plull');
      // OR-9542. The signpost is where the loop began. Follow the first promoted gold row
      // into the adventure itself, both as Finnan left us and with the world map earned.
      const cell = HexBoundary.hex(w.campaign.module, w.at()!);
      expect(cell).toBeDefined();
      expect(HexBoundary.hex(w.campaign.module, 'plull__march_road')).toBe(cell);
      const mapped = w.fork('s0');
      mapped.campaign.commitWorld(mapped.world.apply([
        { kind: 'assert', call: ModuleWriter.call('earned', 'party', 'the_map') }]));
      mapped.campaign.refreshProjection();
      mapped.s = mapped.r.said('look');
      for (const walk of [w, mapped]) {
        expect(walk.holds('earned', 'party', 'the_map')).toBe(walk === mapped);
        const rows = walk.s.offer.primary, gold = rows.find(o => o.aspects.includes('undertaking'));
        expect(gold, JSON.stringify({ map: walk === mapped, aim: walk.s.aim, rows })).toBeDefined();
        await walk.say(gold!.id, gold!.label);
        expect(walk.at(), JSON.stringify({ map: walk === mapped, aim: walk.s.aim, rows })).toBe('plull__march_road');
        expect(walk.holds('earned', 'party', 'the_map')).toBe(walk === mapped);
      }
      expect(w.breaches).toEqual([]);
      expect(w.path.breaches).toEqual([]);
      expect(w.path.judged).toBeGreaterThan(0);
    }, 600000);
  // Found without its lead too (OR-9520): a waymark at the open place its track leaves, noticed by the company's watch
  // once it is back from the deep, one at a time a place, whichever the town leads to meanwhile. The first trip by the
  // same ways sees none. Nobody is asked: the old ride's shows, the Lull is gone into by it, and the next off the ride
  // shows then. The aim is the Lull's own from its way in, and its gold leads on into it. About twenty seconds.
  it('after the first return, a waymark on the old ride is noticed, nobody asked, and its track leads into the Lull',
    async () => {
      const w = await TwoExpeditions.after('home');
      const found = () => w.world.related('knows', 'party').map(r => /__way_(\w+)_known$/.exec(r.args[1]!)?.[1])
        .filter(x => !!x);
      const mark = (name: string) => `Its arm reads: ${name}.`;
      expect(found()).toEqual([]);
      expect(w.steps.filter(x => /waymark/.test(x.told.join(' '))).map(x => x.label)).toEqual([]);
      // A night's sleep first, and what the first trip taught taken up: the barrow's fights keep a company longer since
      // OR-12300, and one that sets out again weary, or by night, is led to a bed before the Lull.
      await w.to('green'); await w.to('shrine');
      await w.maybe('^Take a pallet|^Rest six hours|^Work for .* keep'); await w.maybe('^Wait until first light');
      for (let i = 0; i < 4 && await w.maybe('^(Take|Have \\w+ take) (?!a pallet|your leave|up )'); i++) { /* */ }
      w.trip = 'waymark';
      await w.to('green'); await w.to('wood_edge'); await w.to('wood_ride');
      // Said where it lies, and its way offered under it: the Lull's, and no other of the sixteen off the ride.
      expect(w.said()).toContain('A waymark lies fallen where a track goes off north. ' + mark('the Lull'));
      // (Once each: a way is among the rows and among the ways on too. One somebody on the green had told of as the
      // company went is known by their word, and is no waymark's: OR-13285.)
      const told = (id: string) => w.holds('knows', 'party', `hearsay__${/__way_(\w+)$/.exec(id)?.[1]}_told`);
      const ways = w.rows().filter(x => /^To the way to /.test(x.label) && !told(x.id));
      expect([...new Map(ways.map(x => [x.id, x.aspects]))]).toEqual([['exit:region__way_lull', ['exploration']]]);
      // One at a time a place: the first of those off the wood's edge, passed on the way, and the Lull off the ride.
      // (Which is first at the edge is the country's own draw: Eelbell till an abbey stood in the forest countries, 31
      // December, and Tolleth since.)
      const off = found().map(x => w.world.related('connects', `region__way_${x}_track`).flatMap(r => r.args)
        .find(p => /_wood_/.test(p)));
      expect([off, found().at(-1)]).toEqual([['region__s1_wood_edge', 'region__s1_wood_ride'], 'lull']);
      expect(w.holds('region__gate_lull_lead_led', 'party')).toBe(false);
      await w.say('exit:region__way_lull', 'To the way to the Lull');
      expect(w.campaign.installed).toContain('plull');
      // Back on the ride, the next waymark there; and in again.
      await w.to('wood_ride');
      expect(w.said()).toContain(mark('the Ossel delta'));
      await w.say('exit:region__way_lull', 'To the way to the Lull');
      // The aim true afterwards: the Lull's own, its gold the road on into it, by the way within the hex; then the inn,
      // its keeper asked; the Fold-stone, and sat down there until the valley opens, never round again (OR-10561); and
      // in, by the road that opens.
      const [ask, wait, go] = ['Ask at the Waiting Woman', 'Wait at the Fold-stone', 'Go down into the Lull'];
      for (const [aim, to] of [[ask, 'march_road'], [ask, 'sx_street'], [ask, 'sx_taproom'], [ask, 'sx_taproom'],
        [wait, 'sx_street'], [wait, 'fold_stone'], [wait, 'fold_stone'], [go, 'tump_shoulder']] as const) {
        expect(w.s.aim).toStartWith(aim);
        const gold = w.s.offer.primary.find(o => o.aspects.includes('undertaking'));
        expect(gold, JSON.stringify(w.s.offer.primary)).toBeDefined();
        await w.say(gold!.id, gold!.label);
        expect(w.at()).toBe(`plull__${to}`);
      }
      expect(w.holds('earned', 'party', 'the_map')).toBe(false);
      expect(w.breaches).toEqual([]);
      expect(w.path.breaches).toEqual([]);
      expect(w.path.judged).toBeGreaterThan(0);
    }, 600000);
});
