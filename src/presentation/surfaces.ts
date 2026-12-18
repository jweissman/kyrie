import { Earned, type Surface } from 'kyr-lang';
import type { Screen } from './screen-types';
import type { Aspect, Keep, Lens, Lensed, Rail, RailLens, RailTool } from './glance-types';
import { Emphasis } from './emphasis';
import { Indicator } from './indicator';
import type { Offer } from './offer';

// The game's own surfaces as every client shows them (compactification, the owner, 26 November): each only once the
// company has earned it (Earned, Screen.surfaces): the rail's lenses by a perk or the end of act I; the world map, by
// a map of the land carried; the encyclopedia by a library stood in; the journal and the story so far by a scholar or a
// scribe among the company. A screen that says nothing of them (made before earning was, or in a world that keeps none)
// shows them all.
export class Surfaces {
  static readonly lenses: readonly RailLens[] = ['talk', 'go', 'look', 'wait', 'search'];
  // The glance's lens each rail lens draws (the search glass turns the scene to what can be looked at: Look's).
  static readonly drawn: Readonly<Record<RailLens, Lens>> = { talk: 'people', go: 'places', look: 'things',
    wait: 'time', search: 'things' };
  // What lights the diamond: a coloured opportunity, or someone who might join (an icon, never a colour).
  static get lights(): readonly Aspect[] { return [...Emphasis.precedence, 'companionship']; }
  static has(screen: Pick<Screen, 'surfaces'> | undefined, surface: Surface): boolean {
    return Earned.has(screen?.surfaces, surface);
  }
  // The resting scene's rail (OR-1880, the owner, 27 November, late): the compass and the book from the start; the
  // lenses had folded behind the diamond, the compass's Go never among them; the diamond lit by what they hold, dim
  // with nothing. The lenses stay folded into it, whatever the act and however lit: the player unfolds them at the
  // diamond (the owner's playtest, 13 December, OR-8423: "it still feels we've completely lost the diamond to absorb
  // lenses"; unfolded whenever it was lit, the diamond had never held what it showed, the lenses' own pips beside it).
  // In the pitch dark nothing is drawn the company cannot perceive (the owner, 28 November: "you begin in the dark"):
  // no compass to read nor book to open until there is a light (the undercroft's first frame, OR-2321).
  // The diamond is drawn only where it holds a lens that would change the menu (the owner's play of 28 November,
  // OR-2108: "We shouldn't even show the Diamond unless there are (a) lenses available and (b) lenses that change/add
  // an action to the list"): a lens had, one of whose acts is not among the menu's four (offer: the glance's).
  // Nor the compass where every way from here is shut (a prison: the oubliette's pit, its grate bolted), whose Go would
  // open on nothing to press: "The compass" had changed nothing there (OR-10025).
  static rail(screen: Pick<Screen, 'surfaces' | 'party' | 'dark'> & Partial<Pick<Screen, 'exits'>>,
    lensed?: Partial<Record<Lens, Lensed>>, offer?: Offer): Rail {
    // Every lens out from the start, folded behind the diamond (the owner, 15 December, OR-8629: "Every lens is out
    // from the start"), none earned by a perk or an act: what the rail holds is what the lenses would add.
    // In the pitch dark none, as nothing else is drawn the company cannot perceive (OR-2321).
    const lenses = screen.dark ? [] : Surfaces.lenses.filter(l => l !== 'go');
    const held = new Set(lenses.flatMap(l => Surfaces.added(lensed?.[Surfaces.drawn[l]], offer)));
    const diamond = Surfaces.lights.filter(a => held.has(a));
    const drawn = lenses.some(l => Surfaces.adds(lensed?.[Surfaces.drawn[l]], offer));
    const shut = !!screen.exits?.length && screen.exits.every(e => e.blocked);
    const tools = screen.dark ? [] : Surfaces.tools().filter(t => t !== 'compass' || !shut);
    return { fold: 'folded', lenses, keep: Surfaces.keep, tools, diamond,
      unfolded: false, drawn };
  }
  // Whether a lens, turned on, would show an act the menu's four do not: any, where the four are not known.
  static adds(lens: Lensed | undefined, offer?: Offer): boolean {
    if (!lens) { return false; }
    const acts = [...lens.promoted, ...lens.rest];
    if (!offer) { return acts.length > 0; }
    const four = Surfaces.four(offer);
    return acts.some(a => !Surfaces.among(a, four));
  }
  // What a lens would light the diamond with: the colours of its acts that the menu's four do not already draw (the
  // owner, 29 November: "The diamond shouldn't be blue unless it actually has investigation/perception/knowledge checks
  // you can do"), each act's own, or the offer's for an act of its rest; never a colour only a row already drawn
  // carries. All it holds where the four are not known, or an act it adds is one whose colours nothing says.
  static added(lens: Lensed | undefined, offer?: Offer): Aspect[] {
    if (!lens || !offer) { return lens?.aspects ?? []; }
    const four = Surfaces.four(offer), offered = new Map<string, Aspect[]>();
    for (const o of [...offer.primary, ...offer.rest]) {
      offered.set(o.choice, o.aspects);
      if (o.command) { offered.set(o.command, o.aspects); }
    }
    const adds = [...lens.promoted, ...lens.rest].filter(a => !Surfaces.among(a, four));
    const known = adds.map(a => ('aspects' in a ? a.aspects : offered.get(a.choice)
      ?? (a.command ? offered.get(a.command) : undefined)));
    if (known.some(k => !k)) { return lens.aspects; }
    const fresh = new Set(known.flatMap(k => k ?? []));
    return lens.aspects.filter(a => fresh.has(a));
  }
  private static four(offer: Offer): Set<string> {
    return new Set(offer.primary.flatMap(o => [o.choice, o.command ?? '']));
  }
  private static among(act: { choice: string; command?: string }, four: Set<string>): boolean {
    return four.has(act.choice) || (!!act.command && four.has(act.command));
  }
  // The diamond as every client draws it: the tones of what it holds, in the one precedence, the words for a reader,
  // and whether someone who might join is among it (an icon); the aim's gold only where the way is shown (gilded).
  static diamond(rail: Rail | undefined, gilded = true): { tones: string[]; words: string[]; companion: boolean } {
    const held = Emphasis.drawn(rail?.diamond, gilded);
    return { tones: Emphasis.ranked(held).flatMap(a => Emphasis.tones[a] ?? []), words: Indicator.words(held),
      companion: held.includes('companionship') };
  }
  // What the character has from the start: the compass, and the book. Nothing yet says a character cannot read
  // (OR-1881): when something does, the book is left out for them here, and every client with it.
  static tools(): RailTool[] { return ['compass', 'book']; }
  static readonly keep: Keep = { view: 'company', label: 'Your character' };
  // Whether a lens stands on the rail: had, or the rail said nothing of what is (a frame without the hint). The
  // compass's Go stands wherever the compass does.
  static lens(rail: Rail | undefined, lens: RailLens): boolean {
    return !rail || rail.lenses.includes(lens) || (lens === 'go' && Surfaces.tool(rail, 'compass'));
  }
  static tool(rail: Rail | undefined, tool: RailTool): boolean { return !rail || rail.tools.includes(tool); }
}
