import { Undertakings } from '../../src/presentation/undertakings';
import type { PlaySession } from '../../src/session/play-session';
import { QuantityExpeditions } from '../quantity/expeditions';
import type { Stager } from '../quantity/staging';
import { ColourHoldings } from './colour-holdings';
import { WeekLedger, type Lived } from './week-ledger';

type Expeditions = Stager & { as: string; standing(s: PlaySession): boolean;
  trip(s: PlaySession, n: number, seen: Map<string, Set<string>>): Promise<unknown> };

// The quantity gate's careful player, gone on with for the week, and the herbs' errand run between two trips.
export class CarefulWeek {
  private static readonly run = QuantityExpeditions as unknown as Expeditions;
  private ledger?: WeekLedger;
  private play?: PlaySession['command'];
  constructor(private readonly days: number) {}
  // The gate's own hooks (QuantityExpeditions.run): the life kept from its start, none of its questions answered.
  readonly start = (s: PlaySession): void => {
    this.play = s.command.bind(s);
    this.ledger = new WeekLedger(s, this.days);
    s.command = this.command;
  };
  readonly on = (): boolean => false;
  private readonly command = async (...a: Parameters<PlaySession['command']>) => {
    const at = ColourHoldings.here(this.ledger!.session), out = await this.play!(...a);
    this.ledger!.read(a[0].key, at);
    return out;
  };
  async live(seed: string, who: string): Promise<Omit<Lived, 'life' | 'ms'>> {
    const { run } = CarefulWeek, as = run.as;
    run.as = who;
    try {
      await QuantityExpeditions.run(0, { grammar: true }, seed, { start: this.start, on: this.on });
      const ledger = this.ledger!, s = ledger.session, seen = new Map<string, Set<string>>();
      for (let n = 1; !ledger.over && run.standing(s); n++) {
        await run.trip(s, n, seen);
        await this.herbs(s);
      }
      return ledger.told(ledger.ended);
    } finally { run.as = as; }
  }
  // Between two trips, the herbs' errand where the page holds it for an aim: the bunch fetched, and steeped.
  private async herbs(s: PlaySession): Promise<void> {
    if (!s.campaign.running) { return; }
    await CarefulWeek.run.walk(s, 'region__s1_taproom');
    await this.errand(s, '_wood_fetch', 'region__s1_wood_ride', /_wood_pick(?![a-z])/);
    await this.errand(s, '_wood_bring', 'region__s1_taproom', /_wood_steep(?![a-z])/);
  }
  private async errand(s: PlaySession, aim: string, place: string, act: RegExp): Promise<void> {
    if (!Undertakings.held(s.campaign).some(o => o.id.endsWith(aim))) { return; }
    await CarefulWeek.run.walk(s, place);
    const id = CarefulWeek.run.ids(s).find(x => act.test(x));
    if (id) { await CarefulWeek.run.act(s, id); }
  }
}
