import type { CampaignView } from '../campaign-view';
import { ModuleWriter } from 'kyr-lang';
import type { Screen } from './screen-types';
import { Leaves } from './leaves';
import type { Candidate } from './promotion';

// Where a company that needs a bed is led: one a step from here it can pay for, at night or hurt; and a hurt company in
// a settlement is never led nothing (hurt counts as night and weariness do; see Affordances.served): where no bed is a
// step away, a rest it can take here, and else the way out it came by. A mage at two of five hit points, home from the
// barrow to a store she had talked out, had been led nothing.
type Abed = { night: boolean; weary: boolean; hurt: ReadonlySet<string>; emptied?: 'bed' | 'dusk' };
export class CompanyLodging {
  // Where a bed is to be had from here, in a settlement at night, weary or hurt, when no one here offers one: whoever
  // offers lodging, where they are, through a door or across the town (RL1, T176: OR-7534).
  // Or by day with nothing else on, a site emptied until first light (emptied: EmptyBelow, OR-10570).
  // The company's own room first, whoever lets a bed where it stands (OR-8543: a loft bought, and at night the
  // innkeeper's pallet led to).
  // And with a level earned to be taken by it (wants, OR-11141).
  static bed(campaign: CampaignView, screen: Screen, schema: Map<string, string>, emptied = false): { bed?: string } {
    const w = campaign.world, { daylight, weary } = screen.expedition;
    if (!(daylight === 'night' || weary || emptied || screen.party.some(CompanyLodging.wants))) { return {}; }
    const near = [...screen.exits.filter(e => e.local).map(e => e.destination), ...screen.around ?? []];
    const own = this.own(campaign), kept = near.find(d => own.has(d.id));
    if (own.has(screen.place.id)) { return {}; }
    if (kept) { return { bed: kept.id }; }
    if (!w.relates('offers') || !w.relates('serviceOf')
      || [...schema.values()].some(k => k.startsWith('take_lodging'))) { return {}; }
    // Only a bed the company can pay for: one too dear had been led to as "a bed for the night", and nothing there to
    // take (round 8, M: a hayloft at a hamlet's yard, the purse short).
    const purse = w.number(ModuleWriter.call('quantity', campaign.playerActor ?? 'party', 'gold'));
    const hosts = w.related('offers').filter(r => w.test(ModuleWriter.call('serviceOf', r.args[1]!, 'lodging'))
      && w.number(ModuleWriter.call('fee', r.args[1]!)) <= purse);
    const rooms = new Set(hosts.map(r => w.one('at', r.args[0]!)).filter(Boolean));
    const bed = near.find(d => rooms.has(d.id))?.id;
    return bed ? { bed } : {};
  }
  // One of the company whom a bed would do good at any hour: hurt, or with a level earned and not yet taken.
  static wants(this: void, m: Screen['party'][number]): boolean {
    return m.hp < m.maxHp / 2 || (m.hp > 0 && !!m.toward?.ready);
  }
  // The rooms the company keeps (the rules' keepsRoom: a room let by the week, a loft bought outright).
  private static own(campaign: CampaignView): Set<string> {
    const w = campaign.world, company = campaign.playerActor ?? 'party';
    return new Set(w.relates('keepsRoom') ? w.related('keepsRoom').filter(r => r.args[0] === company).map(r => r.args[1]!) : []);
  }
  // What a bed is led for, in its host's talk (abed) and of the way to it (toBed).
  static abed(needs: Abed): string { return this.words[this.reason(needs)].abed; }
  static toBed(needs: Abed): string { return this.words[this.reason(needs)].toBed; }
  private static readonly words = { night: { abed: 'for the night', toBed: 'a bed for the night' },
    emptied: { abed: 'until first light', toBed: 'a bed until first light' },
    weary: { abed: 'a rest for the weary', toBed: 'a bed, against weariness' },
    grown: { abed: 'to take the level earned', toBed: 'a bed, to take the level earned' } };
  private static reason(needs: Abed): keyof typeof CompanyLodging.words {
    return needs.night ? 'night' : needs.weary || needs.hurt.size ? 'weary' : needs.emptied ? 'emptied' : 'grown';
  }
  // Whoever lets a bed, led to for the bed itself, never for the next thing there is to ask them (OR-10347).
  static letting(c: Candidate): Candidate { return c.leaves?.night ? Leaves.word(c, c.leaves.night) : c; }
  // A rest that rests: not one with nothing to eat (care.kyr's rest_unfed), which only says that it cannot be had. It
  // had been led to over and over: at Lugh's shrine, 28 times running (the repetition census's s0 gold-follower), and
  // in the pit under the mill, once Morrow's men had the company's food (OR-10885).
  static mends(c: Pick<Candidate, 'kind' | 'does'>): boolean {
    return (c.kind === 'rest' || c.kind === 'camp') && c.does !== 'rest_unfed';
  }
  static rest<P>(cands: Candidate[], needs: { hurt: Set<string>; settled: boolean },
    promote: { gild(c: Candidate): P; wayOut(c: Candidate): P }): P[] {
    if (!needs.hurt.size || !needs.settled) { return []; }
    const rest = cands.find(c => !c.barred && this.mends(c));
    if (rest) { return [promote.gild(rest)]; }
    const way = cands.find(c => !c.barred && !!c.exit && c.kind === 'way');
    return way ? [promote.wayOut(way)] : [];
  }
}
