import type { CampaignView } from '../campaign-view';
import { EntityIndex, ItemNames, type World } from 'kyr-lang';
import { Acts, WayBars, type WayFind, WayFinds } from '../process';
import { Means } from './means';
import { PresenterNode } from './presenter-graph';
import { VisitedPlaces } from './visited-places';
import { CompanySenses } from './company-senses';

// What shuts the company out of where its aim goes, met there already: a thing on the only known way that bars it
// (the muniment-press door, locked), that the company has stood before and has nothing to open (not one of its
// changes is a change the company is equipped for: the old key, lockwork, a crowbar). The World agent's walk of the
// first quarter hour (iscoed, a warrior, the reeve's receipt held up against the Hall's seal: OR-171): the library
// seen and the press found locked, the gold led from every place in the town back to the Hall, and at the Hall nothing
// was gold, forty times. As a keeper beyond the company is (Guarded), it is no step of the aim's, and the need says so.
// found: a thing of a kind it wants, in the world: where it lies, or, still hidden, who tells where (OR-172: the old
// press key on its nail behind the Hall kitchen's dresser, that Orla Pennick tells of).
export interface Found { item: string; at?: string; teller?: string; waits?: string; telling?: string }
export interface Shutting {
  bar: string; name: string; needs: string[]; from: { seller: string; kind: string }[]; found?: Found;
}
// A thing that bars a way as the world has it, apart from where the company has been: what it needs, and in order each
// thing of a kind it wants (WayFinds), the first of them somewhere been being the one found (see found).
interface Barring { needs: string[]; finds: readonly WayFind[] }
export class Shut {
  // ways: whether a way the company can take reaches the aim's place, and the places on the known way there, barred
  // ways and all (KnownWays, as AimContinuity.shut reads them).
  static of(campaign: CampaignView, from: string, ways: { able: boolean; legs: string[] }): Shutting | undefined {
    const party = campaign.playerActor;
    if (!party || ways.able) { return undefined; }
    const been = VisitedPlaces.of(campaign, party);
    let at = from;
    for (const to of ways.legs) {
      const bar = WayBars.thing(campaign, at, to);
      if (bar) { return been.has(at) ? Shut.wanting(campaign, party, bar) : undefined; }
      at = to;
    }
    return undefined;
  }
  // The thing that bars the known way, and the place before it, where the company has what opens it (the old press
  // key in hand, OR-172): that place, and then the thing, are the aim's step.
  static opens(campaign: CampaignView, from: string, ways: { able: boolean; legs: string[] }):
    { bar: string; before: string } | undefined {
    const party = campaign.playerActor;
    if (!party || ways.able) { return undefined; }
    let at = from;
    for (const to of ways.legs) {
      const bar = WayBars.thing(campaign, at, to);
      if (bar) { return WayBars.opening(campaign, party, bar)?.able ? { bar, before: at } : undefined; }
      at = to;
    }
    return undefined;
  }
  // Whether what bars a way can be worked by the company, come to it from there: with what it has, and never gear that
  // stands in a room it has not been to. The winding wheel is over the shaft, and at the shaft's foot, a crowbar in the
  // pack, the gold had gone to and fro for thirty presses to be let up by it (talirawe's thief, OR-11790).
  static workable(campaign: CampaignView, from: string, bar: string): boolean {
    const party = campaign.playerActor ?? 'party', stands = campaign.world.one('at', bar);
    return !!WayBars.opening(campaign, party, bar)?.able
      && (!stands || stands === from || VisitedPlaces.of(campaign, party).has(stands));
  }
  // What the company would need to change it, where it has none: its changes from the state it is in, each asking
  // something the company does not meet.
  private static wanting(campaign: CampaignView, party: string, bar: string): Shutting | undefined {
    const barring = Shut.barred.of(campaign.world, { party, bar });
    if (!barring) { return undefined; }
    const { needs } = barring, name = CompanySenses.label(campaign, bar);
    const been = VisitedPlaces.of(campaign, party), found = Shut.found(campaign, barring, been);
    return { bar, name, needs, from: Means.sources(campaign, needs).filter(s => s.at && been.has(s.at))
      .map(s => ({ seller: s.seller, kind: s.kind })), ...found ? { found } : {} };
  }
  // A thing barring a way, as the world has it (Barring), a node of the presenter graph keyed by the company and the
  // thing (OR-9743): held from one world to the next while nothing it read is written, where it had been worked out
  // for every bar at every frame of an aim (Shut.told, a whole search of the module's acts for each teller: some 9 ms
  // of each of no-lead-round's steps on a1). Where the company has been is read after, by found.
  private static readonly barred = new PresenterNode<{ party: string; bar: string }, Barring | undefined>('barred',
    { key: Shut.barKey, read: Shut.bars });
  private static barKey(this: void, a: { party: string; bar: string }): string { return `${a.party}\u0000${a.bar}`; }
  private static bars(this: void, w: World, { party, bar }: { party: string; bar: string }): Barring | undefined {
    const opening = WayBars.opening({ world: w }, party, bar);
    if (!opening || opening.able) { return undefined; }
    const needs = [...opening.needs];
    return { needs, finds: WayFinds.of({ world: w }, party, needs) };
  }
  // The first thing of a kind it wants found somewhere the company has been: where it lies, seen, or whoever tells
  // where (OR-172), and what telling waits on (worked out for that one alone, and only where it is asked: Shut.told
  // asks only whether there is one). Never one with neither.
  private static found(campaign: CampaignView, barring: Barring, been: ReadonlySet<string>, waiting = true):
    Found | undefined {
    const first = barring.finds.find(f => been.has(f.at));
    if (!first?.teller) { return first && { item: first.item, at: first.at }; }
    const op = waiting ? Acts.tellings(campaign.module).get(first.fact!) : undefined;
    const waits = op && Acts.waiting(campaign, op);
    return { item: first.item, teller: first.teller, telling: first.telling!, ...waits ? { waits } : {} };
  }
  // Whether anything stands on a way in a state that blocks it, anywhere: where nothing does, no way is shut (of,
  // opens), and the ways need not be searched to find so (OR-4881: two searches of the known ways from where a leg
  // comes, at every leg where something is said, for an aim's place the company could not be barred from).
  static barring(campaign: CampaignView): boolean { return WayBars.blocking(campaign).size > 0; }
  // Whether a thing barring a way now wants what the company has not got, and someone it has met knows where that
  // lies (what Shut.of finds, telling and all, for whatever place it bars): where none does, no place is shut so,
  // and the ways need not be searched to find so (AimMeans.opening, at every leg where something is said).
  static told(campaign: CampaignView): boolean {
    const party = campaign.playerActor;
    if (!party) { return false; }
    const been = VisitedPlaces.of(campaign, party);
    return [...WayBars.blocking(campaign)].some(bar => {
      const barring = Shut.barred.of(campaign.world, { party, bar });
      return !!barring && !!Shut.found(campaign, barring, been, false)?.telling;
    });
  }
  // Said as a need: "The muniment-press door bars the way: it wants the old press key, lockwork or a crowbar, and
  // the company has none of them."
  static said(campaign: CampaignView, s: Shutting): string {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const label = CompanySenses.label.bind(CompanySenses, campaign);
    const named = s.needs.map(n => Means.item(campaign.catalog, n)
      ? ItemNames.called(Means.item(campaign.catalog, n)!)
      : (byId.has(n) ? label(n) : n.replace(/_/g, ' ')).toLowerCase());
    const list = named.length > 1 ? `${named.slice(0, -1).join(', ')} or ${named.at(-1)}` : named[0] ?? 'what opens it';
    const f = s.found, thing = f && byId.has(f.item) && label(f.item);
    if (f && thing) {
      const first = f.waits ? `, once ${label(f.waits)} are seen to` : '';
      const by = f.teller ? `${Shut.upper(label(f.teller))} knows where ${thing} is${first}`
        : `${Shut.upper(thing)} lies in ${label(f.at!)}`;
      return `${Shut.upper(s.name)} bars the way: it wants ${list}. ${by}.`;
    }
    const who = s.from[0] && (byId.get(s.from[0].seller)?.name ?? s.from[0].seller);
    const sold = s.from[0] && `; ${who!.includes(',') ? `${who},` : who} sells ${
      ItemNames.called(Means.item(campaign.catalog, s.from[0].kind) ?? s.from[0].kind)}`;
    return `${Shut.upper(s.name)} bars the way: it wants ${list}, and the company has none`
      + ` of them${sold ?? ''}.`;
  }
  private static upper(x: string): string { return `${x.charAt(0).toUpperCase()}${x.slice(1)}`; }
}
