import type { CampaignView } from '../campaign-view';
import { Costs } from '../costs';
import { AimBesides } from './aim-besides';
import { ArrivalAttention } from './arrival-attention';
import { Compass } from './compass';
import { DecisionFrame } from './decision-frame';
import { EmptyBelow } from './empty-below';
import { Engaged } from './engaged';
import { GlanceLeads } from './glance-leads';
import { GlanceLines } from './glance-lines';
import { GlancePage, type Telling } from './glance-page';
import type { Glance as View, Promoted } from './glance-types';
import { SetAsideWaits } from './set-aside-waits';
import { GoldSaid } from './gold-said';
import { Grounds } from './grounds';
import { HeldActs, type Host } from './held-acts';
import { Instruments } from './instruments';
import { Introduced } from './introduced';
import { LeadsOn } from './leads-on';
import { LedAgain } from './led-again';
import { LedPages } from './led-pages';
import { LedUnchosen } from './led-unchosen';
import { LensSubjects } from './lens-subjects';
import { LightHad } from './light-had';
import { Likenesses } from './likenesses';
import type { Leaf, Told } from './narrator';
import { NeedStood, type Wants } from './need-stood';
import { Offers } from './offer';
import { PlayerFrame } from './player-frame';
import { PlayerRevision } from './player-revision';
import { Promotion } from './promotion';
import { RowsNamed } from './rows-named';
import type { Screen } from './screen-types';
import { Spent } from './spent';
import { Succession } from './succession';
import { Surfaces } from './surfaces';
import { TellingPoints } from './telling-points';
import { ThreatBearing } from './threat-bearing';
import { Threshold } from './threshold';
import { Toasts } from './toasts';
import { ToldOnce } from './told-once';
import { Undertakings } from './undertakings';
import { HeldWay } from './held-way'; import { WaysLed } from './ways-led'; import { WaysOfAim } from './ways-of-aim';
import { Words } from './words';

export type { Host, Telling };
// A place at a glance (OWN-18, OWN-19): how the company came to it, its one distinctive line, a sign of life now, on a
// return what has changed, and the few choices that matter now, each with why; the quiet row of ways; and which ways
// the aims name. Decided here, from the screen, the company's own story and what the module declares, so that the page
// draws and does not guess; everything else stays where it was, a deliberate look away (Look about, Every way, More).
// The page in the making is GlancePage; what is held back from it, and what leads, are its passes' (GlanceRows,
// GlanceLeads), each named and in order; here is what is drawn of them.
export class Glance {
  static of(campaign: CampaignView, screen: Screen, told: Told | undefined, telling: Telling): View {
    const page = new GlancePage(campaign, screen, told, telling);
    const { rows, leads, reading, scene, arrival, s, out } = page;
    const { cands, leadable } = rows, { acts, aside = [] } = leads, asks = ArrivalAttention.asks(campaign);
    const ways = Promotion.ways(cands, acts, s), lenses = Promotion.lenses(cands, scene, s, acts);
    const offer = Offers.scene(acts, ways, cands, { campaign, out, screen, aside });
    // Each aspect drawn only on the company's grounds for it (Grounds: the Atlas epistemology census).
    // What it leads with is kept beside it, and remembered only where it is shown (LedPages).
    return LedPages.with(Grounds.apply(campaign, screen, scene, { arrival, ...asks.length ? { asks } : {},
      ...GlanceLines.said(page.lines), acts, ways, offer, ...WaysLed.aimed(page, leads.continuance),
      ...TellingPoints.said(page), ...Threshold.leads(campaign, screen, reading.named),
      ...LeadsOn.onward(campaign, screen, page.recall), ...LeadsOn.begun(campaign, screen), lenses,
      ...reading.legs ? { legs: reading.legs } : {},
      ...Spent.said(cands, reading.idle, leads.continuance), ...page.sensed.length ? { sensed: page.sensed } : {},
      why: Promotion.why(leadable, s, offer.primary, page.records), ...page.records, ...this.said(page),
      rail: Surfaces.rail(screen, lenses, offer) }),
      // In a hand of cards the page has the hand's moves alone, and says nothing of whether the aim goes on from here:
      // laid down, the window table had left "Nothing at Aiden's house bears on your aim now" to be said from the room
      // over it, of an aim that was to ask Aiden for work (OR-12607).
      () => { const stop = screen.engaged ? undefined : leads.stop;
        const four = LedUnchosen.page(campaign, page.here, offer.primary, cands);
        LedPages.keep(campaign, { four: { ...four, ...HeldWay.offered(four, leads.pull) },
          again: LedAgain.page({ campaign, here: page.here, screen, wants: this.wants(page) }, acts, cands,
            WaysOfAim.met(campaign, page.here, stop)) }); });
  }
  // A leaf with what stands beside its telling: the toasts, the instruments, and what its place leads to, which is its
  // glance (of), with what pulls next as an aim followed is seen through (Succession, PL-06) and the way out (Compass).
  // While a fight waits for its turn (Campaign.fighting) the page is the fight's, which draws none of what its place
  // leads to, and none of that is worked out: the first page of a fight had waited, by the second, for whether the
  // rooms an aim waits in could be won, each fought through by the dice (AimAside, HeldLead: OR-13446).
  static led(campaign: CampaignView, screen: Screen, told: Told | undefined,
    { leaf, telling }: { leaf: Leaf; telling: Telling }): Leaf {
    const beside = { ...Toasts.on(campaign, told?.event, leaf), instruments: Instruments.of(campaign, screen) };
    if (campaign.fighting) { return { ...leaf, ...beside }; }
    const glance = Costs.time('glance', () => this.of(campaign, screen, told, telling));
    const whole = { ...ToldOnce.changed(Introduced.warned(RowsNamed.with(glance, screen), leaf, screen), leaf),
      ...Succession.next(campaign, screen, told), ...Compass.of(campaign, screen, glance) };
    return LedPages.with({ ...Introduced.said(leaf, whole, screen), ...beside,
      glance: Likenesses.with(LensSubjects.with(campaign, screen, whole), screen) }, LedPages.of(glance));
  }
  // What the page says beside its rows: the aim, what is wanting, and what came of the act just done.
  private static said(page: GlancePage): Pick<View, 'aim' | 'goal' | 'need' | 'stood' | 'still' | 'after'> {
    const { campaign, screen, told, reading, rows: { cands } } = page, wants = this.wants(page);
    const need = [...this.need(screen, cands.some(c => c.kind === 'light' && !c.barred),
      !!reading.needs.dark || !!reading.needs.shops, reading.needs.dies), ...wants.state, ...wants.bars, ...wants.gold,
      ...EmptyBelow.said(PlayerRevision.of(campaign), screen, cands)];
    // What holds one who can only lie there is said for as long as it does (the owner's trap, 11 November).
    const held = page.leads.acts.some(a => a.why === 'helpless');
    const stood = NeedStood.of(campaign, page.here, held ? { ...wants, state: [] } : wants);
    // Not over a hand of cards, whose moves are no steps of it.
    const still = screen.engaged && !screen.warned ? undefined : NeedStood.still(page.leads.acts, wants.gold, stood);
    const aim = this.aim(page), after = told && this.after(page, told);
    // The first page says the company's own errand as its first goal, once, followed or not (round 13, PL-30).
    const goal = page.arrival === 'opening' && !screen.dark ? screen.aims?.find(a => a.own)?.text : undefined;
    return { ...aim ? { aim } : {}, ...goal ? { goal } : {}, ...need.length ? { need } : {},
      ...stood.length ? { stood } : {}, ...still ? { still } : {}, ...after ? { after } : {} };
  }
  // What it says of the company and of the way on: how each stands, what bars it, and why the gold stops.
  // With none followed, why the one set aside is not gone back to (SetAsideWaits); not over a hand of cards. Once,
  // where that is already what the page says of the aims it holds (GlanceLeads.offered).
  private static wants({ campaign, screen, reading, helped, leads }: GlancePage): Wants {
    const { acts, continuance, past } = leads, offered = GlanceLeads.taking(leads)?.aim;
    const aside = screen.engaged ? undefined : SetAsideWaits.said(campaign, screen, offered);
    const gold = [...new Set([...GoldSaid.drawn(continuance, helped, acts, past), ...aside ? [aside] : []])];
    const { dark, shops } = reading.needs, light = LightHad.said(campaign, screen, !!dark || !!shops);
    return { state: [...this.state(screen, gold), ...light], gold,
      bars: [...ThreatBearing.beyond(screen, gold), ...Threshold.barred(screen, reading.named, campaign)] };
  }
  // The aim this place is about, if one is; said on coming somewhere new, at the opening and on resuming, and when the
  // aims have changed, not on every page (the owner, OWN-53: restrained, and only what is truly held).
  private static aim({ campaign, screen, told, arrival, here, telling }: GlancePage): string | undefined {
    const turned = !!told?.feedback.aims?.length || !!told?.feedback.amended?.length;
    // A new aim just taken up is the one said; otherwise the aim followed (see Undertakings).
    const aim = told?.feedback.aims?.at(-1) ?? screen.aims?.find(a => a.followed)?.text ?? screen.objectives[0];
    // Not again beneath "A new aim" that has just said it. Coming somewhere new is an occasion only where the aim
    // followed bears on it: it had been said at every new room on the way (the terminal line's second play).
    const bearing = arrival === 'first' && Undertakings.bears(campaign, screen, here);
    // Nor in the pitch dark: a life begun in the dark is first the senses (the undercroft's first frame had said the
    // brothers' errand under the one sentence heard: OR-2321).
    return aim && !screen.dark && !(arrival === 'opening' && telling.opened) && !told?.feedback.aims?.includes(aim)
      && (['opening', 'resume'].includes(arrival) || bearing || turned) ? aim : undefined;
  }
  // What came of the act just done, and what it made relevant (REV-05; see DecisionFrame).
  private static after({ campaign, screen, scene, leads }: GlancePage, told: Told) {
    const choices = PlayerFrame.of(campaign).rows.map(r => ({ command: r.choice.id, label: r.choice.name,
      ...r.action.schema ? { schema: r.action.schema } : {} }));
    return DecisionFrame.after({ feedback: told.feedback, moved: told.moved, failed: told.event.result === 'failure',
      place: screen.place.name }, leads.acts, { names: new Map(scene.subjects.map(x => [x.id, x.name])), choices });
  }
  // The host's part: the journey set out on and not yet come to the end of is gone on with first of what the aims ask
  // ("Go on to Gaudumport"), and the game taken up again opens as a return.
  // Engaged (at: the frame it was made for), no journey is gone on with until the threat is answered (OR-163), or the
  // occasion left (OR-177). Nor beside the way there itself, led with already: "Go on to the old corn-store" had stood
  // over the gold "To the old corn-store" next door (OR-12917); nor beside a way led to it from further off.
  // And after the aim's own step where the company stands (asked), which alone is gold: called over on the village's
  // green, a life bound for the founder's vault was told to ask Theobald there before it went in alone, and "Go on to
  // the founder's vault" was first and lit; and in the crypt it was gold over the torch, and led on in the dark to
  // whatever slept there (OR-12949).
  static held(glance: View, host: Host, at?: Pick<Screen, 'warned' | 'engaged' | 'exits'>): View {
    const next = at?.exits.filter(e => e.destination.id === host.bound?.id).map(e => e.id) ?? [];
    const { bound: held } = HeldActs.of(host), led = !!held && glance.acts.some(a => a.choice !== held.choice
      && (next.includes(a.exit ?? '') || a.to === host.bound!.id || a.command === held.command));
    // And where its end is a step off and led to by nothing else, it is gone on to by that way itself, one row and not
    // two: "Go on to Aiden's house" had stood over "To Aiden's house" (impatient-presser-v3-11, P146; OR-13391).
    const bound = at && (Engaged.holds(at) || led) ? undefined : held && Offers.nextDoor(glance.offer, held, next);
    // Where the journey held is that very step, it is the gold: on the way down to whoever would go along, the walk
    // there the aim's step and said, the crypt's page had nothing gold on it (OR-13482).
    const asked = this.asked(glance), on = bound && asked && asked !== bound.choice ? AimBesides.plain(bound) : bound;
    const acts = on ? this.first(glance.acts, on, asked) : glance.acts;
    const offer = on && glance.offer ? Offers.headed(glance.offer, on, asked) : undefined;
    return { ...glance, ...host.resumed ? { arrival: 'resume' as const } : {}, acts,
      ways: glance.ways.filter(id => !acts.some(a => a.choice === id)), ...offer ? { offer } : {} };
  }
  // The aim's step where it is an act here (a light lit, in the dark), or is said with its reason to come first.
  private static asked({ acts, continuance: k }: View): string | undefined {
    const step = k?.kind === 'step' || k?.kind === 'gilded' ? acts.find(a => a.choice === k.witness) : undefined;
    return step && (k!.said || !(step.exit || step.choice.startsWith('travel:'))) ? step.choice : undefined;
  }
  // The journey held, at the head of what the aim asks, and the rest capped again: three at most, two ways.
  private static first(acts: Promoted[], bound: Promoted, asked?: string): Promoted[] {
    // After what the aim is about where the company stands: a journey stopped by the fresh ruts goes on after them.
    const rest = acts.filter(a => a.choice !== bound.choice);
    const at = rest.findIndex(a => a.tier > 0 && a.why !== 'about' && a.choice !== asked);
    const all = at < 0 ? [...rest, bound] : [...rest.slice(0, at), bound, ...rest.slice(at)];
    const ways = all.filter(a => (a.exit || a.choice.startsWith('travel:')) && a.why !== 'retreat');
    return Promotion.continued(all.filter(a => !ways.slice(2).includes(a)).slice(0, Promotion.cap));
  }
  // A journey just made, in one line: by where, and when it came there, or where it was bound and why it stopped short
  // of it (its legs are the journey's own part of the telling: OR-2081; "You are weary" alone had not said that the
  // place pressed for was not come to: OR-11211).
  // Why it stopped is not said again over a page that tells it (Gatesend's thanks, told at its green itself).
  // Known by the rule whose words it is (by), where a line is made from it: the warning a journey stops at is told
  // under it with their name gone into "They" (OR-11699).
  static came(glance: View, travel: { to: string; arrived: boolean; stopped?: string; by?: string;
    legs: { place: string; at: string }[] }, leaf?: Pick<Leaf, 'situation' | 'changed' | 'exchange'>): View {
    const last = travel.legs.at(-1), { to, stopped, by } = travel;
    // Stopped before its first leg, it says so: "Out to the landing", pressed where something lay in wait on the way,
    // had drawn the same page again with no word, press after press (OR-12974).
    if (!last) { return stopped ? { ...glance, came: `You do not set out for ${to}. ${stopped}.` } : glance; }
    const told = [...leaf?.situation ?? [], ...leaf?.changed ?? [], ...leaf?.exchange?.lines.map(l => l.text) ?? []].join(' ');
    // Under a warning it is said to be that, whose words follow: "You stopped short of the doorway." alone, and then
    // "The eels would still have you gone", had read as no reason (impatient-presser-v3-9, P117; OR-13059).
    // And what else it stopped for is said to be heard or seen: "You stopped short of Aiden's house." and no more, over
    // four paragraphs, had read as stopped for nothing (impatient-presser-v3-11, P146; OR-13390).
    const said = by ? leaf?.exchange?.lines.filter(l => l.source === by) ?? [] : [];
    const why = !said.length ? '' : said.some(l => l.halts) ? ', warned off'
      : said.some(l => l.kind === 'speech') ? ' to listen' : ' to look';
    const via = [...new Set(travel.legs.slice(0, -1).map(l => l.place))].slice(-2);
    // The hour ends with its own stop ("1:32 p.m."), and is not given a second ("1:32 p.m..").
    const at = last.at.replace(/\.$/, ''), came = travel.arrived ? `${via.length ? `By ${via.join(' and ')}, to` : 'To'} ${to}: ${at}.`
      : stopped ? `You stopped short of ${to}${why}.${why || told.includes(stopped) ? '' : ` ${stopped}.`}` : `On the way to ${to}: ${at}.`;
    return { ...glance, came };
  }
  // The company's state, said only when something is wrong: who is low or down, in words and never as a count (the
  // aside's ring shows how much is left: OR-11400), and what holds anyone (asleep, stunned), which had been said
  // nowhere while lying as you are was all there was to do (the owner's trap, 11 November).
  // Dark with a light to hand is said as it is, not as a want: "No light" beside "Haze: light a candle" had the player
  // arbitrate between the two (the blind playtest, 13 November).
  // So with the dark ahead, nothing to see it by: why the way down is not led with (see CompanyLight). And dark with a
  // light to hand says the light is there: "Need: Dark" had read as a want of the dark (cold play 5, CL-38).
  private static need({ expedition: e, dark }: Screen, lightable: boolean, ahead: boolean, dies = false): string[] {
    return [...e.hungry ? ['Hungry'] : [], ...e.weary ? ['Weary'] : [],
      ...dark ? [dies ? 'No light shows here' : lightable ? 'Dark, a light to hand' : 'No light'] : ahead ? ['No light'] : []];
  }
  // How each of them stands. Down is not said twice in one breath: "Wenna: down. Wenna is down, and no way to a bed or
  // a healer is known from here." (OR-12914), where what stops the gold names them.
  private static state({ party }: Screen, gold: readonly string[]): string[] {
    return party.flatMap(m => {
      const low = m.hp < m.maxHp / 2 && (m.hp > 0 || !gold.some(g => g.includes(m.name)));
      const said = [...low ? [Words.hurt(m.hp, m.maxHp)] : [], ...m.conditions.map(c => c.toLowerCase())];
      return said.length ? [`${m.name}: ${said.join(', ')}`] : [];
    });
  }
}
