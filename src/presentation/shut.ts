import type { CampaignView } from '../campaign-view';
import { EntityIndex, ItemNames, type World } from 'kyr-lang';
import { Acts, WayBars, type WayFind, WayFinds } from '../process';
import type { AimLead } from './aim-lead';
import { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import { Means } from './means';
import { PresenterNode } from './presenter-graph';
import { VisitedPlaces } from './visited-places';
import { CompanySenses } from './company-senses';
import { Words } from './words';

// What shuts the company out of where its aim goes, met there already: a thing on the only known way that bars it
// (the muniment-press door, locked), that the company has stood before and has nothing to open (not one of its
// changes is a change the company is equipped for: the old key, lockwork, a crowbar). The World agent's walk of the
// first quarter hour (iscoed, a warrior, the reeve's receipt held up against the Hall's seal: OR-171): the library
// seen and the press found locked, the gold led from every place in the town back to the Hall, and at the Hall nothing
// was gold, forty times. As a keeper beyond the company is (Guarded), it is no step of the aim's, and the need says so.
// found: a thing of a kind it wants, in the world: where it lies, or, still hidden, who tells where (OR-172: the old
// press key on its nail behind the Hall kitchen's dresser, that Orla Pennick tells of).
export interface Found { item: string; at?: string; teller?: string; waits?: string; telling?: string }
// untold: it asks for nothing but to be told something (WayOpening).
export interface Shutting {
  bar: string; name: string; needs: string[]; from: { seller: string; kind: string; at?: string }[]; found?: Found;
  untold?: true;
}
// A thing that bars a way as the world has it, apart from where the company has been: what it needs, and in order each
// thing of a kind it wants (WayFinds), the first of them somewhere been being the one found (see found).
interface Barring { needs: string[]; finds: readonly WayFind[]; untold?: true }
export class Shut {
  // ways: whether a way the company can take reaches the aim's place, and the places on the known way there, barred
  // ways and all (KnownWays, as AimContinuity.shut reads them).
  static of(campaign: CampaignView, from: string, ways: { able: boolean; legs: string[] }): Shutting | undefined {
    const party = campaign.playerActor;
    if (!party || ways.able) { return undefined; }
    const bar = this.passed(campaign, from, ways);
    return bar && VisitedPlaces.of(campaign, party).has(bar.at) ? Shut.wanting(campaign, party, bar.thing) : undefined;
  }
  // The first thing that bars a known way, and the place before it.
  static passed(campaign: CampaignView, from: string, ways: { able: boolean; legs: readonly string[] }):
    { thing: string; at: string } | undefined {
    let at = from;
    for (const to of ways.able ? [] : ways.legs) {
      const thing = WayBars.thing(campaign, at, to);
      if (thing) { return { thing, at }; }
      at = to;
    }
    return undefined;
  }
  // The thing that bars the known way, and the place before it, where the company has what opens it (the old press
  // key in hand, OR-172): that place, and then the thing, are the aim's step.
  static opens(campaign: CampaignView, from: string, ways: { able: boolean; legs: readonly string[] }):
    { bar: string; before: string } | undefined {
    const party = campaign.playerActor;
    if (!party || ways.able) { return undefined; }
    const { thing: bar, at } = this.passed(campaign, from, ways) ?? {};
    return !bar ? undefined : this.able(campaign, bar) ? { bar, before: at! } : this.turned(campaign, at!, bar);
  }
  // What bars a way, as the aim's step: itself; or, where a thing standing elsewhere opens it (WayBars.gear), known and
  // to be worked with what the company has, that thing, and its place first. In the hall under Palelake the black water
  // barred the way "and nothing here opens it yet", the wheel that drains it in the next room, seen, hounds before it
  // that the company could not have beaten then and could after a night's sleep (OR-11711).
  static step(campaign: CampaignView, here: string, aim: string, bar: string): AimLead {
    const by = this.turned(campaign, here, bar);
    return by && by.before !== here ? { aim, source: 'toward', next: [by.before] }
      : { aim, source: 'barred', next: [by?.bar ?? bar] };
  }
  // The aim's step where something bars a way further along it that the company has what opens: to the place that is
  // opened at, and there, what is worked. From the stair over the hall, down to it and on to the wheel's room; and in
  // that room the wheel, not the way back to the black water. way: its places, the first of them here.
  static lead(campaign: CampaignView, aim: string, [here, ...legs]: readonly string[]): AimLead | undefined {
    const open = here && this.opens(campaign, here, { able: false, legs });
    return !open ? undefined : open.before === here ? { aim, source: 'barred', next: [open.bar] }
      : { aim, source: 'toward', next: [open.before] };
  }
  // Whether what bars a way would be opened by the company as it is, by its own change or by what it knows elsewhere.
  static opened(campaign: CampaignView, bar: { thing: string; at: string }): boolean {
    return this.able(campaign, bar.thing) || !!this.turned(campaign, bar.at, bar.thing);
  }
  private static able(campaign: CampaignView, bar: string): boolean {
    return !!WayBars.opening(campaign, campaign.playerActor ?? 'party', bar)?.able;
  }
  // The thing elsewhere that opens a bar, and its place, where the company has been there, can go there and has what
  // working it asks.
  private static turned(campaign: CampaignView, from: string, bar: string):
    { bar: string; before: string } | undefined {
    const party = campaign.playerActor ?? 'party', by = WayBars.gear(campaign, party, bar);
    return by?.able && VisitedPlaces.of(campaign, party).has(by.at)
      && (by.at === from || !!KnownWays.way(campaign, from, id => id === by.at, { able: true }))
      ? { bar: by.gear, before: by.at } : undefined;
  }
  // Whether what bars a way can be worked by the company, come to it from there: with what it has, and never gear that
  // stands in a room it has not been to. The winding wheel is over the shaft, and at the shaft's foot, a crowbar in the
  // pack, the gold had gone to and fro for thirty presses to be let up by it (talirawe's thief, OR-11790).
  static workable(campaign: CampaignView, from: string, bar: string): boolean {
    const party = campaign.playerActor ?? 'party', { able, at } = WayBars.opening(campaign, party, bar) ?? {};
    return (!!able && (!at || at === from || VisitedPlaces.of(campaign, party).has(at)))
      || !!this.turned(campaign, from, bar);
  }
  // What a bar the company has stood before wants, where it has nothing that would open it, here or elsewhere.
  static short(campaign: CampaignView, bar: { thing: string; at: string }): Shutting | undefined {
    return VisitedPlaces.of(campaign, campaign.playerActor ?? 'party').has(bar.at) && !this.opened(campaign, bar)
      ? this.wanting(campaign, campaign.playerActor ?? 'party', bar.thing) : undefined;
  }
  // The same said of a bar the company has stood before, where it asks for something that could be had. The fall of
  // earth in Swallet's portal barred the way "and nothing here opens it yet", for want of a shovel sold in the town
  // (OR-11723).
  static wants(campaign: CampaignView, bar: string, bars = 'bars the way'): string | undefined {
    const shut = this.wanting(campaign, campaign.playerActor ?? 'party', bar);
    return shut?.needs.length || shut?.untold ? this.said(campaign, shut, bars) : undefined;
  }
  // The same of the bar the company stands at. tried: something can be done to it here, though none of it the step yet.
  static stood(campaign: CampaignView, bar: string, tried: boolean): string {
    const name = this.upper(CompanySenses.label(campaign, bar));
    return tried ? `${name} bars the way, and what opens it is still to be worked out.`
      : this.wants(campaign, bar) ?? `${name} bars the way, and nothing here opens it yet.`;
  }
  // What the company would need to change it, where it has none: its changes from the state it is in, each asking
  // something the company does not meet.
  private static wanting(campaign: CampaignView, party: string, bar: string): Shutting | undefined {
    const barring = Shut.barred.of(campaign.world, { party, bar });
    if (!barring) { return undefined; }
    const { needs } = barring, name = CompanySenses.label(campaign, bar);
    const been = VisitedPlaces.of(campaign, party), sold = Means.sources(campaign, needs);
    const purse = Knowing.coin(campaign, party) ?? 0;
    // What is to be had for the coin they have is bought, and never hunted for (OR-12565): lamp oil for a rusted gate,
    // sold in the next street, had been gone for across the country to whoever might speak one day of a flask of it.
    const had = new Set(sold.filter(s => s.at && CompanySenses.asks(campaign, s) <= purse).map(s => s.kind));
    const finds = barring.finds.filter(f => !had.has(Knowing.kind(campaign, f.item) ?? ''));
    const found = Shut.found(campaign, { ...barring, finds }, been);
    return { bar, name, needs, from: sold.filter(s => s.at && been.has(s.at))
      .map(s => ({ seller: s.seller, kind: s.kind, at: s.at! })), ...found ? { found } : {},
      ...barring.untold && !needs.length ? { untold: true } : {} };
  }
  // A thing barring a way, as the world has it (Barring), a node of the presenter graph keyed by the company and the
  // thing (OR-9743): held from one world to the next while nothing it read is written, where it had been worked out
  // for every bar at every frame of an aim (Shut.told, a whole search of the module's acts for each teller: some 9 ms
  // of each of no-lead-round's steps on a1). Where the company has been is read after, by found.
  private static readonly barred = new PresenterNode<{ party: string; bar: string }, Barring | undefined>('barred',
    { key: Shut.barKey, read: Shut.bars, joins: true });
  private static barKey(this: void, a: { party: string; bar: string }): string { return `${a.party}\u0000${a.bar}`; }
  private static bars(this: void, w: World, { party, bar }: { party: string; bar: string }): Barring | undefined {
    const opening = WayBars.opening({ world: w }, party, bar);
    if (!opening || opening.able) { return undefined; }
    const needs = [...opening.needs];
    return { needs, finds: WayFinds.of({ world: w }, party, needs), ...opening.untold ? { untold: true } : {} };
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
  // the company has none of them." bars: how it bars it, said again from elsewhere ("still bars the way at the mill").
  static said(campaign: CampaignView, s: Shutting, bars = 'bars the way'): string {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const label = CompanySenses.label.bind(CompanySenses, campaign);
    if (s.untold) { return `${Shut.upper(s.name)} ${bars}, and what opens it is still to be learnt.`; }
    const named = s.needs.map(n => Means.item(campaign.catalog, n)
      ? ItemNames.called(Means.item(campaign.catalog, n)!)
      : (byId.has(n) ? label(n) : n.replace(/_/g, ' ')).toLowerCase());
    const list = named.length > 1 ? `${named.slice(0, -1).join(', ')} or ${named.at(-1)}` : named[0] ?? 'what opens it';
    const f = s.found, thing = f && byId.has(f.item) && label(f.item);
    if (f && thing) {
      const first = f.waits ? `, once ${label(f.waits)} are seen to` : '';
      const by = f.teller ? `${Shut.upper(label(f.teller))} knows where ${thing} is${first}`
        : `${Shut.upper(thing)} lies in ${label(f.at!)}`;
      return `${Shut.upper(s.name)} ${bars}: it wants ${list}. ${by}.`;
    }
    const who = s.from[0] && (byId.get(s.from[0].seller)?.name ?? s.from[0].seller);
    const sold = s.from[0] && `; ${Words.seller(who!)} sells ${
      ItemNames.called(Means.item(campaign.catalog, s.from[0].kind) ?? s.from[0].kind)}`;
    return `${Shut.upper(s.name)} ${bars}: it wants ${list}, and the company has none`
      + `${named.length > 1 ? ' of them' : ''}${sold ?? ''}.`;
  }
  private static upper(x: string): string { return `${x.charAt(0).toUpperCase()}${x.slice(1)}`; }
}
