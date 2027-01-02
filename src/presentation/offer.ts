import { ChoiceKind } from './choice-kind';
import { Transitions } from 'kyr-lang';
import { Headings } from './headings';
import { Marks } from './marks';
import { PerkAsked } from './perk-asked';
import { Promotion, type Candidate, type Kind } from './promotion';
import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import { Patience } from './patience';
import { PlayerFrame } from './player-frame';
import { Aspects } from './aspects';
import { PileLead } from './pile-lead';
import { HeldActs } from './held-acts';
import { DoableJourneys } from './doable-journeys';
import { CompanySenses } from './company-senses';
import type { Aspect, Mark, Promoted, Why } from './glance-types';

// The kinds of act a player is offered, few enough to read at a glance (the owner, 14 November: a taxonomy of ten or
// twelve, at most one of each promoted): speaking, fighting, doing something to someone or something, searching,
// going a way, setting out on a journey, lighting, waiting (or resting, or camping), caring for the company (eating,
// tending), studying, and anything else.
export type ActType = 'talk' | 'fight' | 'act' | 'search' | 'go' | 'journey' | 'light' | 'wait' | 'care' | 'study'
  | 'other';
// One choice offered: the page's own id for it, the command it does, its words, its type, what it is to the company
// (its aspects, as Emphasis draws them; gold only where it continues the aim followed), and what it risks.
// for: of an opener (a talk), what it is led for within it (Promoted.for), which a headless player does by it.
export interface Offered {
  choice: string; command?: string; for?: string; label: string; type: ActType; aspects: Aspect[]; marks: Mark[];
  // What kind of act its command does, and what it binds by name (Act.does, Act.binds).
  does?: string; binds?: Record<string, string>; to?: string;
  continues?: true; minutes?: number; bearing?: Bearing;
  // A site's way out as the compass adds it (Compass.offered), last of all (Leaving), never known by "Out to".
  leaves?: true;
  // Led for a reason that promises nothing (Promoted.weighs).
  weighs?: true;
  // Every reason it is worth doing, best first (Promoted.whys): what each aspect stands on (see Grounds).
  whys?: Why[];
  // Within an opener, the act each of its reasons is for (Promotion.inside), as the four's are: what it is drawn as is
  // borne by a row inside it, or by none (AT-07 I2).
  inside?: Promoted['inside'];
}
// A way's bearing in a site (see Offers.borne).
export type Bearing = 'frontier' | 'retreat' | 'return';
// What a surface offers: exactly four primary choices where there are four or more to be had (never filler where
// there are fewer), and every other one in the rest, kept for one deliberate step further (all, More, a lens).
export interface Offer { primary: Offered[]; rest: Offered[] }

// One attention hierarchy for every surface and both clients (the owner, 14 November: four promoted everywhere, the
// rest reachable, the terminal and the page agreeing on which four and what they mean). The scene's four are the acts
// the place leads with for their reasons (Promotion.pick: the urgent, the aim, the company's needs, the place's own),
// then, toward four, its leading way and the best of the rest that have a reason, by the scene's order, each of a type
// not yet shown, so that the four are different things to do; fewer, where fewer have a reason. A surface of its
// own (creation's cards, a talk's questions, a fight's hand) ranks its own, and is offered alike (Offers.ranked).
export class Offers {
  static readonly four = 4;
  static readonly types: Record<Kind, ActType> = { talk: 'talk', attack: 'fight', act: 'act', search: 'search',
    way: 'go', step: 'go', travel: 'journey', light: 'light', wait: 'wait', rest: 'wait', camp: 'wait', eat: 'care',
    tend: 'care', study: 'study', explore: 'journey', other: 'other' };
  // The four are four different things to do (doc/design/menu-items.md rule 5; the owner, 15 December: "there
  // shouldn't be three 'light a torch' items unless there's really nothing else to do"): of the lights led, the first
  // alone (the best means at hand, as the reasons rank it), the others the rest's, a lens away, wherever something
  // other than lighting is to be done here (the dark stair had offered three ways to make light and no way in). A fight
  // and a danger on a way risked likewise, whichever band it is and whoever goes first (a lit switch had been risked
  // twice in the four, by Sibyl and by Brother Benet, and two bands' Attacks stood side by side: 28 December); of two,
  // the one the aim leads by.
  // The ways into another hex, and the journeys whose way leaves it, the map carried or not (DoableJourneys.beyond,
  // OR-9840).
  private static crossing(live: Candidate[], screen?: Screen): Set<string> {
    if (!screen) { return new Set(); }
    return new Set([...screen.exits.filter(e => e.crosses).map(e => e.id),
      ...live.filter(c => DoableJourneys.beyond(screen, c)).map(c => c.choice)]);
  }
  private static distinct(led: Offered[], live: Candidate[]): Offered[] {
    const first = new Map<string, Offered>();
    for (const o of led) {
      const k = this.single(o.type, o.does), had = k ? first.get(k) : undefined;
      if (k && (!had || (o.continues && !had.continues))) { first.set(k, o); }
    }
    return led.filter(o => {
      const k = this.single(o.type, o.does);
      return !k || first.get(k) === o || !live.some(c => this.single(this.types[c.kind], c.does) !== k);
    });
  }
  // What the four hold one row of at most, or none.
  private static single(type: ActType, does?: string): string | undefined {
    return does === 'risk' || type === 'light' || type === 'fight' ? does === 'risk' ? 'risk' : type : undefined;
  }
  // A second wait, light, fight or risk where the four hold one already (see scene's fill).
  private static again(c: Candidate, types: Set<ActType>, held: Set<string | undefined>): boolean {
    const type = this.types[c.kind], k = this.single(type, c.does);
    return (type === 'wait' && types.has(type)) || (!!k && held.has(k));
  }
  // The scene's order; and where waiting is all there is to do (waitsOnly), the wait until something changes first.
  private static ordered(live: Candidate[]): { sorted: Candidate[]; waitsOnly: boolean } {
    const waitsOnly = live.filter(c => this.types[c.kind] !== 'other' || c.whys.length)
      .every(c => this.types[c.kind] === 'wait'), sorted = [...live].sort((a, b) => a.order - b.order);
    const until = waitsOnly ? sorted.find(c => c.does === 'wait_watch') : undefined;
    return { sorted: until ? [until, ...sorted.filter(c => c !== until)] : sorted, waitsOnly };
  }
  // out: at the followed aim's place, the ways that leave it (see AimBusiness): with a grave choice there, that choice
  // is promoted after what is urgent, and the way out, never gilded, after it.
  // screen: where the company stands; in a site or under the ground, each way is told by its bearing (frontier,
  // retreat, return).
  static scene(acts: Promoted[], ways: string[], cands: Candidate[],
    { campaign, out, screen, aside = [] }: { campaign?: CampaignView; out?: Set<string>; screen?: Screen;
      aside?: readonly Promoted[] } = {}): Offer {
    const beside = new Set(aside.map(a => a.choice));
    const live = [...cands.filter(c => !c.barred), ...this.besides(cands, campaign, screen)];
    const byChoice = new Map(live.map(c => [c.choice, c]));
    // What an opener led with holds (the speaking door's words, read in its focus) is not led loose beside it: two of
    // the riddle's four answers had stood in the four, the riddle nowhere (the owner, 18 November, CL-34).
    const held = new Set(acts.flatMap(a => byChoice.get(a.choice)?.holds ?? []));
    const graves = out ? live.filter(c => c.marks.some(m => m.kind === 'grave') && !held.has(c.command ?? '')) : [];
    const leaves = new Set(graves.length ? acts.filter(a => out!.has(byChoice.get(a.choice)?.exit ?? '')).map(a => a.choice)
      : []);
    const promoted = acts.map(a => this.promoted(a, byChoice.get(a.choice)))
      .map(o => leaves.has(o.choice) ? this.ungilded(o) : o);
    for (const h of PileLead.held(acts, live, campaign)) { held.add(h); }
    const led = this.distinct([...promoted.filter(o => !leaves.has(o.choice)), ...graves.map(c => this.candidate(c)),
      ...promoted.filter(o => leaves.has(o.choice))]
      .filter((o, i, all) => all.findIndex(x => x.choice === o.choice) === i), live);
    const shown = new Set(led.map(o => o.choice)), types = new Set(led.map(o => o.type)),
      singles = new Set(led.map(o => this.single(o.type, o.does)));
    // Then the leading way, then the rest in the scene's order: each of a type the four do not yet hold.
    const { sorted, waitsOnly } = this.ordered(live), order = [...ways.flatMap(w => byChoice.get(w) ?? []), ...sorted];
    const acted = led.some(o => !['talk', 'go', 'journey'].includes(o.type));
    const fill: Offered[] = [], bare = !led.length && !live.some(c => c.whys.length);
    // A way into another hex is the map's (the owner, 25 November): never a filler of the four, which would open the
    // map beside the map's own row ("Open the map" and "Open the world map" on one landing); only what leads there.
    // Nor, before the place's own ways are taken, a way on to an adventure only heard of (CompanySenses.heardWays).
    const hearsay = CompanySenses.heardWays(live, campaign, screen), apart = this.crossing(live, screen).union(hearsay);
    // Nor a way the aim to take up leads by, beside it (OR-6901: HeldActs.with); but a way on to where the company was
    // told to go is that lead's own row (ToldPlaces, OR-10202: Myriil named Arannis's house, and the market's four had
    // held its way back for an aim to take up that never named it).
    const taking = HeldActs.taken(led, screen);
    // Of a kind not yet shown first; and where the scene has fewer than four kinds, the next of any.
    for (const distinct of [true, false]) {
      for (const c of order) {
        if (led.length + fill.length >= this.four) { break; }
        const type = this.types[c.kind];
        // The company's own upkeep (gear, preparing spells) with no reason here never fills the four: two of the
        // four at a keep's door had been "Have Cyril prepare Cure Light Wounds in place of Charm Person".
        const upkeep = type === 'other' && !c.whys.length;
        // A second wait beside the first is the same choice told twice ("Wait", "Wait an hour": M22's review), its
        // lengths the Wait lens's, though waiting is all there is to do (a bare loft gone through had offered four
        // waits and nothing else). A second light likewise (rule 5, see distinct): fewer than four rather than lighting
        // twice.
        const again = this.again(c, types, singles);
        // Nor, beside an act the place is led with, a way for no more than being untaken, as Promotion holds it: "To
        // the taproom of the Stone Horn" had filled the four at the customs-house, beside Bran's line to read, from
        // the third turn on (cold plays 2 and 3, CL-25).
        const idle = (type === 'go' || type === 'journey') && c.whys.length > 0
          && c.whys.every(w => w === 'unvisited') && acted;
        // Nor anything with no reason to be led here: fewer than four rather than filler (GRAMMAR: "none is made up").
        // A quarter of the four's rows had been reasonless, daylight torches and plain waits among them, and a reasoned
        // act a cap passed over had given way to "Wait a while" (the atlas study, §2.4 and §5.3: AT-01). Only where
        // waiting is all there is to do, or nothing here has a reason at all (a bare loft), is a wait the four's. The
        // leading way is the glance's own (Glance.ways: the way on, or back in, PL-26).
        const reasonless = !c.whys.length && !waitsOnly && !(bare && type === 'wait') && !ways.includes(c.choice);
        if (shown.has(c.choice) || (distinct && types.has(type)) || upkeep || again || idle || reasonless
          || apart.has(c.choice) || c.passed || c.spent || (beside.has(c.choice) && !c.whys.includes('leads'))
          || (!!taking && HeldActs.leadsBy(c, taking.pull, taking.about) && !c.whys.includes('leads'))
          || held.has(c.command ?? '')) { continue; }
        // The ways of one choice side by side, or none of them (OR-242; see Alternatives).
        const choice = this.together(c, byChoice);
        if (!choice || led.length + fill.length + choice.length > this.four) { continue; }
        for (const w of choice) { fill.push(this.candidate(w)); shown.add(w.choice); }
        types.add(type); singles.add(this.single(type, c.does));
      }
    }
    // What was led past the four is the rest's, not lost: the Guldríce agent's one question, led fifth on the landing
    // once the hand on the green was led before it, had been offered nowhere, nor the notice on the well-post (MT-15).
    // An occasion engaged in (a hand of cards) is the four itself, its moves and nothing else; its way out a
    // deliberate step further (OR-6160).
    // A perk to take after a level gained at rest leads the four, the scene's own after it (PerkAsked, OR-8123).
    const moves = this.moves(live, screen), primary = (moves.length ? moves
      : PerkAsked.lead(screen, live, this.last([...led, ...fill], live, screen), c => this.candidate(c)))
      .slice(0, this.four);
    const kept = new Set(primary.map(o => o.choice));
    const rest = [...this.once(live.filter(c => !kept.has(c.choice)), primary)
      .sort((a, b) => this.later(a, b, hearsay)).map(c => this.candidate(c)),
    ...this.besides4(aside, kept, byChoice)];
    // A site, or under the ground (a town's undertown is one too).
    const site = !!screen && (screen.path.some(p => p.kind === 'site') || !!screen.place.underground);
    const at = { site, ...out ? { out } : {} };
    const ctx = { twice: this.twice([...primary, ...rest]), byChoice, at,
      ...screen && campaign ? { land: { screen, campaign } } : {} };
    return { primary: primary.map(o => this.told(o, ctx)), rest: rest.map(o => this.told(o, ctx)) };
  }
  // Somebody dying here who waits on an answer: each act that is one, after the talk that has the rest of them, before
  // any way out (FourSeats.dying says the same of the page's rows). Nothing before a danger, which leads as it did.
  private static last(rows: Offered[], live: Candidate[], screen?: Screen): Offered[] {
    const dying = new Set(screen?.people.filter(p => p.dying).map(p => p.id));
    const owed = live.filter(c => dying.has(c.subject ?? '') && c.whys.includes('answer'));
    if (!owed.length || rows.some(o => o.whys?.includes('danger'))) { return rows; }
    const acts = live.filter(c => c.kind === 'act' && !!c.command && owed.some(o => o.subject === c.subject));
    const theirs = [...new Map([...owed, ...acts].map(c => [c.choice, this.candidate(c)])).values()];
    return [...theirs, ...rows.filter(o => !theirs.some(t => t.choice === o.choice))];
  }
  // The moves of an occasion the company is engaged in, not a threat (Affordances.moves: each its own row, led as the
  // answer), in the scene's order.
  private static moves(live: Candidate[], screen?: Screen): Offered[] {
    const by = !screen?.warned && screen?.engaged?.id;
    return by ? live.filter(c => c.subject === by && c.kind === 'act' && c.whys.includes('answer') && !!c.command)
      .map(c => this.candidate(c)) : [];
  }
  // A candidate and the other ways of its choice, all to be had here; or it alone, of none (see Alternatives).
  private static together(c: Candidate, byChoice: Map<string, Candidate>): Candidate[] | undefined {
    const ways = c.together?.flatMap(id => byChoice.get(id) ?? []) ?? [c];
    return ways.length === (c.together?.length ?? 1) ? ways : undefined;
  }
  // Two ways worded alike are told apart by which way each lies ("Take the way across country to the woods of
  // Greenwood, north-east"): a cold player had met three such ways out of one stretch of wild country and could not
  // choose between them (CL-01; a census of three worlds found 28 labels said twice in one offer).
  private static told(o: Offered, c: { twice: Set<string>; byChoice: Map<string, Candidate>;
    at: { site: boolean; out?: Set<string> }; land?: { screen: Screen; campaign: CampaignView } }): Offered {
    return this.borne(this.borneWay(o, c.twice.has(o.label) ? c.land : undefined), c.byChoice.get(o.choice), c.at);
  }
  // Each place gone to once: a journey to where a way from here already goes ("Set out for the shore of the Eastern
  // Ocean" beside "To the shore of the Eastern Ocean", "To the way into Scarth Holm" beside "Take the road to Scarth
  // Holm") is the same choice told twice (cold play 2, CL-07: a rest of 86, a dozen of them a destination again).
  private static once(rest: Candidate[], shown: Offered[]): Candidate[] {
    const there = new Set([...rest, ...shown].flatMap(c => DoableJourneys.step(c) ?? []));
    return rest.filter(c => !there.has(Offers.journeyTo(c) ?? ''));
  }
  // Where a journey goes, where the candidate is one (travel:<place>).
  private static journeyTo(c: Candidate): string | undefined {
    return [c.command, c.choice].find(id => id?.startsWith('travel:'))?.slice('travel:'.length);
  }
  private static twice(all: Offered[]): Set<string> {
    const labels = all.map(o => o.label);
    return new Set(labels.filter((l, i) => labels.indexOf(l) !== i));
  }
  // A way said with which way it lies, where another is worded as it is (see twice).
  private static borneWay(o: Offered, at?: { screen: Screen; campaign: CampaignView }): Offered {
    const to = at && DoableJourneys.step(o);
    const bearing = to && at ? Headings.bearing(at.campaign.module, at.screen.path, at.screen.place.id, to) : undefined;
    return bearing ? { ...o, label: `${o.label}, ${bearing}` } : o;
  }
  // In a site, a way's bearing, typed for every client to say as a small sign or a word (EX-02): the frontier, a way
  // not yet taken whose contents are not known (further in, or along); the retreat, the way the company came or out
  // of what the aim is about; the return, a way to somewhere been. Never a claim that the aim lies that way: gold
  // stays the aim's evidenced next step alone.
  private static borne(o: Offered, c: Candidate | undefined, at: { site: boolean; out?: Set<string> }): Offered {
    if (!at.site || !c?.exit || c.kind === 'act') { return o; }
    const bearing: Bearing = c.whys.includes('retreat') || at.out?.has(c.exit) ? 'retreat'
      : c.visited ? 'return' : 'frontier';
    return { ...o, bearing };
  }
  // A way out, offered without the aim's gold.
  private static ungilded({ continues: _, ...o }: Offered): Offered {
    return { ...o, aspects: o.aspects.filter(x => x !== 'undertaking') };
  }
  // Every other legal choice of the scene, which the page reaches through its likenesses and lenses rather than as an
  // act (talking to whoever is here, setting a thing down, lighting a torch by day): kept in the rest, by the kind of
  // its action, so that nothing the company can do is out of reach (and the terminal, which draws no likeness, can
  // offer talk among the four).
  private static besides(cands: Candidate[], campaign?: CampaignView,
    screen?: Pick<Screen, 'warned' | 'exits' | 'people' | 'party'>): Candidate[] {
    if (!campaign) { return []; }
    const warned = screen?.warned;
    const had = new Set(cands.flatMap(c => [c.choice, c.command, ...Object.values(c.leaves ?? {})]));
    // Warned off as the page marks it (Marks.warned): whatever spends the last of their patience, a moment's take
    // among it (cold play 3, CL-12: "Collect a moonstone", unmarked in the four, brought the vault's keeper on).
    return PlayerFrame.of(campaign).rows.filter(r => !had.has(r.choice.id))
      .map((r, i) => ({ choice: r.choice.id, command: r.choice.id, label: r.choice.name,
        does: r.action.schema ?? r.action.id, ...r.action.bindings ? { binds: r.action.bindings } : {},
        kind: this.kind(r.action.schema), whys: [], order: cands.length + i,
        marks: [...r.action.grave ? [{ kind: 'grave' as const, said: r.action.grave, ask: true }] : [],
          ...warned && Patience.spends(screen!, { id: r.choice.id, command: r.choice.id,
            minutes: Transitions.takes(r.action).minutes, does: r.action.schema })
            ? [Marks.rouses(screen!, r.choice.id)] : []] }));
  }
  // The rest in an order by what each is, the scene's own order within: talk and ways and what is done here before
  // the company's own gear (setting a thing down, giving it across, packing it), which a town's rest had led with
  // (TP-06: 60 rows at the a1 camp, the terminal line's "junk drawer").
  static readonly ranks: readonly ActType[] = ['talk', 'go', 'journey', 'search', 'act', 'study', 'fight', 'light',
    'care', 'wait', 'other'];
  // By what each is, a way only heard of after the place's own (CompanySenses.heardWays), then the scene's order.
  private static later(a: Candidate, b: Candidate, hearsay: ReadonlySet<string>): number {
    return this.rank(a) - this.rank(b) || Number(hearsay.has(a.choice)) - Number(hearsay.has(b.choice))
      || a.order - b.order;
  }
  private static rank(c: Candidate): number { return this.ranks.indexOf(this.types[c.kind]); }
  private static readonly gear = new Set(['put_item', 'put_in', 'transfer_item', 'take_from', 'equip_item',
    'unequip_item', 'douse_light', 'prepare_spell']);
  private static kind(schema: string | undefined): Kind {
    const s = schema ?? '';
    if (this.gear.has(s)) { return 'other'; }
    return s === 'talk_to' ? 'talk' : s === 'attack' ? 'attack' : ChoiceKind.waits.has(s) ? 'wait'
      : /^(camp|rest)/.test(s) ? 'rest' : s === 'search' ? 'search' : s === 'eat' ? 'eat' : /light|kindle/.test(s) ? 'light'
        : /^(go|travel|walk|enter|leave|climb|descend)/.test(s) ? 'way' : 'act';
  }
  // The journey set out on, at the head of the four (see Glance.held), or after what comes before the going on (asked):
  // what it put out of the four goes to the rest.
  static headed(offer: Offer, bound: Promoted, asked?: string): Offer {
    const way = this.all(offer).find(o => o.choice === bound.choice);
    const head: Offered = { ...way, ...this.promoted(bound, undefined), type: way?.type ?? 'journey' };
    const four = offer.primary.filter(o => o.choice !== bound.choice), first = four.filter(o => o.choice === asked);
    const all = [...first, head, ...four.filter(o => o.choice !== asked)];
    return { primary: all.slice(0, this.four),
      rest: [...all.slice(this.four), ...offer.rest.filter(o => o.choice !== bound.choice)] };
  }
  // The journey held as the way out of here that it goes by, where its end is next door (next: the ways there) and the
  // place offers that way: its command, its words and what it risks, for the journey's reason.
  static nextDoor(offer: Offer | undefined, bound: Promoted, next: readonly string[]): Promoted {
    const way = offer && this.all(offer).find(o => next.includes(o.choice));
    if (!way) { return bound; }
    const { choice, command, label, marks } = way, own = bound.marks.filter(m => !marks.some(w => w.kind === m.kind));
    return { ...bound, choice, exit: choice, label, ...command ? { command } : {}, marks: [...marks, ...own] };
  }
  private static all(offer: Offer): Offered[] { return [...offer.primary, ...offer.rest]; }
  // A surface's own choices, ranked by it best first: the first four, and the rest as they came.
  static ranked<T>(ranked: T[], offered: (t: T) => Offered): Offer {
    return { primary: ranked.slice(0, this.four).map(t => offered(t)),
      rest: ranked.slice(this.four).map(t => offered(t)) };
  }
  // A way the aim to take up leads by, left out of the four beside it (HeldActs.beside), is still the rest's where the
  // place offers it no other way (a way out the glance led, not among the place's acts: Threshold.leaving); and so is
  // the row to take up an aim of nobody and nothing here (HeldLead.apart).
  private static besides4(aside: readonly Promoted[], kept: Set<string>, byChoice: Map<string, Candidate>): Offered[] {
    return aside.filter(a => !kept.has(a.choice) && !byChoice.has(a.choice)).map(a => ({ ...this.promoted(a, undefined),
      type: a.choice.startsWith('follow:') ? 'act' as const
        : a.command?.startsWith('travel:') ? 'journey' as const : 'go' as const }));
  }
  private static promoted(a: Promoted, c: Candidate | undefined): Offered {
    return { choice: a.choice, ...a.command ? { command: a.command } : {}, ...a.for ? { for: a.for } : {},
      label: a.label,
      type: c ? this.types[c.kind] : a.choice.startsWith('follow:') ? 'act' : 'other',
      aspects: a.aspects, ...a.weighs ? { weighs: true as const } : {},
      ...a.whys ? { whys: a.whys } : {}, marks: a.marks, ...a.continues ? { continues: true } : {},
      ...c?.minutes ? { minutes: c.minutes } : {},
      ...c?.does && c.command === a.command
        ? { does: c.does, ...c.binds ? { binds: c.binds } : {}, ...c.to ? { to: c.to } : {} } : {} };
  }
  // A choice offered for no reason the place leads with: what it is to the company is its reasons' aspects, the aim's
  // gold aside (gold is only the followed aim's next step, which is among the acts).
  private static candidate(c: Candidate): Offered {
    const inside = Promotion.inside(c, c.whys), drawn = { ...c, chore: false };
    return { choice: c.choice, ...c.command ? { command: c.command } : {}, label: c.label, type: this.types[c.kind],
      ...c.does ? { does: c.does } : {}, ...c.binds ? { binds: c.binds } : {}, ...c.to ? { to: c.to } : {},
      ...inside.length ? { inside } : {},
      aspects: Aspects.of(drawn).filter(a => a !== 'undertaking'),
      ...Aspects.weighs(drawn) ? { weighs: true as const } : {},
      whys: c.whys, marks: c.marks,
      ...c.minutes ? { minutes: c.minutes } : {} };
  }
}
