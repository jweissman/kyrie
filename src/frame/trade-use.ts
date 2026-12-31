import type { CampaignView } from '../campaign-view';
import type { Choice } from '../presentation/choice-list';
import { Conditions } from '../ports/conditions';
import { Attending } from '../presentation/attending';
import { ChoiceWords } from '../presentation/choice-words';
import { Deals } from '../presentation/deals';
import { Knowing } from '../presentation/knowing';
import { TalkFocus } from '../presentation/talk-focus';
import { type Ware, Wares } from './wares';
import type { Screen } from '../presentation/screen-types';

// Whether trading with someone is worth leading with (the owner's play, 30 November: "Trade is promoted when nothing
// useful can be traded … promote one-shots (rope, rations, lanterns) instead, and only when they are useful"). Trade
// leads when the company has found something to sell them (a thing recovered, a deal to be made: Deals, a valuable to
// show); otherwise it is the last of what can be said, a page down where there is no room. What the company is without
// and will use up going below (a light, rations), that it can pay for here, is offered by itself in Trade's place, one
// row: the purchase, not the counter. (A rope is wanted only where a way asks for one, which the way says: not guessed
// here.) Read from the world the company is in; with no campaign to read (a client's own fixture), Trade leads as it
// did.
export class TradeUse {
  static readonly needs = ['light', 'rations'] as const;
  private static readonly appraising: readonly string[] = ['appraise', 'appraise_beyond'];
  static of(campaign: CampaignView | undefined, wares: readonly Ware[], sales: readonly Choice[]):
    { useful: boolean; wanted: Choice[] } {
    if (!campaign) { return { useful: true, wanted: [] }; }
    const world = campaign.world, actor = campaign.playerActor ?? 'party';
    const recovered = world.relates('recovered') ? new Set(world.related('recovered').map(r => r.args[0]!)) : new Set();
    const worn = Knowing.worn.bind(Knowing, campaign);
    const useful = sales.some(s => this.appraising.includes(s.does ?? '') || Deals.is(worn, s.does, s.binds?.ware)
      || (s.targets ?? []).some(t => recovered.has(t)));
    const members = new Set(world.relates('memberOf') ? world.relatedTo('memberOf', actor).map(r => r.args[0]!) : []);
    const kinds = new Set((world.relates('ownedItem') ? world.related('ownedItem') : [])
      .filter(r => members.has(r.args[1]!)).map(r => world.one('itemKind', r.args[0]!) ?? r.args[0]!));
    const lights = new Set(world.relates('lightsUp') ? world.related('lightsUp').map(r => r.args[0]!) : []);
    lights.add('lantern');
    const rations = world.measures('quantity')
      ? world.number({ kind: 'call', name: 'quantity', args: [actor, 'rations'] }) : 0;
    const had = { kinds, lights, rations };
    const wanted = this.needs.flatMap(need => {
      const ware = wares.filter(w => this.lacks(need, w.kind, had) && !!this.leaf(w.buy))
        .sort((a, b) => Number(b.lot ?? 0) - Number(a.lot ?? 0) || a.price - b.price)[0];
      return ware ? [this.bought(ware, this.leaf(ware.buy)!)] : [];
    });
    return { useful, wanted };
  }
  // Care had of them that the company needs now, each the act itself that can be had: healing where one of it is hurt
  // (under half) or down and not dead; a bed at night or weary; and whatever else of theirs the page leads the company
  // to them for (led: Promoted.for). OR-10894, the phone run of 28 December: led to the shrine for "a bed for the
  // night", the player found the pallet on the talk's third page, inside Trade. And hungry, the rations it can buy of
  // them (wanted), or, where they sell none, the bed whose host feeds it (DailyNeeds, OR-11311),
  // had for an evening's work where there is no coin for it.
  // led: what the page leads them for now, and what the company turned to them for (Conversation.led).
  static care(screen: Pick<Screen, 'party' | 'expedition'>, services: readonly Choice[],
    { led = [], wanted }: { led?: readonly (string | undefined)[]; wanted: readonly Choice[] }): Choice[] {
    const open = services.filter(c => !!c.command && !c.disabled), { daylight, weary, hungry } = screen.expedition;
    const food = hungry ? wanted.find(c => c.does === 'buy_lot' || c.binds?.goods === Wares.food) : undefined;
    const hurt = screen.party.some(m => m.hp < m.maxHp / 2 && !Conditions.dead(m.conditions));
    const bed = daylight === 'night' || weary || (hungry && !food);
    return [...new Set([hurt ? open.find(c => c.does === 'take_healing') : undefined,
      bed ? open.find(c => TalkFocus.lodging.has(c.does ?? '')) ?? open.find(c => c.does === 'work_keep') : undefined,
      food, ...led.map(l => l && l !== food?.command ? open.find(c => c.command === l && !this.sale(c)) : undefined)])]
      .filter((c): c is Choice => !!c);
  }
  // The one haggle over all a trader's wares (services.kyr).
  static readonly haggle = 'haggle_wares';
  // A sale led to is Trade's own row, whose colour it bears: beside Trade it had stood in the talk twice. So is a try
  // at their prices, the first row there: led to for it, the company had it over the question it came with ("Haggle
  // with Bask · unlikely · one try", 31 December).
  private static sale(c: Choice): boolean { return c.does === this.haggle || Deals.schemas.includes(c.does ?? ''); }
  // Their care, and that of it the talk was opened for (sought): what the row they were turned to by named, till it is
  // had. The bed a level earned had led to was led for no more once they were spoken to, and stood on none of the
  // talk's six pages (OR-13384).
  static called(screen: Pick<Screen, 'party' | 'expedition'>, services: readonly Choice[], { led, named, asked, wanted }:
    { led?: string | undefined; named?: string | undefined; asked: readonly string[]; wanted: readonly Choice[] }):
    { care: Choice[]; sought: Choice[] } {
    const came = services.find(c => c.command === named && !asked.includes(c.id));
    const care = this.care(screen, services, { led: [led, came?.command], wanted });
    return { care, sought: came ? care : [] };
  }
  // Whether a ware of this kind is one the company is without and needs.
  private static lacks(need: (typeof TradeUse.needs)[number], kind: string,
    had: { kinds: Set<string>; lights: Set<string>; rations: number }): boolean {
    if (need === 'light') { return had.lights.has(kind) && ![...had.kinds].some(h => had.lights.has(h)); }
    return kind === Wares.food && had.rations < 1 && !had.kinds.has(Wares.food);
  }
  // Said as the act it is, out of the counter's list, where each ware's row is its name alone ("A ration").
  static bought({ list }: Pick<Ware, 'list'>, c: Choice): Choice {
    return list ? { ...c, label: ChoiceWords.joined(list, c.label) } : c;
  }
  // The purchase itself, done for the first of the company where it is made for each in turn ("Buy a torch: for Aud").
  private static leaf(buy: Choice | undefined): Choice | undefined {
    if (!buy || buy.disabled) { return undefined; }
    if (buy.command) { return buy; }
    const first = Attending.all(buy.children ?? []).find(k => k.command && !k.disabled);
    return first && { ...first, label: /^(for|to)\b/i.test(first.label) ? `${buy.label} ${first.label}` : buy.label };
  }
}
