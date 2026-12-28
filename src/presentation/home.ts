import { ModuleWriter } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import type { Candidate } from './promotion';
import { Knowing } from './knowing';
import type { Choice } from './choice-list';
import { ChoicePrice } from './choice-price';

// The company's own place (OR-7794): a room the world holds the company keeps (the rules' keepsRoom: a room let by the
// week, a loft bought outright). Standing in it, the place's own acts lead, read from the world and never from an
// author's flag: an act on a thing standing in the room (a chest, a shelf), an act on the room itself (a night in its
// bed), and the talk of a companion asked to wait there. In the bought loft only "Search here" had led, the bed, the
// chest, the shelf and the friend waiting up there under "Something else…".
// slept: the company woke in its own bed within the last six hours (the rules' sleep_own_room). The bed is there to be
// slept in still, and is not led till they are over: at seven in the morning a page had led back to it thirteen times.
export interface HomeReading { home: string; fixtures: Set<string>; waiting: Set<string>; slept?: true }
export class Home {
  static reading(campaign: CampaignView, screen: Screen): { home?: HomeReading } {
    const here = screen.place.id, kept = Knowing.kept(campaign, { here, people: screen.people.map(p => p.id),
      things: screen.things.map(t => t.id) });
    return kept ? { home: { home: here, ...kept, ...this.slept(campaign) ? { slept: true } : {} } } : {};
  }
  private static slept({ world, playerActor = 'party' }: CampaignView): boolean {
    return world.measures('lastSlept') && world.number(ModuleWriter.call('lastSlept', playerActor))
      > world.number(ModuleWriter.call('watch', 'clock'));
  }
  // Its acts given the place's reason of its own (Promotion's home): never a way, a wait or a search, which the room
  // shares with any other. Nor is the room searched for its own signs: its tellings of itself (the loft yours, the
  // shelf's find, a friend waiting) are the company's own doing, nothing hidden; "Search here" had led for them.
  static led(home: HomeReading | undefined, args: Map<string, string[]>, cands: Candidate[]): Candidate[] {
    if (!home) { return cands; }
    return cands.map(c => c.kind === 'search' ? { ...c, whys: c.whys.filter(w => w !== 'sign') }
      : this.is(home, args, c) && !c.whys.includes('home') ? { ...c, whys: [...c.whys, 'home'] } : c);
  }
  // A room someone lets, or a house they would sell: a place of the company's own, which their talk is led for
  // (OR-8543: Finnan's loft had stood on the seventh page of his talk, and nothing had said it was to be had).
  static offered(leaves: Choice[], r: { homing?: ReadonlySet<string>; done: ReadonlySet<string> }):
    { why: 'home'; note: string; choice: Choice }[] {
    const to = leaves.find(c => r.homing?.has(c.command!) && !r.done.has(c.command!));
    return to ? [{ why: 'home', note: ChoicePrice.priced(to), choice: to }] : [];
  }
  // The bed of its own room, at night, weary or hurt: the first of what is done there.
  static abed(c: Choice, r: { schema: ReadonlyMap<string, string>; needs: { abed?: boolean } }): boolean {
    return !!r.needs.abed && r.schema.get(c.command ?? '') === 'sleep_own_room';
  }
  private static is(home: HomeReading, args: Map<string, string[]>, c: Candidate): boolean {
    if (['way', 'step', 'travel', 'wait', 'search', 'attack'].includes(c.kind)) { return false; }
    if (home.slept && c.does === 'sleep_own_room') { return false; }
    if (c.kind === 'talk') { return !!c.subject && home.waiting.has(c.subject); }
    if (c.subject && home.fixtures.has(c.subject)) { return true; }
    return !c.subject && (args.get(c.choice) ?? this.called(c.command)).includes(home.home);
  }
  private static called(command: string | undefined): string[] {
    return /\(([^)]*)\)/.exec(command ?? '')?.[1]?.split(',').map(a => a.trim()) ?? [];
  }
}
