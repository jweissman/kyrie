import { Marks } from '../ui/marks';
import type { Screen } from '../ui/screen-types';
import { AimSaid } from './aim-said';
import { Engaged } from './engaged';
import type { Promoted } from './glance-types';

// Where the company is shut in: here (the place, who and what is in it), and where its barred ways go.
interface Confined { here: ReadonlySet<string>; beyond: ReadonlySet<string> }
// The journey held by the host (see EngineHost.bound), and whether the game was just taken up again.
export interface Host { bound?: { id: string; name: string; minutes: number }; resumed?: boolean; elapsed?: number }

// The acts the host leads the glance with: the journey set out on, and the aim to follow.
export class HeldActs {
  static of(host: Host): { bound?: Promoted } {
    const bound = host.bound && { choice: `travel:${host.bound.id}`, command: `travel:${host.bound.id}`,
      label: `Go on to ${host.bound.name}`, why: 'bound' as const, facets: ['here' as const, 'aimed' as const],
      tier: 1 as const, aspects: ['undertaking' as const], note: 'where you set out for',
      marks: Marks.journey(host.elapsed ?? 0, host.bound.minutes) ? [Marks.dusk] : [] };
    return { bound };
  }
  // The aim to follow is one more act beside the world's, never in place of one (the terminal leads with them).
  static with(acts: Promoted[], pull?: Promoted): Promoted[] {
    // After what is urgent (tier 0: a danger, an answer), never before it.
    const at = acts.findIndex(a => a.tier > 0), i = at < 0 ? acts.length : at;
    return pull ? [...acts.slice(0, i), pull, ...acts.slice(i)] : acts;
  }
  // Which aim is offered to be followed: the company's own errand, else the first held (as the Notes list them).
  // Shut in (every way from here barred), the aim about here first (its places here, or among who and what is here, or
  // where the barred ways go): under the shrine, its trapdoor pinned, the undercroft's own aim had been offered after
  // the brothers' errand, which has no step there (OR-2321).
  static pull<A extends { own?: true; places?: string[] }>(aims: A[], confined?: Confined): A | undefined {
    const out = confined && (this.about(aims, confined.here) ?? this.about(aims, confined.beyond));
    return out ?? aims.find(a => a.own) ?? aims[0];
  }
  private static about<A extends { places?: string[] }>(aims: A[], at: ReadonlySet<string>): A | undefined {
    return aims.find(a => a.places?.some(p => at.has(p)));
  }
  // Where every way from here is barred: here, with who and what is here; and the places the ways lead to. A place
  // with no way out to be seen is shut in too: at the foot of the ravine, its ladder not yet found, the drove's errand
  // had been offered before the ravine's own aim (OR-2310).
  static confined(screen: Pick<Screen, 'exits' | 'place' | 'people' | 'things'>): Confined | undefined {
    const ways = screen.exits ?? [];
    if (!ways.every(e => e.blocked)) { return undefined; }
    return { here: new Set([screen.place.id, ...(screen.people ?? []).map(p => p.id),
      ...(screen.things ?? []).map(t => t.id)]), beyond: new Set(ways.map(e => e.destination.id)) };
  }
  // An aim held and none followed, offered to be followed, as any act is (the owner, 15 November: one action grammar,
  // no stray buttons): the glance's own act, so that every client is offered it and does it the same way (the
  // session's `follow:<aim>`).
  // None while the company is engaged, by a threat or an occasion: it resolves what is in front of it first (OR-163:
  // Engaged; OR-177: stopped for the old woman's riddle, the drove's aim to take up had led the page's menu, above
  // her answers, where the engine's frame and the runner held only the riddle and the ways off).
  // Nor in the pitch dark: a life begun in the dark is first the senses and a light (the owner, 28 November: "you begin
  // in the dark"); the undercroft's first frame had offered the brothers' errand beside the light and the wall felt
  // for, four acts where the dark keeps three (OR-2321). Its aims are still held, and in the Notes.
  static follow(screen: Pick<Screen, 'aims' | 'warned' | 'engaged' | 'dark' | 'exits' | 'place' | 'people' | 'things'>): Promoted | undefined {
    const aims = screen.aims ?? [], pull = this.pull(aims, this.confined(screen));
    if (!pull || aims.some(a => a.followed) || Engaged.holds(screen) || screen.dark) { return undefined; }
    const choice = `follow:${pull.id}`;
    // Said by the aim's own words, no prefix (OR-72: "Follow: Look along the road between Mistshaw" read as following a
    // road); what it is, a decision and not an act in the world, is its note.
    return { choice, command: choice, label: AimSaid.short(pull.text), why: 'held', aim: pull.id, facets: ['here'], tier: 1,
      aspects: [], note: 'take it up as your aim', marks: [] };
  }
}
