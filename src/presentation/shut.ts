import type { CampaignView } from '../campaign-view';
import { Caches, EntityIndex, ItemNames, ModuleWriter, type Operator, type World, WorldMemo } from 'kyr-lang';
import { KeptParts } from './kept-parts';
import { Means } from './means';
import { PresenterNode } from './presenter-graph';
import { VisitedPlaces } from './visited-places';
import { Waits } from './waits';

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
// thing of a kind it wants the world holds where the company might find it (`at`: where it lies, or where its teller
// stands), the first of them somewhere been being the one found (see found).
interface Finding { item: string; at: string; teller?: string; telling?: string; fact?: string }
interface Barring { needs: string[]; finds: Finding[] }
export class Shut {
  // ways: whether a way the company can take reaches the aim's place, and the places on the known way there, barred
  // ways and all (KnownWays, as AimContinuity.shut reads them).
  static of(campaign: CampaignView, from: string, ways: { able: boolean; legs: string[] }): Shutting | undefined {
    const party = campaign.playerActor;
    if (!party || ways.able) { return undefined; }
    const been = VisitedPlaces.of(campaign, party);
    let at = from;
    for (const to of ways.legs) {
      const bar = Shut.bar(campaign, at, to);
      if (bar) { return been.has(at) ? Shut.wanting(campaign, party, bar) : undefined; }
      at = to;
    }
    return undefined;
  }
  // The thing that bars the known way, and the place before it, where the company has what opens it (the old press
  // key in hand, OR-172): that place, and then the thing, are the aim's step.
  static opens(campaign: CampaignView, from: string, ways: { able: boolean; legs: string[] }):
    { bar: string; before: string } | undefined {
    const party = campaign.playerActor, w = campaign.world;
    if (!party || ways.able) { return undefined; }
    let at = from;
    for (const to of ways.legs) {
      const bar = Shut.bar(campaign, at, to);
      if (bar) {
        const state = w.one('state', bar);
        return w.related('changeOf').some(r => r.args[1] === bar && (!state
          || w.test(ModuleWriter.call('changeFrom', r.args[0]!, state)))
          && w.test(ModuleWriter.call('equippedFor', party, r.args[0]!))) ? { bar, before: at } : undefined;
      }
      at = to;
    }
    return undefined;
  }
  // What the company would need to change it, where it has none: its changes from the state it is in, each asking
  // something the company does not meet.
  private static wanting(campaign: CampaignView, party: string, bar: string): Shutting | undefined {
    const barring = Shut.barred.of(campaign.world, { party, bar });
    if (!barring) { return undefined; }
    const { needs } = barring, name = EntityIndex.of(campaign.module.entities).byId.get(bar)?.name ?? bar;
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
    const state = w.one('state', bar);
    const changes = w.related('changeOf').filter(r => r.args[1] === bar).map(r => r.args[0]!)
      .filter(c => !state || w.test(ModuleWriter.call('changeFrom', c, state)));
    const needs = [...new Set(changes.flatMap(c => w.related('needs').filter(r => r.args[0] === c).map(r => r.args[1]!)))];
    if (!changes.length || changes.some(c => w.test(ModuleWriter.call('equippedFor', party, c)))) { return undefined; }
    return { needs, finds: Shut.finds(w, party, needs) };
  }
  // The first thing of a kind it wants found somewhere the company has been: where it lies, seen, or whoever tells
  // where (OR-172), and what telling waits on (worked out for that one alone, and only where it is asked: Shut.told
  // asks only whether there is one). Never one with neither.
  private static found(campaign: CampaignView, barring: Barring, been: ReadonlySet<string>, waiting = true):
    Found | undefined {
    const first = barring.finds.find(f => been.has(f.at));
    if (!first?.teller) { return first && { item: first.item, at: first.at }; }
    const op = waiting ? Shut.tellings(campaign.module).get(first.fact!) : undefined;
    const waits = op && Waits.on(campaign, op);
    return { item: first.item, teller: first.teller, telling: first.telling!, ...waits ? { waits } : {} };
  }
  // Each thing of a kind it wants that the world holds, not the company's, in order: where it lies, seen; or, hidden
  // until a fact is known, whoever tells that fact (an act that asserts toldBy: a topic of theirs), and where they
  // stand.
  private static finds(w: World, party: string, kinds: string[]): Finding[] {
    const items = w.relates('itemKind') ? w.related('itemKind')
      .filter(r => kinds.includes(r.args[1]!)).map(r => r.args[0]!) : [];
    // Not one on a shelf for sale (who sells it is said apart), nor anywhere the company has not been (AR-21: found).
    const out: Finding[] = [], tellings = Shut.tellings(w.module);
    for (const item of items.filter(i => !w.test(ModuleWriter.call('forSale', i)))) {
      const fact = w.relates('revealedBy') ? w.one('revealedBy', item) : undefined, at = w.one('at', item);
      if (!at || at === party) { continue; }
      if (!fact || w.test(ModuleWriter.call('knows', party, fact))) { out.push({ item, at }); continue; }
      const telling = tellings.get(fact);
      const teller = telling?.success?.flatMap(c => c.call?.name === 'toldBy' ? [c.call.args[1]!] : [])[0];
      const stands = teller && w.one('at', teller);
      if (stands) { out.push({ item, at: stands, teller, telling: telling!.id, fact }); }
    }
    return out;
  }
  // The first act of a module that tells each fact (asserts toldBy of someone named), found once a module: each
  // working out of a bar had gone through every act of the module for each thing hidden.
  // (In the caches' registry: a module's few, the last lives' modules let go.) Keyed by a token of the module's acts,
  // which are all it reads, never by the module: a registered cache holds its keys strongly, and four modules held
  // kept every memo keyed weakly by them (the presenter graph's entries, the indices), 1.1 MB a turn of the golden
  // walk (OR-10140).
  private static readonly tellers = Caches.make<string, ReadonlyMap<string, Operator>>({ name: 'tellers',
    layer: 'player', scope: 'life', weigh: Shut.weigh, most: 4 });
  private static weigh(this: void, _acts: string, by: ReadonlyMap<string, Operator>): number {
    return 64 + 64 * by.size;
  }
  private static tellings(module: World['module']): ReadonlyMap<string, Operator> {
    const acts = KeptParts.token(module.actions);
    let kept = Shut.tellers.get(acts);
    if (!kept) {
      const by = new Map<string, Operator>();
      for (const o of module.actions) {
        for (const c of o.success ?? []) {
          const fact = c.call?.name === 'toldBy' && !c.call.args[1]!.startsWith('?') ? c.call.args[2] : undefined;
          if (fact !== undefined && !by.has(fact)) { by.set(fact, o); }
        }
      }
      kept = by;
      Shut.tellers.set(acts, kept);
    }
    return kept;
  }
  // Whether anything stands on a way in a state that blocks it, anywhere: where nothing does, no way is shut (of,
  // opens), and the ways need not be searched to find so (OR-4881: two searches of the known ways from where a leg
  // comes, at every leg where something is said, for an aim's place the company could not be barred from).
  static barring(campaign: CampaignView): boolean { return Shut.blocks(campaign).things.size > 0; }
  // Whether a thing barring a way now wants what the company has not got, and someone it has met knows where that
  // lies (what Shut.of finds, telling and all, for whatever place it bars): where none does, no place is shut so,
  // and the ways need not be searched to find so (AimMeans.opening, at every leg where something is said).
  static told(campaign: CampaignView): boolean {
    const party = campaign.playerActor;
    if (!party) { return false; }
    const been = VisitedPlaces.of(campaign, party);
    return [...Shut.blocks(campaign).things].some(bar => {
      const barring = Shut.barred.of(campaign.world, { party, bar });
      return !!barring && !!Shut.found(campaign, barring, been, false)?.telling;
    });
  }
  // The world, and the things in it in a state that blocks a way they are on, once a world: what it read noted again
  // wherever it is used again (WorldMemo), or a keeper that found it kept would hold past a door opened.
  private static readonly blocking = new WorldMemo<ReadonlySet<string>>();
  private static blocks(campaign: CampaignView): { w: World; things: ReadonlySet<string> } {
    const w = campaign.world;
    return { w, things: Shut.blocking.of(w, 'blocking', () => new Set(w.relates('blocksWhen') ? w.related('blocksWhen')
      .filter(b => w.test(ModuleWriter.call('state', b.args[0]!, b.args[1]!))).map(b => b.args[0]!) : [])) };
  }
  // A thing on a way between two places, in a state that blocks it.
  private static bar(campaign: CampaignView, from: string, to: string): string | undefined {
    const { w, things } = Shut.blocks(campaign);
    if (!things.size) { return undefined; }
    const ways = new Set(w.related('connects').filter(l => l.args[1] === from && l.args[2] === to)
      .map(l => l.args[0]!));
    const on = w.relates('on') ? w.related('on').filter(r => ways.has(r.args[1]!)).map(r => r.args[0]!) : [];
    return on.find(t => things.has(t));
  }
  // Said as a need: "The muniment-press door bars the way: it wants the old press key, lockwork or a crowbar, and
  // the company has none of them."
  static said(campaign: CampaignView, s: Shutting): string {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const named = s.needs.map(n => Means.item(campaign.catalog, n)
      ? ItemNames.called(Means.item(campaign.catalog, n)!)
      : (byId.get(n)?.name ?? n.replace(/_/g, ' ')).toLowerCase());
    const list = named.length > 1 ? `${named.slice(0, -1).join(', ')} or ${named.at(-1)}` : named[0] ?? 'what opens it';
    const f = s.found, thing = f && byId.get(f.item)?.name;
    if (f && thing) {
      const first = f.waits ? `, once ${byId.get(f.waits)?.name ?? f.waits} are seen to` : '';
      const by = f.teller ? `${Shut.upper(byId.get(f.teller)?.name ?? f.teller)} knows where ${thing} is${first}`
        : `${Shut.upper(thing)} lies in ${byId.get(f.at!)?.name ?? f.at}`;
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
