import type { CampaignView } from '../campaign-view';
import { EntityIndex, ModuleWriter, Spatial, type Objective } from 'kyr-lang';
import { Crossing } from '../campaign/crossing';
import { Companions } from './companions';
import { Demands } from './demands';
import { Process } from './process';
import { ProcessMemo } from './process-memo';

type From = Pick<CampaignView, 'world' | 'module' | 'installations' | 'playerActor' | 'history' | 'partyIds' | 'readout'
  | 'offered'>;
// Someone who would go along, and where the company knows them to be; paid: they come for coin. by: the first place of
// the way to them, where the company stands elsewhere and knows one; near: they are here, one way off, or at the end
// of a journey it can set out on. act: what is on offer that has them along: the asking, or the way toward them.
export interface Hand { readonly who: string; readonly at: string; readonly paid?: true; readonly by?: string;
  readonly near?: true; readonly act?: string }
// What stands between the company and an undertaking (what: its id), and what would get it past.
// - What more hands would: a band beyond it, or one that it would beat and that would go better with somebody along; a
//   site with nothing more of it open to one alone; the way into one, gone into alone; or the keeper of a place on the
//   way. hand: whoever is to be asked, if the company knows of anybody.
// - Whoever holds the place it stands in and does not let it by, whose standing some act changes (a demand). act: the
//   one on offer that would have them let it by, if there is one.
export interface Recourse { readonly of: string; readonly by: 'band' | 'site' | 'way in' | 'keeper' | 'demand';
  readonly what: string; readonly why: 'beyond' | 'better' | 'before' | 'held'; readonly hand?: Hand;
  readonly act?: string }
// What the company knows and what it reckons, the player's to say (src/presentation/acquaintance): asked for only as
// far as the answer turns on it, a reckoning being fights fought out.
export interface Acquainted {
  // Whether a band is beyond the company as it stands, would likely fell the one who plays, or is no match for it.
  beyond(band: string): boolean; fells(band: string): boolean; slight(band: string): boolean;
  // The site the undertaking goes on into with nothing more of it open; the one it is about to go into; and the place
  // on its way that a keeper met holds.
  spent(): string | undefined; entering(): string | undefined; held(): string | undefined;
  // Where the company knows somebody to be, whether it has met them, and its way there: the first place of it, and
  // whether it is a journey the company can set out on whole.
  where(who: string): string | undefined; met(who: string): boolean;
  way(to: string): { by?: string; journey: boolean };
  // What the undertaking's next step is about, where it goes on from this place and not back the way the company came.
  onward(): readonly string[] | undefined;
}
type Bar = Pick<Recourse, 'by' | 'what' | 'why'>;
// What the world has of it: the bands the undertaking goes among, and which of them its situation builds toward.
interface Grounds { readonly bands: readonly string[]; readonly cores: readonly string[]; readonly alone: boolean }

// What stands in the way of an undertaking, and what gets the company past it: who is to be asked along for it, or by
// which act whoever holds the place is met, and why (OR-8751; the owner's review of 27 December: "make the runtime
// own one complete guidance decision"): decided here once, and read by the page's gold, by what stands beside the aim,
// by the page's reasons, by the session and by whoever is sent the frame. Each of those had worked out whether a fight
// was beyond the company and who would come. What the world has of it is carried from one world to the next while
// nothing it read has been written there (ProcessMemo.carried), and what the company knows and reckons is asked of the
// player (Acquainted). Each record is the same one for as long as its answer is: a bell rung leaves it as it is, and
// a purse emptied does not.
export class Recourses {
  static of(from: From, aim: Objective, known: Acquainted): Recourse | undefined {
    const first = this.first(from, known), bar = this.bar(from, aim, known, first);
    if (!bar) { return undefined; }
    const hand = first && { ...first, ...this.toward(from, first, known) };
    return this.kept(from, { of: aim.id, ...bar, ...hand ? { hand } : {} });
  }
  // Whoever holds the place the company stands in against its going on (Demands; OR-5903), and the act that meets them.
  // On s0 the road south to Thackrow had been gold past the deserters' bar, so that a life following the gold was left
  // to the fight, which wiped it. Never where the undertaking is about them, nor where its step is here (the drain,
  // where what it waits on is taught), nor back the way the company came: turning back is never running the bar.
  static demand(from: From, aim: Objective, known: Acquainted): Recourse | undefined {
    const all = Demands.keepers(from), on = all.length ? known.onward() : undefined;
    const keepers = on ? all.filter(who => !on.includes(who)) : [], act = Demands.met(from, keepers);
    return keepers.length ? this.kept(from, { of: aim.id, by: 'demand', what: keepers[0]!, why: 'held',
      ...act ? { act } : {} }) : undefined;
  }
  private static kept(from: From, now: Recourse): Recourse {
    return ProcessMemo.carried(from, `recourse|${JSON.stringify(now)}`, () => now);
  }
  private static grounds(from: From, aim: Objective): Grounds {
    const many = from.readout.partyIds.length > 1;
    return ProcessMemo.carried(from, `${aim.id}|${from.playerActor}|${many}|recourse`, () => {
      const cores = new Process(from, aim).openIncidents.filter(i => i.core).flatMap(i => i.of);
      return { bands: this.bands(from, aim), cores, alone: !many && this.alone(from) };
    });
  }
  // The first thing that stands there: a fight, before a site; a site, before its keepers.
  private static bar(from: From, aim: Objective, known: Acquainted, hand?: Hand): Bar | undefined {
    const at = this.grounds(from, aim), band = this.facing(at, known) ?? this.culmination(at, from, known);
    if (band) { return { by: 'band', what: band, why: known.beyond(band) ? 'beyond' : 'better' }; }
    // One alone, with nothing more of the site it goes into open to it as it stands: the hands are the help (OR-7363:
    // at the cisterns' doorway, the gate-hall's band beyond a lone warrior, the need had been said for eleven acts
    // with nothing gold, Alma waiting at the stair behind).
    const spent = from.readout.partyIds.length <= 1 ? known.spent() : undefined;
    if (spent) { return { by: 'site', what: spent, why: 'beyond' }; }
    // Or whoever stands here and would go along, where one alone stands at the way into a site: asked before, and not
    // after. Four led lives of sixteen had gone down past the one waiting at the stair, met wolves at the adit's mouth,
    // come straight back up and asked (OR-11319).
    const into = at.alone && hand?.at === this.here(from) ? known.entering() : undefined;
    if (into) { return { by: 'way in', what: into, why: 'before' }; }
    // Or a keeper met on the way (OR-417: a mage with the hand along had been led in and out of the Hall cellar past
    // its rats, with Arlen in the taproom).
    const held = hand && known.held();
    return held ? { by: 'keeper', what: held, why: 'beyond' } : undefined;
  }
  // The first band the aim names, or that stands where it names, which the company reckons beyond it, by as few fights
  // as settle it (OR-145 (b)); or one that could fell the one who goes alone (OR-412); none for a company that is more
  // than one already.
  static band(from: From, aim: Objective, known: Acquainted): string | undefined {
    return this.facing(this.grounds(from, aim), known);
  }
  private static facing({ alone, bands }: Grounds, known: Acquainted): string | undefined {
    return alone ? bands.find(id => known.beyond(id) || known.fells(id)) : undefined;
  }
  // Or the fight the aim builds toward, however many the company is: the core of a situation its author declared, open
  // still, of which the aim is a step (its installation's), unless the company reckons it no match (OR-7728: the
  // oubliette's chain, flint to yard, had led past Wenna and the bound miller, the help its yard needed, to a captain
  // lowered to a commoner so that one alone could beat him). Only of an aim that goes into that fight, naming the band
  // or where it stands (OR-9180: on s0, under the aim to take the gear back, the gold had led first to Aled cut loose,
  // the aim shown and the act led at odds; the chain's own aim for him, o_miller, says it when it is his turn).
  private static culmination({ bands, cores }: Grounds, { playerActor }: From, known: Acquainted): string | undefined {
    return cores.find(id => id !== playerActor && bands.includes(id) && !known.slight(id));
  }
  // The bands an aim names, or that stand where it names, and that do not let the company be.
  static bands(from: From, aim: Objective): string[] {
    const { world: w, playerActor: actor } = from;
    if (!actor) { return []; }
    const { byId } = EntityIndex.of(from.module.entities);
    return [...new Set([...new Process(from, aim).about].flatMap(id => byId.get(id)?.space
      ? w.relatedTo('at', id).map(r => r.args[0]!) : [id]))].filter(id => id !== actor && byId.get(id)?.type === 'group'
      && w.test(ModuleWriter.call('able', id)) && !w.test(ModuleWriter.call('letsBe', id, actor)));
  }
  // Whether the one who plays goes alone: no one of the company, nor travelling with it, besides.
  static alone({ world: w, readout }: Pick<From, 'world' | 'readout'>): boolean {
    return readout.partyIds.length <= 1 && !(w.relates('travelsWith') && w.related('travelsWith').length);
  }
  private static here({ world, playerActor }: From): string | undefined {
    return world.one('at', playerActor ?? 'party');
  }

  // Whoever would go along, if the company knows of anybody: of those who could join it and whom it can pay (OR-2430: a
  // commoner mage outmatched in the barrow had been led to Lambert at the stair, willing at a fee she had not got), the
  // first it knows where to find, never where they are unseen (OR-881). Whoever stands here first, then whoever it has
  // met, then one it was only told of: on kite's market-place, Ide Godsell beside her, a cleric had been sent to the
  // inn for one a rumour had named (OR-11544).
  static hand(from: From, known: Acquainted): Hand | undefined {
    const first = this.first(from, known);
    return first && { ...first, ...this.toward(from, first, known) };
  }
  private static first(from: From, known: Acquainted): Hand | undefined {
    const here = this.here(from), purse = Companions.purse(from.world, from.playerActor ?? 'party');
    const ranked: Hand[][] = [[], [], []];
    for (const who of Companions.possible(from)) {
      const at = known.where(who), hire = at ? Companions.hire(from.world, who) : 0;
      if (!at || hire > purse) { continue; }
      ranked[at === here ? 0 : known.met(who) ? 1 : 2]!.push({ who, at, ...hire > 0 ? { paid: true as const } : {} });
    }
    return ranked.flat()[0];
  }
  // Where they stand here, the act that has them along, or the word that would make them willing to; else the way
  // toward them, a journey there before its first leg.
  private static toward(from: From, { who, at }: Hand, known: Acquainted): Pick<Hand, 'by' | 'near' | 'act'> {
    if (at === this.here(from)) {
      const asks = from.offered().filter(o => o.speaker === who && (Companions.enlists(o) || Companions.persuades(o)));
      const ask = asks.find(o => Companions.enlists(o)) ?? asks[0];
      return { near: true, ...ask ? { act: ask.id } : {} };
    }
    const { by, journey } = known.way(at), { byId } = EntityIndex.of(from.module.entities);
    const near = journey || (!!by && Spatial.ancestry(byId, at).some(e => e.id === by));
    const act = journey && by !== at ? `travel:${at}` : from.offered().find(o => !!by && Crossing.whither(o) === by)?.id;
    return { ...by ? { by } : {}, ...near ? { near } : {}, ...act ? { act } : {} };
  }
}
