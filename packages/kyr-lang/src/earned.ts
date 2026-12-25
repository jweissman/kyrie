import { World } from './world';
import { ModuleWriter } from './module-writer';

// The game's own surfaces, each earned (the owner's playtest of 27 November, superseding earn-1126's act II: "no
// lenses, no map, no rail until genuinely earned"; doc/design/direction-2026-11-26-compactification.md §4): the world
// map once whoever plays has come to the fourth level (the owner, 24 December: "there's basically no way to access
// world map before level 4"; DR-409, OR-11254), and by no map found or bought; the encyclopedia once a library has been
// stood in, the journal and the log once a scholar or a scribe is of the company. The lenses (the
// owner, 27 November, late, refining it: OR-1880) are had early by a perk that grants one (a keen eye the look lens and
// the search, a haggler's the people lens: a perk of the Atlas's tones, Earned.perks), and all of them once act I is
// over (any of the company at the fourth level); until then they stand folded behind the diamond, which every client
// draws (Surfaces.rail). The fact is the world's (core.kyr's earned), written by the engine alone (CreatureFacts) and
// only ever asserted: what is earned is kept. Every client reads it the same way (Screen.surfaces), and a world that
// keeps no earning (a fragment without the shared kernel) shows every surface, as before.
export type Lens = 'lens_talk' | 'lens_go' | 'lens_look' | 'lens_wait' | 'lens_search';
// The figures (the owner, 3 December: "a more advanced version of the character sheet you get at act II along with the
// map"): the numbers behind the character page's words, each quality's score and what it adds, once act I is over.
export type Surface = Lens | 'the_map' | 'the_encyclopedia' | 'the_journal' | 'the_figures';
// What the company is now, for what it earns: whether one of it does the work of learning, the highest level among it,
// the level of whoever plays, and the perks its people hold.
export interface Earning { learning: boolean; level?: number; own?: number; perks?: readonly string[] }
export class Earned {
  static readonly lenses: readonly Lens[] = ['lens_talk', 'lens_go', 'lens_look', 'lens_wait', 'lens_search'];
  static readonly surfaces: readonly Surface[] = [...Earned.lenses, 'the_map', 'the_encyclopedia', 'the_journal',
    'the_figures'];
  // The end of act I (the owner, 26 November: act II, "level 4-6 at least"): every lens once any of the company
  // reaches it, and the map of the land once whoever plays does. Of the company's highest, the map had been a hired
  // hand's to bring: the first town's old hand is of the fourth level, and goes along with a life of the first.
  static readonly act = 4;
  // The lens a perk grants (data/catalog/traits.json's perks, by the Atlas's tones: OR-1243, OR-1880): the blue keen
  // eye the look lens and the search, the green haggler's the people it trades with.
  static readonly perks: Readonly<Record<string, readonly Lens[]>> = { keen_eyed: ['lens_look', 'lens_search'],
    haggler: ['lens_talk'] };
  // What the company earns now: never anything it has lost (see CreatureFacts, which only asserts).
  static now(world: World, company: string, at: Earning): Surface[] {
    const lenses = (at.level ?? 0) >= Earned.act ? Earned.lenses
      : Earned.lenses.filter(l => (at.perks ?? []).some(p => Earned.perks[p]?.includes(l)));
    const mapped = (at.own ?? 0) >= Earned.act || Earned.brought(world, company, 'the_map');
    return [...lenses, ...mapped ? ['the_map' as const] : [], ...at.learning ? ['the_journal' as const] : [],
      ...Earned.library(world, company) ? ['the_encyclopedia' as const] : [],
      ...(at.level ?? 0) >= Earned.act ? ['the_figures' as const] : []];
  }
  // Whether the company has had a surface from the start, by how it came.
  private static brought(world: World, company: string, surface: Surface): boolean {
    return world.holds(World.key(ModuleWriter.call('cameWith', company, surface)));
  }
  // Whether the company stands in a library, or has stood in one.
  private static library(world: World, company: string): boolean {
    const here = world.one('at', company);
    return (!!here && Earned.kept(world, here))
      || world.related('been', company).some(r => Earned.kept(world, r.args[1]!));
  }
  private static kept(world: World, place: string): boolean {
    return world.holds(World.key(ModuleWriter.call('library', place)));
  }
  // What the company has earned, as the world keeps it; every surface where the world keeps no earning.
  static of(world: World, company: string | undefined): Surface[] {
    if (!company || !world.module.relations.some(r => r.name === 'earned')) { return [...Earned.surfaces]; }
    const held = new Set(world.related('earned', company).map(r => r.args[1]!));
    return Earned.surfaces.filter(s => held.has(s));
  }
  // Every surface asserted earned at once (the oracle's, and a spec's earned stage: never play's own writer); nothing
  // where the world keeps no earning.
  static every(world: World, company: string | undefined): World {
    if (!company || !world.module.relations.some(r => r.name === 'earned')) { return world; }
    return world.apply(Earned.surfaces.filter(s => !world.holds(World.key(ModuleWriter.call('earned', company, s))))
      .map(s => ({ kind: 'assert' as const, call: ModuleWriter.call('earned', company, s) })));
  }
  // The same, written into a game in play (the engine host's earn).
  static grant(game?: { world: World; playerActor?: string; commitWorld(world: World): void }) {
    if (game) { game.commitWorld(Earned.every(game.world, game.playerActor)); }
  }
  static has(surfaces: readonly Surface[] | undefined, surface: Surface): boolean {
    return !surfaces || surfaces.includes(surface);
  }
}
