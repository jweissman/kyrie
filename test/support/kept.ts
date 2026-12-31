import { Journey } from '../../src/session/journey';
import { StepPage, type StoredStep } from '../../src/session/step-page';
import { PlaySession, type SessionCheckpoint } from '../../src/session/play-session';
import { DrawnWorld } from '../../src/composition/drawn-world';
import { PlayTool } from '../../src/cli/play-tool';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';

type Drawn = Parameters<typeof DrawnWorld.start>[1];

// Journeys that begin alike are played alike once (Mission 21, Phase 0: an authored playthrough's tests each replayed
// the same prefix, the walk to the Row and two days' waiting, 96 % of a test's time in the Book of Faces). A journey
// is known by what it started from (campaign, seed, company) and the steps played on it, each play's steps in order;
// where those have been played before in this process, it is resumed from the checkpoint kept then (0.2 s) instead
// of played again. A resumed game is the same game: its canonical state, its record of steps and what each step told.
// Only within a process (a spec file, or a worker under --no-isolate); never on disk, which a change to src or data
// would have to invalidate. At most `most` kept (a checkpoint of Ombra is 9 MB), the longest-unused let go first.
export class Kept {
  static most = 16;
  private static readonly kept = new Map<string, { checkpoint: SessionCheckpoint; taken: StoredStep[] }>();
  static hits = 0;
  private key: string;
  // The world as the last kept play left it: changed since by anything else (a step played on the journey itself, a
  // fact put), the steps no longer say what the game is, and it is kept no more.
  private left: object;
  private constructor(public journey: Journey, start: string) { this.key = start; this.left = journey.campaign.world; }
  static async start(campaign: string, seed: string, options: Parameters<typeof Journey.start>[2] = {}): Promise<Kept> {
    const start = JSON.stringify([campaign, seed, options.party ?? null]);
    // A source of its own (a campaign laid over another) is not known by its path alone: never kept.
    if (options.source) { return new Kept(await Journey.start(campaign, seed, options), `${start}|${Math.random()}`); }
    const again = Kept.resumed(start);
    if (again) { return new Kept(again, start); }
    const journey = await Journey.start(campaign, seed, options);
    Kept.keep(start, journey);
    return new Kept(journey, start);
  }
  // A drawn world (a seed and who comes into it) begun alike is drawn once in a process, as a campaign is: the
  // silent lord's specs each drew a1 and waited nine days to reach the keep, 90 s a case before anything was tried.
  static async drawn(seed: string, drawn: Drawn): Promise<Kept> {
    const start = JSON.stringify(['drawn', seed, drawn]);
    const again = Kept.resumed(start);
    if (again) { return new Kept(again, start); }
    const journey = Journey.of(await DrawnWorld.start(seed, drawn, NodeBundleSource.shared));
    Kept.keep(start, journey);
    return new Kept(journey, start);
  }
  // Its journey, for a spec whose cases each begin the same life and go their own ways from it (OR-13824: a life's
  // drawing is some four seconds and its resume a fifth of one).
  static async begun(seed: string, drawn: Drawn): Promise<Journey> { return (await Kept.drawn(seed, drawn)).journey; }
  // The same, as `kyrie play` is asked for it.
  static asked(args: string[]): Promise<Journey> {
    return Kept.of(`asked ${JSON.stringify(args)}`, async () => (await PlayTool.start(PlayTool.parse(args))).journey);
  }
  // A game a spec makes its own way (a country assembled and its gates gone through, facts given, a prefix played
  // that every case shares), made once in a process under the name the spec gives it and resumed for each case after
  // (Mission 21, LC-04: the Slack's cases each assembled a country and travelled five gates, then played the same
  // dozen steps, before anything was tried). The name must say everything the making depends on.
  static async of(name: string, make: () => Promise<Journey>): Promise<Journey> {
    const key = JSON.stringify(['made', name]), again = Kept.resumed(key);
    if (again) { return again; }
    const journey = await make();
    Kept.keep(key, journey);
    return journey;
  }
  // A journey played alike resumed (OR-9510): the journey a spec holds, its plays going through the steps kept, so that
  // a spec written on a journey keeps its every line. The adventures' specs each played the same prefixes again (45
  // files, 127 kept minutes). What the spec holds is always the game as the last play left it (a resumed journey where
  // a kept prefix was found). Begun afresh (a campaign's second start in a process is some 20 ms, its resume 150), and
  // kept only where what was played since the last kept point is worth a resume (Kept.worth). Kept only while the
  // steps say what the game is: once anything else changes it (a fact given, someone put, a check forced other than it
  // began, a field of the journey set), every play after is played on the journey as it stands, nothing kept or
  // resumed. forced: every check from the start comes out so (Journey.roll), part of what it began from.
  static async journey(campaign: string, seed: string,
    options: Parameters<typeof Journey.start>[2] & { forced?: 'pass' | 'fail' } = {}): Promise<Journey> {
    const { forced, ...rest } = options;
    const key = JSON.stringify(['journey', campaign, seed, rest.party ?? null, forced ?? null]);
    const kept = new Kept(await Journey.start(campaign, seed, rest), rest.source ? `${key}|${Math.random()}` : key);
    kept.forced = forced; kept.journey.campaign.forced = forced;
    return kept.live();
  }
  // What is played since the last point kept or resumed before it is worth keeping, in milliseconds: a checkpoint is
  // some 100 ms to take and 150 to resume (quittance's 212 specs: 346 s afresh, 319 kept at 1.5 s, 312 at 0.3 s; two of
  // Ombra's files, 168 s kept at every play, 103 at 0.25 s, 85 at this).
  static worth = 1000;
  private forced?: 'pass' | 'fail';
  private since = 0;
  private live(): Journey {
    let off = false;
    const play = async (...steps: string[]): Promise<string> => {
      const was = this.journey, from = was.taken.length;
      off ||= was.campaign.forced !== this.forced || was.campaign.world !== this.left;
      if (off) { return was.play(...steps); }
      const now = await this.worthy(steps);
      // A journey resumed has played the steps of this play too: what they told, and where the play began (latest).
      if (now !== was) { Reflect.set(now, 'played', from); }
      return now.taken.slice(from).map(t => t.told).join('');
    };
    return new Proxy(this.journey, {
      get: (_, name) => {
        if (name === 'play') { return play; }
        const j = this.journey, value = Reflect.get(j, name, j) as unknown;
        return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(j) : value;
      },
      set: (_, name, value) => { off = true; return Reflect.set(this.journey, name, value); },
    });
  }
  // As play, but each point kept only where what was played since the last is worth it.
  private async worthy(steps: string[]): Promise<Journey> {
    let from = 0;
    for (let n = steps.length; n > 0 && !from; n--) {
      const again = Kept.resumed(this.at(steps, n), Kept.trusted);
      if (again) {
        again.pagesAre(this.journey.pagesKept); this.journey = again; again.campaign.forced = this.forced;
        from = n; this.since = 0;
      }
    }
    for (let i = from; i < steps.length; i++) {
      const began = performance.now();
      await this.journey.play(steps[i]!);
      this.since += performance.now() - began;
      if (this.since >= Kept.worth) { Kept.keep(this.at(steps, i + 1), this.journey); this.since = 0; }
    }
    this.key = this.at(steps, steps.length); this.left = this.journey.campaign.world;
    return this.journey;
  }
  // The steps played, from where the longest of their beginnings was played before, if it was; kept again once what was
  // played since the last point kept is worth it (OR-13824: it had been kept at the end of every play, and a walk of
  // two hundred steps, a play each, paid for two hundred checkpoints that nothing resumed: a minute of its 70 s).
  async play(...steps: string[]): Promise<Journey> {
    if (this.journey.campaign.world !== this.left) { this.key = `${this.key}|${Math.random()}`; }
    let from = 0;
    for (let n = steps.length; n > 0 && !from; n--) {
      const again = Kept.resumed(this.at(steps, n));
      if (again) { again.pagesAre(this.journey.pagesKept); this.journey = again; from = n; this.since = 0; }
    }
    for (let i = from; i < steps.length; i++) {
      const began = performance.now();
      await this.journey.play(steps[i]!);
      this.since += performance.now() - began;
      if (this.since >= Kept.worth) { Kept.keep(this.at(steps, i + 1), this.journey); this.since = 0; }
    }
    this.key = this.at(steps, steps.length); this.left = this.journey.campaign.world;
    return this.journey;
  }
  // A journey that reads its pages only as they are told keeps and resumes its own: its steps' pages were never built,
  // and one that keeps its pages could not read them (StepPage).
  private at(steps: string[], n: number): string {
    const read = this.journey.pagesKept === 'read' ? '|read' : '';
    return `${this.key}${read}|${JSON.stringify(steps.slice(0, n))}`;
  }
  // A checkpoint this process kept is resumed as the engine resumes the starts it keeps (StartSnapshots): its module
  // not validated again, its facts as it kept them, and held to its record's last checksum (PlaySession.resume).
  private static readonly trusted = { trusted: true, settled: true };
  // A game as it stands, to be gone on from beside it as whoever took up its save would: its frontier its own, where a
  // copy (PlaySession.copy) has no story brought in by what happens in it, and no province installed as it is entered.
  static beside(s: PlaySession): PlaySession { return this.taken(structuredClone(s.checkpoint()), this.trusted); }
  private static taken(kept: SessionCheckpoint, handed: Parameters<typeof PlaySession.resume>[1]): PlaySession {
    return DrawnWorld.again(PlaySession.resume(kept, handed), NodeBundleSource.shared);
  }
  private static resumed(key: string, handed: Parameters<typeof PlaySession.resume>[1] = {}): Journey | undefined {
    const kept = this.kept.get(key);
    if (!kept) { return undefined; }
    this.kept.delete(key); this.kept.set(key, kept);
    this.hits++;
    // A drawn world's frontier (what it held back, drawn when the company goes there) is the world's again, as a
    // save resumed in the terminal has it (Kyrie.resume).
    const journey = Journey.of(this.taken(kept.checkpoint, handed));
    journey.taken.push(...StepPage.restored(structuredClone(kept.taken)));
    return journey;
  }
  private static keep(key: string, journey: Journey) {
    const taken = structuredClone(StepPage.stored(journey.taken));
    this.kept.set(key, { checkpoint: journey.session.checkpoint(), taken });
    while (this.kept.size > this.most) { this.kept.delete(this.kept.keys().next().value!); }
  }
}
