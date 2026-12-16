import { Earned, type Module, type Objective, type Operator, type Predicate, type World } from 'kyr-lang';
import { HexBoundary } from '../hex-boundary';

interface At { module: Module; world: World; playerActor?: string }

// A word of a place across the hex, held while the company carries no map (the lead's call on OR-8852, 19 December,
// under compactification: "a work's word or aim whose way leaves the hex is not taught while the company holds no
// map"). A word is a fact that leads to a place (leadsTo): its name, its way. Where every place it leads to stands in
// another hex than the company's, and no map of the land is carried, nothing can take the company there (a way across
// the hex is the map's alone: Crossing, KnownWays.across), so the word is held: not said (a topic that would teach
// only such words is not offered, CampaignGrounding), and no aim given on it (Undertakings.held), until a map is had or
// the company stands in its hex. On pufopude a commoner thief had been told to climb Cloudtower, a hex off, with no map
// to go by, and the gold had stopped there (the owner's play, asks/2026-12-19-play-night.md).
// A world that keeps no earning (a fragment without the shared kernel) holds no word: every surface is had there.
export class WordsBeyond {
  private static readonly leading = new WeakMap<World, Map<string, string[]>>();
  // Whether a word is held now: it leads somewhere, everywhere it leads lies across the hex, and no map is carried.
  static held(at: At, fact: string): boolean {
    const places = this.places(at.world).get(fact);
    return !!places?.length && this.unmapped(at) && this.across(at, places);
  }
  // A topic that teaches a word held and no word that is not (what else it does is said with the word).
  static told(at: At, action: Operator): boolean {
    if (!action.topic) { return false; }
    const taught = at.world.due(action.success).flatMap(c => c.kind === 'assert' && c.call.name === 'knows'
      && c.call.args[1] ? [c.call.args[1]] : []).filter(f => this.places(at.world).has(f));
    return taught.length > 0 && taught.every(f => this.held(at, f));
  }
  // An aim given on a word held: its condition waits on knowing it.
  static aim(at: At, o: Objective): boolean {
    return this.waits(o.when).some(f => this.held(at, f));
  }
  // The words a condition asks be known, as it must hold (never under a not, nor one side of an or).
  private static waits(p: Predicate): string[] {
    if (p.kind === 'and') { return [...this.waits(p.left), ...this.waits(p.right)]; }
    return p.kind === 'call' && p.name === 'knows' && p.args[1] ? [p.args[1]] : [];
  }
  private static unmapped(at: At): boolean {
    return !Earned.has(Earned.of(at.world, at.playerActor), 'the_map');
  }
  // Every place in a hex, and none in the company's own.
  private static across(at: At, places: readonly string[]): boolean {
    const here = at.playerActor ? at.world.one('at', at.playerActor) : undefined;
    const hex = here ? HexBoundary.hex(at.module, here) : undefined;
    return !!hex && places.every(p => { const h = HexBoundary.hex(at.module, p); return !!h && h !== hex; });
  }
  // What each word leads to, read once for a world.
  private static places(world: World): Map<string, string[]> {
    let kept = this.leading.get(world);
    if (!kept) {
      kept = new Map();
      for (const l of world.relates('leadsTo') ? world.related('leadsTo') : []) {
        const [fact, place] = l.args;
        if (fact && place) { kept.set(fact, [...kept.get(fact) ?? [], place]); }
      }
      this.leading.set(world, kept);
    }
    return kept;
  }
}
