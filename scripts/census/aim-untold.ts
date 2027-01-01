import { EntityIndex, ObservationText } from 'kyr-lang';
import type { CampaignView } from '../../src/campaign-view';
import { Processes } from '../../src/process';
import type { ActFound, ActStop } from '../../src/presentation/act-search';

// What a life has been told so far, by the words of its pages and of what came of each act, for whether the reason of
// a step is in any of them (AimBeside): a lead that turns on something never told is a fault (OR-14208).
export class AimUntold {
  private static readonly lives = new WeakMap<object, AimUntold>();
  private read = 0;
  private readonly words = new Set<string>();
  private text = '';
  // The places that a way drawn has gone to, by whatever name the page gave it.
  private readonly ways = new Set<string>();
  // The aims whose giver said, as it was given, that its fight is beyond the company (Outmatched.warning).
  readonly warned = new Set<string>();
  static of(campaign: CampaignView): AimUntold {
    return this.lives.get(campaign) ?? this.lives.set(campaign, new AimUntold()).get(campaign)!;
  }
  // A page as it is drawn, and all that was done since the last of them.
  page(campaign: CampaignView, drawn: unknown): void {
    this.take(drawn);
    this.take(campaign.history.slice(this.read));
    this.read = campaign.history.length;
    this.text = [...this.words].join('\n').toLowerCase();
  }
  private take(x: unknown): void {
    if (typeof x === 'string') {
      // An id is no word of the page's.
      if (!/^[\w:(),.|+-]*[_(:|][\w:(),.|+-]*$/.test(x)) { this.words.add(x); }
    } else if (x && typeof x === 'object') {
      const { destination: to } = x as { destination?: { id: string } };
      if (to) { this.ways.add(to.id); }
      Object.values(x).forEach(v => { this.take(v); });
    }
  }
  // What the search's step turns on that no text has named: where it goes, whom it asks, what it is to have, and the
  // fight that it goes round or asks a hand for.
  // The place that the aim's author says it is at is the aim's own word.
  untold(campaign: CampaignView, aim: string, { step, stopped }: ActFound): string[] {
    const ids = [step?.at, step?.whom, step?.thing, step?.seller].flatMap(id => id ?? []);
    const def = campaign.module.objectives?.find(o => o.id === aim);
    const { actionAt, routeTo } = def ? Processes.of(campaign, def).target : {};
    return [...new Set(ids)].filter(id => id !== actionAt && id !== routeTo && !this.told(campaign, id))
      .concat(stopped.flatMap(s => this.fight(campaign, aim, s)));
  }
  private fight(campaign: CampaignView, aim: string, stop: ActStop): string[] {
    if (stop.kind !== 'deadly' || !stop.band) { return []; }
    const told = stop.by === 'giver' ? this.warned.has(aim)
      : this.told(campaign, stop.at) && (stop.by === 'heard' || this.told(campaign, stop.band));
    return told ? [] : [`${stop.by}:${stop.band}`];
  }
  private told(campaign: CampaignView, id: string): boolean {
    if (this.ways.has(id)) { return true; }
    const name = EntityIndex.of(campaign.module.entities).byId.has(id) ? ObservationText.label(campaign.world, id)
      : campaign.catalog.definition(id)?.name ?? id;
    return this.text.includes(name.split(', ')[0]!.toLowerCase().replace(/^(the|a|an) /, ''));
  }
}
