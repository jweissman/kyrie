import { ModuleParser, ModuleWriter } from 'kyr-lang';
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { Journey } from '../../src/session/journey';
import { PlaySession, type SessionCheckpoint } from '../../src/session/play-session';

// What a road answers: whether it is tolled, whether by nobody, and by how many.
export type Toll = [tolled: boolean, nobody: boolean, by: number];
// One life opened of the town of two roads (TwoRoads), played by the page's own labels, and what a spec reads of it.
export class TownLife {
  readonly journey: Journey;
  constructor(readonly session: PlaySession) { this.journey = Journey.of(session, true); }
  get campaign() { return this.session.campaign; }
  asks(text: string): boolean { return this.campaign.world.test(ModuleParser.predicate(text)); }
  // What the inn asks for a ration, and how many it has.
  get inn(): [price: number, stock: number] {
    const read = (name: string) => this.campaign.world.number(ModuleWriter.call(name, 'town__oak_innkeeper', 'rations'));
    return [read('goodsPrice'), read('quantity')];
  }
  // Each road, east and west.
  get tolls(): Toll[] {
    return ['east', 'west'].map(r => [this.asks(`tolls(?who, town__${r})`), this.asks(`not tolls(?who, town__${r})`),
      [1, 2].filter(n => this.asks(`count(tolls(?who, town__${r})) >= ${n}`)).length]);
  }
  // Out to a road, its bar put down or taken up, and back in at the inn.
  async bar(r: string, how: 'put down' | 'taken up'): Promise<this> {
    return this.play('To the green', `To the ${r} road`, `Have the ${r} bar ${how}`, 'To the green', 'To the Bell');
  }
  async play(...steps: string[]): Promise<this> { await this.journey.play(...steps); return this; }
  // What the page says of dear food as the company comes in, and the ration it offers by the one, beside as many as the
  // company lacks (OR-13425).
  get said(): string[] {
    return (this.journey.latest.match(/[^.\]]*\btoll on the road[^.]*\./g) ?? []).map(s => s.trim());
  }
  get offered(): string | undefined {
    return PlayerFrame.of(this.campaign).rows.map(r => r.choice.name).find(n => /\bone ration\b/.test(n));
  }
  // Kept as the page keeps a game, and opened again.
  reopened(): TownLife {
    return new TownLife(PlaySession.resume(JSON.parse(JSON.stringify(this.session.checkpoint())) as SessionCheckpoint));
  }
  // The rules that fired while this was done, in their order, each with what it changed.
  static async fired(work: () => unknown): Promise<string[]> {
    const fired: string[] = [], before = CampaignTick.witness;
    CampaignTick.witness = (rule, changes) => { fired.push(`${rule}: ${changes.join('; ')}`); };
    try { await work(); } finally { CampaignTick.witness = before; }
    return fired;
  }
}
