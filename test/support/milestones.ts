import type { PlaySession } from '../../src/session/play-session';
import type { Creature } from '../../src/creature';
import { ItemCatalog } from '../../src/item-catalog';
import { Knowing } from '../../src/presentation/knowing';
import { WornSlots } from '../../src/presentation/worn-slots';

export type Milestone = 'company' | 'prize' | 'full';

// What an opening has to come to beside the loop's own steps (DR-510, the owner's press counts): somebody taken on; a
// prize, which is a reason to go on (a wonder in the pack, a level gained, or fifty coin's worth more than the life set
// out with); and somebody carrying about as much as they can, so that what to leave behind is a choice.
export class Milestones {
  static readonly rich = 50;
  // Of what one can carry, the share at which the next find has to be weighed.
  static readonly near = 0.9;
  // What each of the company came with: what a newcomer brings is no find.
  private readonly came = new Map<string, { level: number; wonders: number }>();
  private worth: number;
  private readonly begun: number;
  constructor(private readonly s: PlaySession) {
    const party = this.party();
    this.begun = party.length;
    this.worth = Knowing.coin(s.campaign, 'party') ?? 0;
    party.forEach(c => this.welcome(c));
  }
  reached(): Milestone[] {
    const party = this.party(), { catalog } = this.s.campaign;
    party.filter(c => !this.came.has(c.id)).forEach(c => this.welcome(c));
    const now = (Knowing.coin(this.s.campaign, 'party') ?? 0) + party.reduce((n, c) => n + this.goods(c), 0);
    const prize = now >= this.worth + Milestones.rich || party.some(c => c.base.level > this.came.get(c.id)!.level
      || this.wonders(c) > this.came.get(c.id)!.wonders);
    const full = party.some(c => {
      const { carried, most } = WornSlots.load(catalog, c);
      return carried >= Milestones.near * most;
    });
    return [...party.length > this.begun ? ['company' as const] : [], ...prize ? ['prize' as const] : [],
      ...full ? ['full' as const] : []];
  }
  private party(): Creature[] {
    const { partyIds, creatures } = this.s.campaign.readout;
    return creatures.filter(c => partyIds.includes(c.id));
  }
  private welcome(c: Creature): void {
    this.came.set(c.id, { level: c.base.level, wonders: this.wonders(c) });
    this.worth += this.goods(c);
  }
  private kinds(c: Creature): string[] { return (c.state.inventory ?? []).map(i => i.definition); }
  private wonders(c: Creature): number { return this.kinds(c).filter(k => ItemCatalog.wonder(k)).length; }
  private goods(c: Creature): number {
    const { catalog } = this.s.campaign;
    return this.kinds(c).reduce((n, k) => n + (catalog.find(k)?.value ?? 0), 0);
  }
}
