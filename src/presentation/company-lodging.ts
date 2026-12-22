import type { CampaignView } from '../campaign-view';
import { ModuleWriter } from 'kyr-lang';
import type { Screen } from './screen-types';
import type { Candidate } from './promotion';

// Where a company that needs a bed is led: one a step from here it can pay for, at night or hurt; and a hurt company in
// a settlement is never led nothing (hurt counts as night and weariness do; see Affordances.served): where no bed is a
// step away, a rest it can take here, and else the way out it came by. A mage at two of five hit points, home from the
// barrow to a store she had talked out, had been led nothing.
export class CompanyLodging {
  // Where a bed is to be had from here, in a settlement at night, weary or hurt, when no one here offers one: whoever
  // offers lodging, where they are, through a door or across the town (RL1, T176: OR-7534).
  static bed(campaign: CampaignView, screen: Screen, schema: Map<string, string>): { bed?: string } {
    const w = campaign.world;
    const hurt = screen.party.some(m => m.hp < m.maxHp / 2);
    if (!(screen.expedition.daylight === 'night' || screen.expedition.weary || hurt) || !w.relates('offers')
      || !w.relates('serviceOf') || [...schema.values()].some(k => k.startsWith('take_lodging'))) { return {}; }
    // Only a bed the company can pay for: one too dear had been led to as "a bed for the night", and nothing there to
    // take (round 8, M: a hayloft at a hamlet's yard, the purse short).
    const purse = w.number(ModuleWriter.call('quantity', campaign.playerActor ?? 'party', 'gold'));
    const hosts = w.related('offers').filter(r => w.test(ModuleWriter.call('serviceOf', r.args[1]!, 'lodging'))
      && w.number(ModuleWriter.call('fee', r.args[1]!)) <= purse);
    const rooms = new Set(hosts.map(r => w.one('at', r.args[0]!)).filter(Boolean));
    const bed = [...screen.exits.filter(e => e.local).map(e => e.destination), ...screen.around ?? []]
      .find(d => rooms.has(d.id))?.id; return bed ? { bed } : {};
  }
  static rest<P>(cands: Candidate[], needs: { hurt: Set<string>; settled: boolean },
    promote: { gild(c: Candidate): P; wayOut(c: Candidate): P }): P[] {
    if (!needs.hurt.size || !needs.settled) { return []; }
    const rest = cands.find(c => !c.barred && (c.kind === 'rest' || c.kind === 'camp'));
    if (rest) { return [promote.gild(rest)]; }
    const way = cands.find(c => !c.barred && !!c.exit && c.kind === 'way');
    return way ? [promote.wayOut(way)] : [];
  }
}
