import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { CampaignGrounding } from '../src/campaign/campaign-grounding';
import { HostTransitions } from '../src/campaign/host-transitions';
import { Projection } from '../src/campaign/projection';
import { Redeclared } from '../src/campaign/redeclared';
import { PlayerFrame } from '../src/presentation/player-frame';
import { PlayerView } from '../src/presentation/player-view';
import type { PlaySession } from '../src/session/play-session';
import { ContinuityCensus } from '../scripts/continuity-census';
import { AsMeant } from './support/as-meant';
import { AimsAlike } from './support/census-readers/aims-alike';
import type { CensusReader, Turn } from './support/census-readers/census-reader';
import { Flat } from './support/census-readers/flat';
import { GroundingsKept } from './support/census-readers/groundings-kept';
import { MarksTrue } from './support/census-readers/marks-true';
import { MenuHeld } from './support/census-readers/menu-held';
import { OneGoldOnMap } from './support/census-readers/one-gold-on-map';
import { OneWorldMap } from './support/census-readers/one-world-map';
import { WaysKept } from './support/census-readers/ways-kept';
import { Glanced } from './support/glanced';
import { GoldenWalk } from './support/golden-walk';
import { HonestPlayer } from './support/honest-player';

// The continuity census's three walks (the warrior's golden walk, the cold mage's from the weir, eighty steps of the
// gold-follower), each played once and read by everything that asks something of every turn of them: what is kept
// against what is worked out afresh, the page against the engine, and what the owner's playtests found there (each
// reader says its own: test/support/census-readers). Eight specs had played them each for its own reading (OR-13824).
// And the golden walk once more by the old ways, for what can be held only play against play.
type Walk = (typeof ContinuityCensus.walks)[number];
interface Read { ways: WaysKept; groundings: GroundingsKept; menu: MenuHeld; marks: MarksTrue; flat: Flat;
  gold: OneGoldOnMap; map: OneWorldMap; aims: AimsAlike }
interface Kept { lines: string[]; digests: (string | undefined)[]; checkpoint: string; refused: string[];
  installed: number }
class Walks {
  static readonly read = new Map<string, Partial<Read> & { played: number; turns: number; stopped?: string }>();
  static kept?: Kept;
  static joined = 0;
  static nest?: boolean;
  static readers(w: Walk): Partial<Read> {
    const every = { groundings: new GroundingsKept(), ways: new WaysKept(), menu: new MenuHeld() };
    if (w.name === 'gold') { return every; }
    if (w.name === 'mage') { return { ...every, marks: new MarksTrue() }; }
    return { ...every, aims: new AimsAlike(), flat: new Flat(), gold: new OneGoldOnMap(), map: new OneWorldMap(),
      marks: new MarksTrue() };
  }
  static async walk(w: Walk): Promise<void> {
    const read = this.readers(w), readers = Object.values(read) as CensusReader[];
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args(w.as, w.lines ?? GoldenWalk.file)));
    const s = journey.session, r = new Runner(s), honest = new HonestPlayer(s);
    const said: string[] = [], refused: string[] = [];
    const turns = w.lines ? ContinuityCensus.lines(w.lines) : Array.from({ length: w.steps ?? 0 }, () => '');
    if (w.name === 'mage') { this.nest = this.nestGold(s); }
    let played = 0, stopped: string | undefined;
    for (const one of readers) { one.begin(); }
    try {
      r.said();
      await this.page(readers, { s, r, turn: 0, line: '' });
      for (const [i, line] of turns.entries()) {
        const at = { s, r, turn: i + 1, line };
        read.groundings?.let();
        if (w.lines) {
          const x = await AsMeant.ask(r, line);
          said.push(JSON.stringify(x));
          if ('error' in x) { refused.push(`${line}: ${x.error}`); }
        } else if (!await honest.step()) { break; }
        played++;
        for (const one of readers) { await this.safely(one, at, () => one.done(at)); }
        if (!w.lines) { r.said(); }
        await this.page(readers, at);
      }
    } catch (e) { stopped = `at ${played}: ${(e as Error).message}`; }
    finally { for (const one of readers.toReversed()) { one.end(); } }
    this.read.set(w.name, { ...read, played, turns: turns.length, ...stopped ? { stopped } : {} });
    if (w === warrior) { this.kept = this.record(s, said, refused); }
  }
  private static async page(readers: CensusReader[], at: Turn) {
    for (const one of readers) { await this.safely(one, at, () => one.read(at)); }
  }
  // What a reading throws is that reading's own.
  private static async safely(one: CensusReader, at: Turn, reads: () => void | Promise<void>) {
    try { await reads(); } catch (e) { one.wrong.push(`t${at.turn} ${at.line}: threw ${(e as Error).message}`); }
  }
  private static record(s: PlaySession, lines: string[], refused: string[]): Kept {
    const checkpoint = s.checkpoint();
    return { lines, refused, digests: checkpoint.transcript.steps.map(x => x.digest),
      checkpoint: JSON.stringify(checkpoint), installed: s.campaign.installed.length };
  }
  // The weir life's first page: Nest at the gate-yard, whose question is the opening's charge.
  private static nestGold(s: PlaySession): boolean | undefined {
    return Object.entries(Glanced.of(s).glance.likenesses ?? {}).find(([id]) => /nest/.test(id))?.[1].continues;
  }
  // The golden walk by the old ways: everyone projected again at every install (Projection.afresh), and a journey's leg
  // answered from the whole frame (PlayerView.only from PlayerFrame.of).
  static async old(): Promise<Kept> {
    const only = PlayerView.only.bind(PlayerView);
    const framed = (c: PlaySession['campaign'], schemas: ReadonlySet<string>) => PlayerFrame.of(c).rows
      .filter(r => schemas.has(r.action.schema ?? r.action.id));
    Projection.afresh = true; PlayerView.only = framed as typeof PlayerView.only;
    try {
      const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args())), r = new Runner(journey.session);
      const said: string[] = [];
      r.said();
      for (const line of GoldenWalk.lines()) { said.push(JSON.stringify(await AsMeant.ask(r, line))); }
      return this.record(journey.session, said, []);
    } finally { Projection.afresh = false; PlayerView.only = only; }
  }
}
const warrior = ContinuityCensus.walks.find(w => w.lines === GoldenWalk.file && w.as === GoldenWalk.as)!;
beforeAll(async () => {
  for (const w of ContinuityCensus.walks) {
    // The golden walk's acts, each also looked for among all the world offers, and offered and committed by the
    // Operator's path beside the transition's, which throws where they differ.
    const golden = w === warrior, joined = spyOn(Redeclared, 'between');
    CampaignGrounding.checking = golden; HostTransitions.oracle = golden;
    try { await Walks.walk(w); } finally { CampaignGrounding.checking = false; HostTransitions.oracle = false; }
    if (golden) { Walks.joined = joined.mock.calls.length; }
    joined.mockRestore();
  }
}, 900_000);
afterAll(() => { Walks.read.clear(); delete Walks.kept; });

describe('on every turn of the census walks', () => {
  for (const w of ContinuityCensus.walks) {
    const of = () => Walks.read.get(w.name)!;
    // What an act threw is said here, and each reading holds what it had read till then.
    it(`the walk is played to its end: ${w.name}`, () => { expect(of().stopped).toBeUndefined(); });
    it(`the kept groundings equal the full: ${w.name}`, () => {
      expect(of().groundings!.wrong).toEqual([]);
      expect(of().groundings!.looked).toBeGreaterThan(of().played / 2);
    });
    it(`the ways known, kept from world to world, equal the search made afresh: ${w.name}`, () => {
      expect(of().played).toBeGreaterThan(10);
      expect(of().ways!.wrong.slice(0, 5)).toEqual([]);
      expect(of().ways!.looked).toBeGreaterThan(10);
    });
    it(`the frame holds the resting menu: ${w.name}`, () => {
      expect(of().menu!.wrong).toEqual([]);
      expect(of().menu!.looked).toBeGreaterThan(of().turns / 3);
    });
  }
  for (const [name, route] of [['warrior', 'the warrior\'s walk'], ['mage', 'the weir life']] as const) {
    it(`a mark is borne by every drawer, page and focus it opens: ${route}`, () => {
      expect(Walks.read.get(name)!.marks!.wrong).toEqual([]);
      expect(Walks.read.get(name)!.marks!.looked).toBeGreaterThan(50);
    });
  }
  // The weir life's first page and the turning to Nest, as the breach was found: the opening's charge had ended at the
  // first thing done, though nothing it promised had been (Charge.opening).
  it('the gold stays on Nest\'s question once she is turned to, until it is asked', () => {
    expect(Walks.nest).toBe(true);
    expect(Walks.read.get('mage')!.marks!.wrong.filter(x => x.startsWith('0:'))).toEqual([]);
  });
});
describe('on every turn of the warrior\'s walk', () => {
  const of = () => Walks.read.get('warrior')!;
  it('no group is offered but a store\'s or the Book\'s, outside its fights', () => {
    expect(of().flat!.wrong).toEqual([]);
    expect(of().flat!.looked).toBeGreaterThan(500);
  });
  it('the map\'s menu draws at most one gold', () => {
    expect(of().gold!.wrong).toEqual([]);
    // And the aim's gold is there to be seen on the map at some turn of the walk (the measure is not vacuous).
    expect(of().gold!.looked).toBeGreaterThan(0);
  });
  it('the world map is offered once at most', () => {
    expect(of().map!.wrong).toEqual([]);
  });
  // OR-725: Campaign.action had worked out the whole legal list of the world before it to find the one it was asked, 24
  // ms of a journey's leg. test/quiet-watches holds the seeded worlds.
  it('an act asked for is accepted or refused as the whole list of what is offered would have it', () => {
    expect(CampaignGrounding.checked.differ).toEqual([]);
    expect(CampaignGrounding.checked.asked).toBeGreaterThan(50);
  });
  // The language lane's brief, lang4-1201 item 2: "every golden-walk turn's offered acts and their results equal the
  // Operator path's". test/small/host-transitions proves the same on a tiny world.
  it('the host offers and commits through the transition IR as the Operator path did', () => {
    expect([of().stopped, Walks.kept!.refused]).toEqual([undefined, []]);
    expect(of().aims!.wrong).toEqual([]);
    expect(of().aims!.looked).toBeGreaterThan(0);
    // 87 offers and one commit compared, 1 December.
    expect(HostTransitions.checked.offered).toBeGreaterThan(50);
    expect(HostTransitions.checked.committed).toBeGreaterThan(0);
    // Talk (lang5-1201): topics asked and answers given, offered and committed through the IR.
    expect(HostTransitions.checkedBy.get('talk')?.offered).toBeGreaterThan(50);
    expect(HostTransitions.checkedBy.get('talk')?.committed).toBeGreaterThan(0);
    // An act under a watch that may break it off, done by no check (lang6-1201: the walk's wait for dark), committed
    // through its transition as its watch ends.
    expect(HostTransitions.checkedBy.get('watch')?.committed).toBeGreaterThan(0);
  });
  // A module joined projects again only whose projection reads what it declares (Redeclared; OR-5060, OR-4970), and a
  // journey's leg grounds and words only the rows it asks for (PlayerView.only), not the whole frame: every line, every
  // step's digest the transcript keeps and the checkpoint at the end are, byte for byte, those of the walk played by
  // the old ways. test/projection-joined holds each install to the whole; test/travel-ways-oracle, seeded journeys.
  it('is the walk that everyone projected again and the whole frame built on every leg made', async () => {
    const was = await Walks.old(), now = Walks.kept!;
    // The modules joined after the first projection (the company's at Play among them), each narrowed.
    expect(Walks.joined).toBeGreaterThan(0);
    expect(now.installed).toBeGreaterThan(30);
    for (const [i, d] of now.digests.entries()) { expect({ i, d }).toEqual({ i, d: was.digests[i] }); }
    expect(now.digests.length).toBe(was.digests.length);
    for (const [i, line] of now.lines.entries()) { expect({ i, line }).toEqual({ i, line: was.lines[i]! }); }
    expect(now.checkpoint === was.checkpoint).toBe(true);
  }, 300_000);
});
