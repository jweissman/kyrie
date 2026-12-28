import { EntityIndex, ModuleWriter } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { Processes } from '../process';
import { Conditions } from '../ports/conditions';
import { VoiceContext } from '../narrative/voice-context';
import { AimAdvances } from './aim-advances';
import type { AimCase } from './aim-case';
import { AimAnswer, type Answer } from './aim-answer';
import { AimLeading } from './aim-lead';
import { AimSought } from './aim-sought';
import { CompanyLodging } from './company-lodging';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import type { GlancePage } from './glance-page';
import type { Promoted, Why } from './glance-types';
import { HomeTown } from './home-town';
import { Homeward } from './homeward';
import { Knowing } from './knowing';
import { Promotion, type Candidate } from './promotion';
import { Undertakings } from './undertakings';
import { Words } from './words';

// A sale to be had in the town the company stands in: where whoever buys it is, what it is by its name, and what it
// would bring. short: the aim followed is short of coin, and the sale is its step.
export interface Sale { at: string; thing: string; coin: number; short?: true }
type Town = Pick<GlancePage, 'campaign' | 'screen'>;
type Stood = Town & Pick<GlancePage, 'here'>;
interface Selling { item: string; kind: string; buyer: string; coin: number; at: string }

// A company home with something worth coin, led to whoever in that town would buy it (OR-12210). Kite's warrior took an
// aquamarine out of the spring-head on her first day, and went home and out again with it four times over, ten coin in
// her purse and a merchant of the town who would have given her a hundred and twenty-five: at the counter the sale is
// marked (Deals), and nothing had ever led to the counter but a debt's own aim.
// It is a row beside the others, in a deal's colour (DR-405), and no aim: gold only where the aim followed is short of
// coin, or where the company carries more than it can (full). Nor is it led while something presses: a hurt, somebody
// to be brought out or home, an aim that the day would take, coin already in hand for a debt.
export class Laden {
  // Someone of the company carrying more than they can (the rules' laden: it goes at half its pace), who would not with
  // what a buyer it knows of at home would take off them: that is a reason to turn back, from wherever it stands, and
  // who buys. Four lives of eight that looked about had taken a founder's silver and gone on under it into the deep
  // after their own errand, room after room, home at the hundredth press to the two hundred and fortieth, where the
  // others were at the fortieth (DR-510; OR-13282). A lead and no bar: whoever goes on goes on. One laden with what
  // nobody would buy is sent nowhere, and an aim that will not wait comes first (presses).
  static full(campaign: CampaignView): Selling | undefined {
    const w = campaign.world, company = campaign.playerActor ?? 'party', call = ModuleWriter.call.bind(ModuleWriter);
    const laden = w.module.queries.some(q => q.name === 'laden') && w.test(call('laden', company));
    if (!laden || this.presses({ campaign })) { return undefined; }
    const town = HomeTown.rooms(campaign), sold = this.worth(campaign).filter(s => town(s.at));
    const off = new Map(sold.map(s => [s.item, w.number(call('mass', s.kind))]));
    const eased = w.relatedTo('memberOf', company).map(m => m.args[0]!).every(m =>
      w.number(call('carried', m)) - w.relatedTo('ownedItem', m).reduce((n, o) => n + (off.get(o.args[0]!) ?? 0), 0)
        <= w.number(call('capacity', m)));
    return eased ? sold.toSorted((a, b) => b.coin - a.coin)[0] : undefined;
  }
  private static turning(campaign: CampaignView, { buyer, at }: Selling): string {
    const [who, where] = [buyer, at].map(id => CompanySenses.label(campaign, id));
    return `You can carry no more: ${who} at ${where} buys such things, and your errand will wait.`;
  }
  // The best sale from here: of each thing the most that anyone would give for it, here before elsewhere, where the aim
  // goes before where it does not, then the nearest; and of the things, what sells here, then what brings most.
  static of(town: Town, at: { named: ReadonlySet<string>; hurt: boolean }): Sale | undefined {
    const { campaign, screen } = town;
    if (at.hurt || !screen.path.some(p => p.kind === 'settlement')) { return undefined; }
    const order = [screen.place.id, ...this.about(screen)
      .toSorted((a, b) => Number(at.named.has(b)) - Number(at.named.has(a)))];
    const all = this.sales(town, order).toSorted((a, b) => b.coin - a.coin || a.at - b.at);
    const best = all.filter((s, i) => all.findIndex(x => x.item === s.item) === i);
    const sale = best.find(s => !s.at) ?? best[0];
    const short = !!sale && (Undertakings.waits(campaign).short || !!this.full(campaign));
    if (!sale || this.stopped(town) || (!short && this.presses(town))) { return undefined; }
    return { at: order[sale.at]!, coin: sale.coin, thing: Words.definite(CompanySenses.label(campaign, sale.item)),
      ...short ? { short } : {} };
  }
  // The places an errand goes to: through a door, or no more than half an hour across the town. From the woods above a
  // town, whose ground they are, its buyer an hour and a half off had stood before the aim's own step on eight pages
  // running, for a twist of betony (OR-12908).
  private static readonly errand = 30;
  private static about(screen: Town['screen']): string[] {
    return [...screen.exits.filter(e => e.local).map(e => e.destination.id),
      ...(screen.around ?? []).filter(d => d.minutes <= this.errand).map(d => d.id)];
  }
  // The sales worth the walk (AimAdvances.worthy, a dealer giving half of what a thing is worth), each at its place in
  // the order, or where the buyer is (worth); of a thing that an aim held asks after, none.
  private static sales({ campaign }: Town, order: string[]): { item: string; coin: number; at: number }[] {
    return this.worth(campaign).map(s => ({ item: s.item, coin: s.coin, at: order.indexOf(s.at) }))
      .filter(s => s.at >= 0);
  }
  private static worth(campaign: CampaignView): Selling[] {
    const worth = Knowing.sales(campaign).filter(s => 2 * s.coin >= AimAdvances.worthy);
    if (!worth.length) { return []; }
    const asked = new Set<string>();
    for (const o of Undertakings.held(campaign)) {
      ModuleWriter.conditionCalls(o.when, c => { c.args.forEach(x => asked.add(x)); return c; });
      Processes.of(campaign, o).waitsOn.supply.kinds.forEach(k => asked.add(k));
    }
    return worth.filter(s => !asked.has(s.item) && !asked.has(s.kind))
      .flatMap(s => { const at = this.keeps(campaign, s); return at ? [{ ...s, at }] : []; });
  }
  // Where the company knows the buyer to be: a dealer in valuables by their shop's sign, in a town it has been in; one
  // who has named a price for a thing, only where it has seen them.
  private static keeps(campaign: Town['campaign'], { buyer, named }: { buyer: string; named: boolean }):
    string | undefined {
    return named ? CompanyRecall.where(campaign, buyer) : CompanyRecall.shop(campaign, buyer);
  }
  // What comes before any sale: whoever warns the company off or has put something to it, one of it down (never the
  // dead, whom no haste helps), somebody being taken home.
  private static stopped({ campaign, screen: { party, warned, engaged } }: Town): boolean {
    return !!warned || !!engaged || party.some(m => m.hp <= 0 && !Conditions.dead(m.conditions))
      || Knowing.escorts(campaign);
  }
  // An aim that comes before one it has no need of: with the coin it wants in the purse already, about somebody held,
  // or that the day would take.
  private static presses({ campaign }: Pick<Town, 'campaign'>): boolean {
    const def = Undertakings.followed(campaign);
    if (!def) { return false; }
    const { about, waitsOn } = Processes.of(campaign, def);
    return waitsOn.coin || [...about].some(who => VoiceContext.held(campaign, who)) || waitsOn.lapses !== undefined;
  }
  static said({ coin }: Sale): string { return `${coin} coin`; }
  static label(label: string, { thing }: Sale): string { return `${label}, to sell ${thing}`; }
  // Whether a row is the one that goes there, or the talk it is made in.
  private static is(c: Candidate, sale: Sale, here: string): boolean {
    return sale.at === here ? !!c.sale : this.goes(c);
  }
  private static goes(c: Candidate): boolean { return ['way', 'travel'].includes(c.kind) && c.whys.includes('spoils'); }
  // Short of coin, the aim's step is the sale (AimOrder), wherever the aim goes besides.
  static step(c: AimCase): Answer | undefined {
    const row = Undertakings.waits(c.campaign).short ? c.eligible.find(x => this.goes(x)) : undefined;
    return row && AimAnswer.gold(c.acts, row);
  }
  // Carrying more than the company can, the way home comes before the aim's, and there the way to who buys.
  static back(c: AimCase): Answer | undefined {
    const full = this.full(c.campaign);
    const row = full && (c.eligible.find(x => this.goes(x)) ?? Homeward.toward(c.campaign, c.open));
    return row && AimAnswer.before(c.acts, row, this.turning(c.campaign, full));
  }
  // What stands here to be dealt with before anything is sold; the way back from it is no more than one more way.
  private static readonly first: ReadonlySet<Why> = new Set(['helpless', 'dark', 'answer', 'danger', 'warned']);
  // Among the four, beside the aim's step. Before it where that step goes away from the sale, out of the shop or out of
  // the town: never before a bed, nor before what will not wait.
  static led(acts: Promoted[], cands: readonly Candidate[], sale: Sale | undefined, page: Stood): Promoted[] {
    const row = sale && cands.find(c => !c.barred && !c.held && !c.spent && !c.passed && this.is(c, sale, page.here));
    const was = row && acts.find(a => a.choice === row.choice);
    if (!row || was?.continues || acts.some(a => a !== was && this.first.has(a.why))) { return acts; }
    const made = was && was.tier < 3 && was.why !== 'held' ? was : Promotion.ledFor(row, 'spoils', ['spoils', ...row.whys]);
    const rest = acts.filter(a => a !== was);
    const n = this.leaves(rest.find(a => a.continues), sale, page) ? 0
      : rest.findLastIndex(a => a.continues || a.tier < 3) + 1;
    const four = [...rest.slice(0, n), made, ...rest.slice(n)];
    if (four.length <= Promotion.all) { return four; }
    const least = four.findLast(a => a !== made && a.tier > 2) ?? four.at(-1);
    return four.filter(a => a !== least);
  }
  // Out of the town, or down under it: thorn's quarry workings are the town's own, and her warrior had gone down into
  // them again with a garnet worth thirty coin, the sale the second row.
  private static leaves(gold: Promoted | undefined, sale: Sale, { campaign, screen, here }: Stood): boolean {
    if (!gold || gold.want || !(gold.exit ?? gold.command?.startsWith('travel:'))) { return false; }
    const { to, out } = CompanyLodging.setting(campaign, here, AimLeading.at(campaign, screen)?.next ?? []);
    return sale.at === here || out
      || (!!to && !!AimSought.site(EntityIndex.of(campaign.module.entities).byId, to));
  }
}
