import { AdventureCensus, type Step } from '../../scripts/adventure-census';
import type { Campaign } from '../../src/campaign/campaign';
import { Undertakings } from '../../src/presentation/undertakings';
import { PlaceShelter } from '../../src/place-shelter';
import type { HonestPlayer } from './honest-player';

// How far toward an adventure of its hex a led life comes (OR-8125, DR-385), and how soon: read of each page, before it
// is answered. Moves under the ground are not counted, up to as many again as a walk has: a life busy with the deep of
// its own town is not adrift (OR-11621).
// since: the move of open ground it first came so far at; inside: the adventure it came into, still in it or not.
export interface TowardRead { step: Step; since: number; moves: number; all: number; at: string; inside?: string;
  fell?: true }
export class Toward {
  static readonly moves = 120;
  static counted(seed: string): boolean { return AdventureCensus.seeds.includes(seed); }
  private step: Step = 'none';
  private since = 0;
  private n = 0;
  private all = 0;
  private below = false;
  private inside: string | undefined;
  constructor(private readonly c: Campaign) {}
  private get at(): string { return this.c.world.one('at', 'party') ?? ''; }
  // The page as it stands; the move made before it was of the ground it was made on.
  page(): void {
    if (this.all) { this.n += this.below ? 0 : 1; }
    this.all++;
    this.see();
  }
  private see(): void {
    const { c, at } = this, held = Undertakings.held(c).map(o => o.id);
    const now = AdventureCensus.step(at, held, Undertakings.followed(c)?.id);
    if (AdventureCensus.further(now, this.step)) { this.step = now; this.since = this.n; }
    this.inside ??= AdventureCensus.inside(at);
    this.below = PlaceShelter.of(c, at) === 'underground';
  }
  // Led on from where another reading leaves it, till it is in one, its moves are done, or the page leads nowhere; and
  // what the page was refused for, where it could not be followed.
  async on(h: HonestPlayer, page = () => { this.page(); }): Promise<string | undefined> {
    let refused: string | undefined;
    while (this.step !== 'entered' && this.n < Toward.moves && this.all < 2 * Toward.moves && this.c.running) {
      page();
      try { if (!await h.step()) { break; } } catch (e) { refused = (e as Error).message.slice(0, 300); break; }
    }
    this.see();
    return refused;
  }
  get read(): TowardRead {
    const { step, since, n: moves, all, at, c, inside } = this;
    return { step, since, moves, all, at, ...inside ? { inside } : {}, ...c.running ? {} : { fell: true as const } };
  }
}
