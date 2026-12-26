import { ParseCache } from 'kyr-lang';

// What an operation cost, stage by stage, so that a small one which draws in much of the setting is seen doing it (the
// owner, 14 November: the cost of parsing Kyr, installing modules, invoking Deem, instantiating a world or starting a
// session made explicit, measurable, and incurred only where the operation needs it). Each boundary notes itself
// here as it is crossed: how many times, how long, and how much it read. A stage's time includes the stages within
// it (an install includes its parses). Counting is all it does: nothing is cached or skipped by it.
//   const before = Costs.mark(); …; Costs.since(before)   or   bun scripts/load-costs.ts
export type Stage =
  // Kyr text parsed, and parses taken from the cache (in the process or on disk) instead.
  | 'parse' | 'parse kept'
  // A parse by its parts (the review of generated parsing, 20 November, §4): the grammar's match, the lowering into a
  // module (the semantics), the cache's copy of it, and what keeping it where the process keeps parses cost; bytes
  // the text's UTF-8 size. 'parse' is match and lowering together, as it always was.
  | 'parse match' | 'parse lower' | 'parse clone' | 'parse store'
  // A module's own files compiled before (joined and shadowed), taken from where its parses are kept.
  | 'compiled kept'
  // An installation's symbols bound (ModuleSymbols.bind: its imports and exports resolved on the symbol table).
  | 'bind'
  // A module bundle loaded and compiled, by its id (the canon, data/imbar, is `canon`).
  | 'install'
  // Its files and the shared rules' read (ModuleBundle.files), before any is parsed.
  | 'read'
  // Deem: a creature generated; a country drawn; a whole world composed around it; a campaign's kits composed into
  // its modules as it loads (a town's kit against its country: within the campaign's load, AX-09).
  | 'creature' | 'region' | 'world' | 'kits'
  // A campaign loaded and a session started; a screen built; what is told and led with (the glance). A session's
  // start is its campaign's load and the record begun beside it, so the two are nearly one figure: the session's own
  // share is what it is less the campaign's. And the frame's menu tree worked out (MenuTree, once for each screen and
  // glance a client frames: OR-2060).
  | 'campaign' | 'session' | 'screen' | 'leaf' | 'menu'
  // A view of the screen laid where a client draws it (ScreenViews, OR-8587: the rooms' plan), by its name.
  | 'view'
  // A start into a country kept (OR-7850), by its parts: the country drawn (WorldDrawings), its kits placed against
  // its files (RegionHeld), the country taken up (read, restored and copied: CountryCache.take), who comes installed
  // into it (the company's part, the start's modules, the kits), everyone's facts settled once the last is in, and the
  // joined whole checked.
  | 'drawing' | 'placed' | 'country' | 'company' | 'settle' | 'joined'
  // A country written, in its two steps (CountryWritten): its lines made and its places read of them, and then, its
  // kits placed, its module filed.
  | 'written'
  // The campaign made of the country's own module, as the first is in (CampaignAssembly.country).
  | 'made'
  // A game between commands said as its save (Campaign.save); and the compiled module of a room of the play
  // service written out whole and hashed, for its manifest (PlaySetup.begin).
  | 'saved' | 'module digest'
  // A campaign restored from its save (Campaign.restore: a room taken up again, a country read back from its store); a
  // room of the play service read from its file with the country it was opened in, and written to it.
  | 'restored' | 'room read' | 'room kept'
  // An install by its parts beside its load ('install'): the module joined to the world's (ModuleInstallations.
  // prepare), its people placed and their creatures made (populate), everyone's facts projected, its rules settled.
  | 'prepare' | 'populate' | 'project' | 'rules settled'
  // A placement taken up after the world was assembled, by its parts beside its installs (OR-9363): set where the world
  // installed whole holds it (JoinOrder.place), caught up through the watches it waited, and the names the world held
  // set where they stood (World.placed).
  | 'join' | 'caught up' | 'names placed'
  // And all of it, for all that are taken up at once (PendingPlacements.take): what was held back, made.
  | 'taken up'
  // Within a turn: what the company perceives worked out (PlayerView.observe, not taken from what it kept), the glance
  // (within the leaf), the ways set out on (Itineraries.shown, within the screen), and a command done (the engine's own
  // act, Campaign.executeAsync, a fight's waits on its controller within it); and what the player may do worked out
  // afresh (CampaignGrounding.offered): with the act, the decision the owner's budget is for (BRIEF.md §4: 15 ms).
  | 'observe' | 'glance' | 'itinerary' | 'act' | 'legal'
  // The player's rows asked for (PlayerView.choices: each ask copies them) and worked out afresh (a new list on offer):
  // one frame per player revision asks once (platform-separation.md, the trust thread).
  | 'rows asked' | 'rows'
  // Within the act, each watch's world rules asked and fired (CampaignTick.rules, timed by scripts/performance/map.ts):
  // the share AX-10 would index.
  | 'rules'
  // A command's own work in the session, outside the act (OR-521, what no stage had told): the command resolved and the
  // held aims read, the country beyond expanded, what the company is told, the undertakings settled and resumed, and
  // the step's digest.
  | 'resolve' | 'expand' | 'tell' | 'aims' | 'digest'
  // A turn told by the runner, whole (Runner.said: its screen, its leaf and what is offered within it).
  | 'frame';
export interface Cost { n: number; ms: number; bytes: number; ids: string[] }
export type Tally = Partial<Record<Stage, Cost>>;
export class Costs {
  private static readonly tally = new Map<Stage, Cost>();
  // The tally of the work under way, where something can tell one piece of work from another (test/support/cost-scope:
  // a spec's own, apart from what an earlier spec left running in the process; a probe's world had been charged a
  // whole world composed beside it, feat-told in a shard of CI). Not set in the browser: there every note is the
  // process's alone.
  static scope?: () => Map<Stage, Cost> | undefined;
  // Each stage as it ends, for an instrument that lays them out by when they ran, so that no moment is counted twice
  // though one stage holds another (scripts/performance/stage-ledger.ts).
  static heard?: (stage: Stage, ms: number) => void;
  static note(stage: Stage, ms: number, o: { bytes?: number; id?: string } = {}): void {
    this.heard?.(stage, ms);
    for (const tally of [this.tally, this.scope?.()]) {
      if (!tally) { continue; }
      const c = tally.get(stage) ?? { n: 0, ms: 0, bytes: 0, ids: [] };
      c.n++; c.ms += ms; c.bytes += o.bytes ?? 0;
      if (o.id && c.ids.length < 200) { c.ids.push(o.id); }
      tally.set(stage, c);
    }
  }
  static time<T>(stage: Stage, f: () => T, o: { bytes?: number; id?: string } = {}): T {
    const began = performance.now();
    try { return f(); } finally { this.note(stage, performance.now() - began, o); }
  }
  static async timed<T>(stage: Stage, f: () => Promise<T>, o: { bytes?: number; id?: string } = {}): Promise<T> {
    const began = performance.now();
    try { return await f(); } finally { this.note(stage, performance.now() - began, o); }
  }
  // The tally now, to be taken from later (see since).
  static mark(): Tally { return Object.fromEntries([...this.tally].map(([s, c]) => [s, { ...c, ids: [...c.ids] }])); }
  // What was spent since a mark.
  static since(mark: Tally = {}): Tally {
    const out: Tally = {};
    for (const [stage, c] of this.tally) {
      const was = mark[stage] ?? { n: 0, ms: 0, bytes: 0, ids: [] };
      if (c.n > was.n) {
        const ids = c.ids.slice(was.ids.length);
        out[stage] = { n: c.n - was.n, ms: c.ms - was.ms, bytes: c.bytes - was.bytes, ids };
      }
    }
    return out;
  }
  // A tally in a line: "parse 3 (12 KB, 40 ms) · install 4 (210 ms) · creature 1 (95 ms)".
  static said(t: Tally): string {
    return Object.entries(t).map(([stage, c]) => `${stage} ${c.n}${c.bytes ? ` (${Math.round(c.bytes / 1024)} KB, `
      : ' ('}${Math.round(c.ms)} ms)`).join(' · ') || 'nothing';
  }
}
// The language's parses counted here too (see ParseCache.costs).
ParseCache.costs = Costs;
