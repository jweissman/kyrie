import type { CampaignView } from '../campaign-view';
import { EntityIndex, ModuleWriter, Spatial, type Objective } from 'kyr-lang';
import { Crossing } from '../campaign/crossing';
import { Companions } from './companions';
import { Demands } from './demands';
import { Lights } from './lights';
import { Process } from './process';
import { ProcessMemo } from './process-memo';
import { type Dealing, type Priced, Sellers, type Ware } from './sellers';
import { Ways } from './ways';

type From = Pick<CampaignView, 'world' | 'module' | 'installations' | 'playerActor' | 'history' | 'partyIds' | 'readout'
  | 'offered'>;
// Someone who would go along, and where the company knows them to be; paid: they come for coin. by: the first place of
// the way to them, where the company stands elsewhere and knows one; near: they are here, one way off, or at the end
// of a journey it can set out on; or any way off, where the undertaking's own way goes on from there, away from them,
// to a fight beyond one alone. act: what is on offer that has them along: the asking, or the way toward them. gone:
// they have left there since (a village's hands keep hours), and somebody else there is to be asked who would come.
export interface Hand { readonly who: string; readonly at: string; readonly paid?: true; readonly by?: string;
  readonly near?: true; readonly act?: string; readonly gone?: true }
// What stands between the company and an undertaking (what: its id), and what would get it past.
// - What more hands would: a band beyond it, or one that it would beat and that would go better with somebody along; a
//   site with nothing more of it open to one alone; the way into one, gone into alone; or the keeper of a place on the
//   way. hand: whoever is to be asked, if the company knows of anybody. dear: with nobody to be had for a fight
//   beyond one alone, whoever it has met that would go for more than it has, the least asked first, where they are
//   and for what coin.
// - Whoever holds the place it stands in and does not let it by, whose standing some act changes (a demand). act: the
//   one on offer that would have them let it by, if there is one.
// - The dark, with nothing to see by: about the company (within; act: the way toward where it can see again), or on
//   the way (ahead; hand: whoever sells a light and may yet be asked, others: who else would do as well), or where
//   nobody it knows of would sell one for the coin it has (dear; asks: who asks the least, if it knows).
// - A thing where its step goes that holds what it waits on to be learned, and that the company cannot change: needs,
//   what doing so wants, none of which it has (unread).
export interface Recourse { readonly of: string;
  readonly by: 'band' | 'site' | 'way in' | 'keeper' | 'demand' | 'dark' | 'thing'; readonly what: string;
  readonly why: 'beyond' | 'better' | 'before' | 'held' | 'within' | 'ahead' | 'dear' | 'unread';
  readonly hand?: Hand; readonly dear?: Dear; readonly others?: readonly Hand[]; readonly act?: string;
  readonly asks?: Priced; readonly needs?: readonly string[] }
interface Dear { readonly who: string; readonly at: string; readonly hire: number; readonly gone?: true }
// What the company knows and what it reckons, the player's to say (src/presentation/acquaintance): asked for only as
// far as the answer turns on it, a reckoning being fights fought out.
export interface Acquainted {
  // Whether a band is beyond the company as it stands, would likely fell the one who plays, or is no match for it.
  beyond(band: string): boolean; fells(band: string): boolean; slight(band: string): boolean;
  // The site the undertaking goes on into with nothing more of it open; the one it is about to go into; and the place
  // on its way that a keeper met holds.
  spent(): string | undefined; entering(): string | undefined; held(): string | undefined;
  // Where the company knows somebody to be, whether it has met them or was told by name where they are, and its way
  // there: the first place of it, and whether it is a journey the company can set out on whole.
  where(who: string): string | undefined; met(who: string): boolean; told(who: string): boolean;
  // Whether it knows who they are: met and only heard, in the dark, they are nobody whose price it could know.
  knows(who: string): boolean;
  way(to: string): { by?: string; journey: boolean };
  // Of several places, the one it would come to first.
  nearest(places: ReadonlySet<string>): string | undefined;
  // Whether the way to whoever would go leads from here, however far they are.
  turning(): boolean;
  // What the undertaking's next step is about, where it goes on from this place and not back the way the company came.
  onward(): readonly string[] | undefined;
  // Where that step is, as far as it knows, unless the step is what bars the way there, or the means past it.
  step(): string | undefined;
  // In the dark, the first place of the way to where it can see again; from the light, the first place it knows to be
  // dark that the undertaking's way goes into; and what it knows of a seller, where it knows them to keep shop.
  lit(): string | undefined; dark(): string | undefined; dealing(ware: Ware): Dealing | undefined;
}
type Bar = Pick<Recourse, 'by' | 'what' | 'why'>;
type Sold = Pick<Recourse, 'why' | 'hand' | 'others' | 'asks'>;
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
    const { first, dear } = this.sought(from, known), bar = this.bar(from, aim, known, first);
    if (!bar) { return undefined; }
    const alone = bar.by === 'band' && bar.why === 'beyond' && this.grounds(from, aim).alone;
    const led = this.led(from, first, known), hand = led && (alone || bar.by === 'site') ? this.near(led, known) : led;
    return this.kept(from, { of: aim.id, ...bar, ...hand ? { hand } : alone && dear ? { dear } : {} });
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
  // The dark on its way, with nothing to see by (Lights): the way out of it, from within (OR-590: on seed c3 the candle
  // burned out in the undercroft, and the walk went on from room to room under the town, never led up to where a light
  // is sold), else whoever may yet be asked for a light. Nobody known of who sells one, there is none to be had, and
  // nothing is said of it.
  static light(from: From, aim: Objective, known: Acquainted): Recourse | undefined {
    const kinds = Lights.wanted(from), here = this.here(from);
    // Nor where one would show nothing (Lights.dies).
    if (!kinds || !here || Lights.diesHere(from)) { return undefined; }
    if (!Ways.dark(from.world, from.playerActor!)) {
      const what = known.dark(), sold = what && this.sold(from, kinds, known);
      return sold ? this.kept(from, { of: aim.id, by: 'dark', what, ...sold }) : undefined;
    }
    const act = this.goes(from, known.lit());
    return this.kept(from, { of: aim.id, by: 'dark', what: here, why: 'within', ...act ? { act } : {} });
  }
  // Whoever may yet be asked for one (Sellers), each of them once, whatever kinds they sell; or what the least costs.
  private static sold(from: From, kinds: ReadonlySet<string>, known: Acquainted): Sold | undefined {
    const wares = Lights.sold(from, kinds);
    const { known: all, may, dear } = Sellers.of(from, wares, known);
    const hands = [...new Map(may.map(({ seller, at }) => [seller, at]))].map(([who, at]) => ({ who, at,
      ...this.toward(from, { who, at }, known, () => Lights.bought(from.offered(), who, kinds)) }));
    const hand = hands.find(h => h.near) ?? hands[0], others = hands.filter(h => h !== hand);
    return hand ? { why: 'ahead', hand, ...others.length ? { others } : {} }
      : all.length ? { why: 'dear', ...dear ? { asks: dear } : {} } : undefined;
  }
  // What it waits on to be learned where its step goes, in a thing nothing the company has would change (the road-grant
  // in the press, which wants lore), as the undertaking itself has it (ProcessWaits.barred).
  static unread(from: From, aim: Objective, known: Acquainted): Recourse | undefined {
    const { barred } = new Process(from, aim).waitsOn, at = barred.length ? known.step() : undefined;
    const bar = barred.find(b => b.at === at);
    return bar && this.kept(from, { of: aim.id, by: 'thing', what: bar.thing, why: 'unread', needs: bar.needs });
  }
  private static kept(from: From, now: Recourse): Recourse {
    return ProcessMemo.carried(from, `recourse|${JSON.stringify(now)}`, () => now);
  }
  private static grounds(from: From, aim: Objective): Grounds {
    const many = from.partyIds.length > 1;
    return ProcessMemo.carried(from, `${aim.id}|${from.playerActor}|${many}|recourse`, () => {
      const cores = new Process(from, aim).openIncidents.filter(i => i.core).flatMap(i => i.of);
      return { bands: this.bands(from, aim), cores, alone: !many && this.single(from) };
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
  static alone({ world, readout: { partyIds } }: Pick<From, 'world' | 'readout'>): boolean {
    return this.single({ world, partyIds });
  }
  // The same asked of who the company is alone, not of the whole readout, which reads everything: only by a reading
  // with that in its key (grounds). What an aim's recourses stand on had been worked out again every turn, and never
  // once kept (OR-13587).
  private static single({ world: w, partyIds }: Pick<From, 'world' | 'partyIds'>): boolean {
    return partyIds.length <= 1 && !(w.relates('travelsWith') && w.related('travelsWith').length);
  }
  private static here({ world, playerActor }: From): string | undefined {
    return world.one('at', playerActor ?? 'party');
  }

  // Whoever would go along, if the company knows of anybody: of those who could join it and whom it can pay (OR-2430: a
  // commoner mage outmatched in the barrow had been led to Lambert at the stair, willing at a fee she had not got), the
  // first it knows where to find, never where they are unseen (OR-881). Whoever stands here first, then whoever it has
  // met, then one it was only told of, the nearest of each first: on kite's market-place, Ide Godsell beside her, a
  // cleric had been sent to the inn for one a rumour had named (OR-11544).
  static hand(from: From, known: Acquainted): Hand | undefined {
    return this.led(from, this.sought(from, known).first, known);
  }
  // Whoever would go along, with the act that has them along, or the word that would make them willing to.
  private static led(from: From, first: Hand | undefined, known: Acquainted): Hand | undefined {
    return first && { ...first, ...this.toward(from, first, known, () => {
      const asks = from.offered().filter(o => o.speaker === first.who
        && (Companions.enlists(o) || Companions.persuades(o)));
      return (asks.find(o => Companions.enlists(o)) ?? asks[0])?.id;
    }) };
  }
  // That one; and, of those met who would go for more than the company has, the one who asks least.
  private static sought(from: From, known: Acquainted): { first: Hand | undefined; dear: Dear | undefined } {
    const here = this.here(from), purse = Companions.purse(from.world, from.playerActor ?? 'party');
    const ranked: Hand[][] = [[], [], [], []], { possible } = Companions.among(from);
    for (const who of possible) {
      const at = known.where(who), hire = at ? Companions.hire(from.world, who) : 0;
      // Told of here, and not here to be seen: they are nowhere it knows (OR-13290: on a village's green, the one its
      // board had looking for work in the taproom, the need had named him and not whoever sat on the well).
      // Gone from anywhere else, they are named no more, and come after whoever is where they were: a cleric's page
      // sent her up a shaft to the church at two for one who had left it at noon (OR-14161). Whoever is there still is
      // asked who would come; with nobody there, it is no place to go for that.
      const gone = !!at && this.left(from, who, at);
      if (!at || hire > purse || (gone && (at === here || !this.anybody(from, at)))) { continue; }
      ranked[gone ? 3 : at === here ? 0 : known.met(who) ? 1 : 2]!.push({ who, at,
        ...hire > 0 ? { paid: true as const } : {}, ...gone ? { gone } : {} });
    }
    return { first: this.nearest(ranked.find(some => some.length) ?? [], known), dear: this.dear(from, known) };
  }
  static dear(from: From, known: Acquainted): Dear | undefined {
    return Companions.among(from).dear.flatMap(who => {
      const at = known.met(who) && known.knows(who) ? known.where(who) : undefined;
      return at ? [{ who, at, hire: Companions.hire(from.world, who),
        ...this.left(from, who, at) ? { gone: true as const } : {} }] : [];
    }).toSorted((a, b) => a.hire - b.hire)[0];
  }
  // Whether somebody has left the place where the company knew them to be; and whether anybody is there to be asked.
  private static left({ world }: From, who: string, at: string): boolean { return world.one('at', who) !== at; }
  private static anybody({ world: w, playerActor: actor }: From, at: string): boolean {
    return w.relatedTo('at', at).some(({ args: [who] }) => who !== actor && w.test(ModuleWriter.call('able', who!))
      && !(actor && w.test(ModuleWriter.call('hostile', who!, actor))));
  }
  // Of those met, or of those told of, the one the company comes to first (OR-12901): at the cisterns' doorway a cleric
  // was told to ask a man in the town, and led to him, where one a step behind her would come for the same coin.
  private static nearest(some: Hand[], known: Acquainted): Hand | undefined {
    const places = new Set(some.map(h => h.at)), at = places.size > 1 ? known.nearest(places) : undefined;
    // Of several in one place, whoever it was told of by name there, before another nobody spoke of (OR-14020): the
    // keeper on kite had sent a warrior to the herb-shop for Emeny Rook, and its page named Joyce Hayward beside her.
    const near = some.filter(h => !at || h.at === at), among = near.length ? near : some;
    return among.find(h => known.told(h.who)) ?? among[0];
  }
  // The gold goes back to whoever would go from any way off, where the undertaking's step is on to a fight beyond one
  // alone: in the pit, his hour's work there paid, a ranger was led down to the den, the one at the landing his for a
  // coin (OR-12516); and in a shrine two doors from the inn, a warrior was told that she knew of no way to the troll,
  // and nothing of who was to be asked (OR-12661).
  private static near(hand: Hand, known: Acquainted): Hand {
    return !hand.near && hand.by && known.turning() ? { ...hand, near: true } : hand;
  }
  // Where they are here, what is asked of them; else the way toward them, a journey there before its first leg.
  private static toward(from: From, { at }: Hand, known: Acquainted, ask: () => string | undefined):
    Pick<Hand, 'by' | 'near' | 'act'> {
    if (at === this.here(from)) {
      const act = ask();
      return { near: true, ...act ? { act } : {} };
    }
    const { by, journey } = known.way(at), { byId } = EntityIndex.of(from.module.entities);
    const near = journey || (!!by && Spatial.ancestry(byId, at).some(e => e.id === by));
    const act = journey && by !== at ? `travel:${at}` : this.goes(from, by);
    return { ...by ? { by } : {}, ...near ? { near } : {}, ...act ? { act } : {} };
  }
  // The act on offer that goes to a place from here.
  private static goes(from: From, to: string | undefined): string | undefined {
    return to ? from.offered().find(o => Crossing.whither(o) === to)?.id : undefined;
  }
}
