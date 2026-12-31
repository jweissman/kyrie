import { PlaySession } from '../../src/session/play-session';
import { Creation } from './creation';
import { Itineraries } from '../../src/presentation/itinerary';
import { MenuTree } from '../../src/frame/menu-tree';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenViews } from '../../src/presentation/screen-views';
import { ScreenModel } from '../../src/ui/screen-model';
import { StockOpenings } from '../../src/world/stock-openings';
import type { Message, Request } from '../../src/creation/protocol';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { CountryCache, type CountryStore } from '../../src/campaign/country-cache';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { Scenarios } from '../scenarios';
import { EngineAhead } from './engine-ahead';
import { ParsePack } from './parse-pack';
import { LifeLuck } from './life-luck';

// What setting out asks for: the campaign (or the generated region), and who comes, and why.
export type Starting = Omit<Extract<Request, { kind: 'begin' }>, 'kind'>;

// The engine's starts of a game: one made ready while the player reads the page, for the choices as they then stood,
// and the one Begin asks for, said to the page step by step while the player waits. A start made ready for choices
// since changed is given up at its next step: the worker does one thing at a time, and one had run on to its end
// before the start asked for could begin (the owner's iPad, twenty seconds, 11 November).
export class EngineStarts {
  private ready?: { key: string; started: Promise<PlaySession> };
  // The choices a Begin waits on, while it waits: a start made ready for them says how far it has got.
  private waiting?: string;
  // How long each step of the last start took, kept for its first frame (M19-49: where the wait goes).
  phases: { texts?: number; draw?: number; place?: number } = {};
  // The countries this player's starts come into, each made once and kept for the lives after it (OR-4544): this
  // engine's own, never another's nor the process's.
  // On disk too, where the process's composition root gives a store (the terminal's: TerminalAhead.countries, OR-7774),
  // so that a life made at creation in a new process comes into its country made before.
  static countryStore?: CountryStore;
  // Whether a life begun here owes its checks until after its first frame (OwedChecks): said by the page's worker
  // alone (engine-worker.ts). Every other host, a spec's, a gate's or the terminal's, checks a life before it begins.
  static owes = false;
  readonly countries = new CountryCache(EngineStarts.countryStore);
  // The dice of each life begun here (LifeLuck).
  readonly luck = new LifeLuck();
  constructor(private readonly creation: Creation, private readonly post: (message: Message) => void) {}
  // The rules read while the title is up: from what the site's build parsed (ParsePack) where it has, and only then,
  // so that their verbs, parsed afresh, are not a fifth of a second of the engine's start before the title's first
  // question is answered (OR-1138).
  warmRules(): void {
    void ParsePack.ready().then(() => ModuleBundle.warmRules(CanonVocabulary.context(), Scenarios.source()))
      .catch(() => undefined);
  }
  static key(r: Starting): string {
    return JSON.stringify([r.campaign, r.seed, r.party, r.terrain ?? null, r.origin ?? null, r.memorial ?? null,
      r.chain ?? null, r.opening ?? null]);
  }
  // A start made ready a moment after the life made was last changed (OR-08): the engine's own making (EngineCreation)
  // asks for it at each choice, for the start its set-out will ask, so that setting out finds it made or under way.
  // First the country's texts are read, for the reason chosen (never wasted: what is parsed is kept, whatever is chosen
  // next); only then the start, whose installing is given up at its next step if the choices change again meanwhile.
  private soon?: ReturnType<typeof setTimeout>;
  private warm?: { key: string; done: Promise<unknown> };
  // Only read: the country just drawn, before any choice is made (what a start made for the life it begins with does
  // is wasted on the first choice, and a spec that draws a country and sets out on none paid for one).
  readying(r: Starting, only?: 'read'): void {
    clearTimeout(this.soon); this.soon = undefined;
    const key = EngineStarts.key(r), country = EngineStarts.country(r);
    if (this.ready && this.ready.key !== key) { this.ready = undefined; }
    if (this.foreseen !== key) { this.foreseen = undefined; }
    if (this.warm?.key !== country) {
      const before = this.warm?.done ?? Promise.resolve();
      const done: Promise<void> = before.then(() => this.warmed(r, () => this.warm?.done === done))
        .catch(() => undefined);
      this.warm = { key: country, done };
    }
    const warm = this.warm.done;
    if (only) { this.next = undefined; return; }
    this.soon = setTimeout(() => {
      this.soon = undefined;
      void warm.then(() => { if (!this.soon && this.next === key) { this.prepare(r); } });
    }, EngineStarts.moment);
    this.next = key;
  }
  // The start the last change asked for: a warm finished after another change does not make ready the one before.
  private next?: string;
  // A start made ready before anything was asked of the country, while the title shows (OR-121: Set out now in under
  // a second): its texts read first, then the start itself, unless a choice or another country comes meanwhile.
  private foreseen?: string;
  foresee(r: Starting): void {
    this.readying(r, 'read');
    const key = EngineStarts.key(r);
    this.foreseen = key;
    void this.warm?.done.then(() => { if (this.foreseen === key) { this.prepare(r); } });
  }
  static readonly moment = 300;
  // What a new life's world is drawn for: what was chosen, and the stock opening creation begins it in (the one asked
  // for, none if "none", else its perk's or its country's: StockOpenings.chosen), kept with it so
  // that it is drawn again so.
  static at(r: Starting): Parameters<Creation['origin']>[3] {
    const opening = r.campaign === Creation.generated ? StockOpenings.chosen(r.seed, r.opening, r.party[0]?.perk)
      : undefined;
    return { ...r.terrain ? { terrain: r.terrain } : {}, ...r.origin ? { origin: r.origin } : {},
      ...r.memorial ? { memorial: r.memorial } : {}, ...r.chain ? { chain: r.chain } : {},
      ...opening ? { opening } : {} };
  }
  // What the country's texts are drawn by: not the life, but the country and the reason for coming.
  static country(r: Starting): string {
    return JSON.stringify([r.campaign, r.seed, r.terrain ?? null, r.origin ?? null, r.memorial ?? null,
      r.chain ?? null, r.opening ?? null]);
  }
  // A turn of the worker's loop first, so that the answer to what asked for it is sent before the reading begins.
  private async warmed(r: Starting, current: () => boolean): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 0));
    // A start made ahead for them has nothing to read (EngineAhead).
    if (!current() || r.campaign !== Creation.generated
      || EngineAhead.store && await EngineAhead.has(EngineStarts.key(r))) {
      return;
    }
    // Drawing reads the country synchronously. Finish its preload before drawing for a custom life.
    if (EngineAhead.store) { await EngineAhead.countries(r.seed); }
    if (!current()) { return; }
    const drawn = this.creation.origin(r.campaign, r.seed, r.party,
      { ...EngineStarts.at(r), countries: this.countries });
    this.drawnFor = { key: EngineStarts.key(r), world: drawn };
    const world = await drawn;
    if (current()) { await Creation.warm(world.path, world.source); }
  }
  // The world the texts were read for, kept for the start made for the same choices (OR-144): it had been drawn again
  // by the start, the same world a second time (a third of a second of a Set out now pressed while the country drew).
  // Taken once, and let go when another country is drawn.
  private drawnFor?: { key: string; world: ReturnType<Creation['origin']> };
  private origin(r: Starting, at: Parameters<Creation['origin']>[3]): ReturnType<Creation['origin']> {
    const kept = this.drawnFor?.key === EngineStarts.key(r) ? this.drawnFor.world : undefined;
    this.drawnFor = undefined;
    return kept ?? this.creation.origin(r.campaign, r.seed, r.party, { ...at, countries: this.countries });
  }
  // Nothing more begun, and what is under way finished (the reading, a start made ready): for whatever must know the
  // engine is idle, as a spec that makes a life and sets out on none (its warming had run on into the next spec and
  // been counted there: small/dark-need on CI).
  async settled(): Promise<void> {
    clearTimeout(this.soon); this.soon = undefined; this.next = undefined;
    await this.warm?.done;
    await this.ready?.started.catch(() => undefined);
  }
  // Nothing made ready any longer: a new country is being drawn.
  drop(): void {
    clearTimeout(this.soon); this.soon = undefined; this.ready = undefined; this.next = undefined;
    this.foreseen = undefined; this.drawnFor = undefined; this.warm = undefined;
  }
  prepare(r: Starting): void {
    const key = EngineStarts.key(r);
    if (this.ready?.key === key) { return; }
    const started = this.start(r);
    started.catch(() => { if (this.ready?.started === started) { this.ready = undefined; } });
    this.ready = { key, started };
  }
  // The start Begin asks for: the one made ready for the same choices, what is left of it, or a fresh one.
  // again: a life begun already, begun again as it was (LifeNotes): with its own dice.
  async take(r: Starting, again?: { luck?: string }): Promise<PlaySession> {
    const key = EngineStarts.key(r), ready = this.ready?.key === key ? this.ready.started : undefined;
    clearTimeout(this.soon); this.soon = undefined; this.next = undefined; this.foreseen = undefined;
    this.ready = undefined; this.waiting = key; this.saying = undefined;
    try {
      if (ready) { this.said('Placing its people'); }
      const session = await (ready?.catch(() => this.start(r, true)) ?? this.afresh(r));
      const luck = again ? again.luck : this.luck.of(r.seed);
      return luck ? session.fortuned(luck) : session;
    } finally { this.waiting = undefined; }
  }
  // A start begun now, once the country's texts being read for the same reason are read: begun beside the reading,
  // the two had parsed the same texts at once, each as slowly (a set-out at once after the last choice, 9–12 s).
  private async afresh(r: Starting): Promise<PlaySession> {
    const warm = this.warm?.key === EngineStarts.country(r) ? this.warm.done : undefined;
    // How long the texts were waited for is its own phase: said once, "Drawing the world" no longer marks their end
    // (OR-144), where test/cold-start had measured them between its two sayings.
    const waited = performance.now();
    if (warm) { this.said('Drawing the world'); await warm; }
    const texts = Math.round(performance.now() - waited), session = await this.start(r, true);
    if (warm) { this.phases = { texts, ...this.phases }; }
    return session;
  }
  // A stage said once: waited for, then begun, "Drawing the world" had been said twice running (OR-144).
  said(stage: string, step?: [number, number]): void {
    if (!step && stage === this.saying) { return; }
    this.saying = step ? undefined : stage;
    this.post({ kind: 'progress', stage, ...step ? { step } : {} });
  }
  private saying?: string;
  // The start for these choices as the page makes it, drawn (never taken up from a world made ahead): what the site's
  // build keeps of it (scripts/site-snapshots.ts).
  made(r: Starting): Promise<PlaySession> { return this.start(r, true, false); }
  private async start(r: Starting, asked = false, ahead = true): Promise<PlaySession> {
    const at = EngineStarts.at(r), key = EngineStarts.key(r);
    // A world made ahead for these very choices, taken up: nothing drawn or placed (EngineAhead, OR-2711). Asked only
    // where there is a store, so that a start without one begins drawing at once, as it always did (test/ready-start).
    const kept = ahead && EngineAhead.store && r.campaign === Creation.generated ? await EngineAhead.start(key)
      : undefined;
    if (kept) {
      this.phases = {};
      if (!asked) { await this.looked(key, kept); }
      return kept;
    }
    if (asked) { this.said('Drawing the world'); }
    if (r.campaign === Creation.generated) { await EngineAhead.countries(r.seed); }
    const began = performance.now();
    const origin = await this.origin(r, at);
    if (asked) { this.said('Placing its people'); }
    const drawn = performance.now();
    // An origin makes the protagonist what it says (their background, what they carry): the world's telling of them.
    // A drawn country's far placements are held back until neared or shown, as every client begins (OR-1822), and
    // those nearer through the first frame, taken up between frames (PendingPlacements.soon, OR-7850).
    const lazy = r.campaign === Creation.generated ? 'frame' as const : undefined;
    const session = await PlaySession.start(origin.path, r.seed, origin.source,
      { ...r.origin ? {} : { party: r.party }, ...lazy ? { lazy, owes: EngineStarts.owes } : {},
        step: this.step.bind(this, key, asked), countries: this.countries });
    this.phases = { draw: Math.round(drawn - began), place: Math.round(performance.now() - drawn) };
    // One made ready looks once at where it begins, as the first page will: the first look at a world is 0.4 s, a
    // second 0.05 s, and looking changes nothing of the game (test/set-out-ready: the checkpoint is a cold start's).
    if (!asked) { await this.looked(key, session); }
    // A generated world keeps what it was drawn for, so that its transcript can be replayed (see DrawnWorld).
    return lazy ? session.drawnFor({ party: r.party, ...at, lazy }) : session;
  }
  // The first page of a game told once before it is asked for, as the page's host will tell it: its screen, the ways to
  // where it could set out for, its lead and its rows. A page only reads the game (Narrator.leaf), so nothing of it is
  // changed, and what was worked out of the world is kept for the page itself (KeptParts, WorldMemo). By a screen alone
  // the country's ways were left to be searched from nothing as Set out now was pressed, once a village had somewhere
  // to set out for: half of what a player then waited (OR-13681).
  static look({ campaign }: PlaySession): void {
    const screen = ScreenViews.paged(campaign, Itineraries.framed(campaign, ScreenModel.build(campaign)));
    MenuTree.of({ screen, leaf: Narrator.leaf(campaign, screen) });
  }
  // One made ready: the screen first, then, a turn of the worker's loop later so that a press made meanwhile is heard,
  // the rest of the page, unless it has been asked for or given up.
  private async looked(key: string, session: PlaySession): Promise<void> {
    ScreenModel.build(session.campaign);
    await new Promise(resolve => setTimeout(resolve, 0));
    if (this.ready?.key === key) { EngineStarts.look(session); }
  }
  // Each part of the world taken in: said while it is waited for; given up if made ready for choices since changed.
  // It yields first, a turn of the worker's own loop, so that a Begin asked meanwhile is heard (an await alone does not
  // let a message in, and the stale start had run on to its end unheard).
  private async step(key: string, asked: boolean, n: number, of: number): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 0));
    if (asked || this.waiting === key) { this.said('Placing its people', [n, of]); return; }
    if (this.ready?.key !== key) { throw new Error('A start made ready for other choices was given up.'); }
  }
}
