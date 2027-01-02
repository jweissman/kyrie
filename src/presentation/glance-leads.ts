import type { Aimed } from './aim-answer';
import { AimAside } from './aim-aside';
import { AimAsked } from './aim-asked';
import { AimContinuity } from './aim-continuity';
import { AimPenned } from './aim-penned';
import { AimRelit } from './aim-relit';
import { CompanyLodging } from './company-lodging';
import { CompanySenses } from './company-senses';
import { DoableJourneys } from './doable-journeys';
import { EmptyBelow } from './empty-below';
import { FindsFirst } from './finds-first';
import type { GlancePage, GlancePass } from './glance-page';
import { GlanceSituation } from './glance-situation';
import type { Promoted } from './glance-types';
import { GoldKept } from './gold-kept';
import { HeardFirst } from './heard-first';
import { HeldActs, type Held } from './held-acts';
import { HeldLead } from './held-lead';
import { HeldWay } from './held-way';
import { Homeward } from './homeward';
import { Laden } from './laden';
import { LedUnchosen } from './led-unchosen';
import { LedWords } from './led-words';
import { PileLead } from './pile-lead';
import { PlayerFrame } from './player-frame';
import { Promotion } from './promotion';
import { Readied } from './readied';
import { Served } from './served';
import { SetAsideWaits } from './set-aside-waits';
import { Stranded } from './stranded';
import { TalkWeight } from './talk-weight';
import { TownFirst } from './town-first';
import { Undertakings } from './undertakings';
import { WayPast } from './way-past';

// What the page leads with, in the making: its acts, the aim's step among them and why (continuance), what stopped the
// aim (stop), what is said of a way past a danger (past); the aim to take up and what it comes before (pull, before),
// and the acts it stands in place of (aside).
export interface Leads extends Held, Omit<Aimed, 'acts'> { past?: string; aside?: Promoted[] }
type LeadPass = GlancePass<Leads>;

// How what the page leads with is come to, one pass after another, and the one place that order is said (DR-429). It
// had been one method, a call put in by hand among the others for each fault found; each is its own name now, reads
// the page and the leads as the ones before left them, and knows none of the others. Which of them ever change
// anything, and how often: scripts/watched.ts.
export class GlanceLeads {
  static readonly passes: readonly LeadPass[] = this.these(
    // Which acts: the aim's step, or what there is where nothing leads; before either, what is asked and will not wait.
    'aimed', 'emptied', 'otherwise', 'asked', 'past', 'penned', 'relit',
    // For what: the aim or the talk each is for; the aim to take up, folded into its act or beside the rest.
    'undertaken', 'weighed', 'folded', 'pulled',
    // And what the company carries that someone in the town would buy, before it goes from there.
    'laden',
    // A bed, a healing or a sale among them is the act itself (Served); and what the town is needed for comes before
    // the aim's step out of it (TownFirst).
    'served', 'town',
    // Before it goes on from a place, whoever is there with something to do with the company (HeardFirst); and what
    // lies there for the taking, two things of it or more by the one act.
    'heard', 'finds', 'piled',
    // How they are said, and which of them on this page, in this order.
    'worded', 'mapped', 'spared', 'readied',
    // And that an aim held is there to be taken up, said by what of them came to be on the page.
    'offered');
  static of(page: GlancePage): Leads {
    return page.through(this.passes, { acts: Promotion.pick(page.rows.leadable, page.s) });
  }
  // The aim followed goes on from here by its own order (AimOrder), over what the place would lead with.
  static aimed({ acts }: Leads, { campaign, screen, rows, s, aside, out, turning: turn }: GlancePage): Leads {
    return AimContinuity.of(campaign, screen, { acts, cands: rows.led.filter(c => !c.held), s, turn,
      ...aside ? { aside: aside.said } : {}, ...out ? { out } : {} });
  }
  // What one who goes with the company has asked, where the step would run past its hour (AimAsked).
  static asked(leads: Leads, { campaign, reading, rows }: GlancePage): Leads {
    const frame = PlayerFrame.of(campaign);
    const asks = AimAsked.named(reading.asks, who => CompanySenses.label(campaign, who));
    return AimAsked.before(asks, rows.led, leads, command => 10 * (frame.row(command)?.choice.time ?? 0));
  }
  // A site emptied until others come in: a bed, where one is let (EmptyBelow).
  static emptied(leads: Leads, { reading, rows }: GlancePage): Leads {
    return { ...leads, acts: EmptyBelow.led(leads.acts, rows.led, !!reading.needs.emptied) };
  }
  // Nothing led at all (GlanceSituation.fallback): the way toward the town, a rest, or what the place has.
  static otherwise(leads: Leads, { campaign, rows, s, out, turning: turn }: GlancePage): Leads {
    if (leads.acts.length) { return leads; }
    return { ...leads, acts: GlanceSituation.fallback([rows.near, rows.led],
      { leadable: rows.leadable, s, turn },
      cands => Homeward.led(campaign, { acts: leads.acts, cands, ...out ? { out } : {} })) };
  }
  // The one way there passes a band the company dreads: said, and what betters the going first (WayPast).
  static past(leads: Leads, { campaign, screen, rows, s, turning: turn }: GlancePage): Leads {
    // A level's night under a roof, or something not said where: neither is had with the way out held (OR-13190).
    const { continuance: stands } = leads;
    const moot = stands?.kind === 'frontier' && (stands.said === AimAside.unfound
      || (!!CompanyLodging.earned(campaign) && AimPenned.beyond(campaign, stands.said) !== stands.said));
    const { acts, continuance, said } = WayPast.led(campaign, screen, { ...s, cands: rows.cands, acts: leads.acts,
      continuance: stands, moot, turn });
    return { acts, ...leads.stop ? { stop: leads.stop } : {}, ...continuance ? { continuance } : {},
      ...said ? { past: said } : {} };
  }
  // The aim beyond the company where it knows no way back: what is to be done instead (AimPenned).
  static penned(leads: Leads, { campaign, screen, rows }: GlancePage): Leads {
    return leads.past ? leads : AimPenned.led(campaign, screen, leads, rows.cands);
  }
  // The next light first, where the one it goes by would be out before the aim's step is done (AimRelit).
  static relit(leads: Leads, { campaign, screen, rows }: GlancePage): Leads {
    return AimRelit.led(campaign, screen, leads, rows.led);
  }
  static undertaken(leads: Leads, { campaign, screen }: GlancePage): Leads {
    return { ...leads, acts: Undertakings.heldFor(campaign, screen, leads.acts) };
  }
  static weighed(leads: Leads, { campaign }: GlancePage): Leads {
    return { ...leads, acts: TalkWeight.heldFor(campaign, leads.acts) };
  }
  // The aim to take up, folded into the act that is its step (HeldLead.fold); and the ways it leads by, which the four
  // are never filled back in with (HeldActs.aside).
  // Or into the way out of here that is its step (HeldWay).
  static folded(leads: Leads, page: GlancePage): Leads {
    const { campaign, screen, rows, s } = page, { acts, continuance } = leads;
    const fold = HeldLead.fold(campaign, { acts, cands: rows.led, s, continuance }, screen), { pull } = fold;
    // Nor offered before a danger, or where it has stood here unchosen as long as any row may, if something else leads.
    if (pull?.choice.startsWith('follow:') && fold.acts.length
      && (HeldLead.fronted(campaign, screen, pull) || LedUnchosen.stood(campaign, screen.place.id, pull))) {
      return { ...leads, acts: fold.acts };
    }
    const held = HeldWay.folded(fold, page), aside = HeldActs.aside({ acts: fold.acts, continuance }, pull, screen);
    // Nor one that is of nobody and nothing here, and says no more than whom it is about: that is under More.
    if (held.pull && fold.acts.length && HeldLead.apart(campaign, screen, held.pull)) {
      return { ...leads, acts: fold.acts, aside: [held.pull] };
    }
    return { ...leads, ...held, aside: aside.filter(a => a.choice !== held.pull?.choice) };
  }
  // That aim among the acts, where its weight puts it (HeldActs.with).
  static pulled(leads: Leads, { screen, rows }: GlancePage): Leads {
    return { ...leads, acts: HeldActs.marked(HeldActs.with(leads, screen), leads, rows.led) };
  }
  // (Whatever one of these puts another row in the place of, the aim's step is drawn: GoldKept.)
  static laden(leads: Leads, page: GlancePage): Leads {
    return GoldKept.over(leads, Laden.led(leads.acts, page.rows.led, page.reading.needs.sale, page));
  }
  static heard(leads: Leads, page: GlancePage): Leads {
    return { ...leads, acts: HeardFirst.led(leads.acts, page) };
  }
  static finds(leads: Leads, page: GlancePage): Leads {
    return GoldKept.over(leads, FindsFirst.led(leads.acts, page.rows.led, page, leads.continuance));
  }
  static served(leads: Leads, page: GlancePage): Leads {
    return { ...leads, ...Served.led(leads, page) };
  }
  static town(leads: Leads, page: GlancePage): Leads {
    return GoldKept.over(leads, TownFirst.led(leads.acts, page));
  }
  static piled(leads: Leads, { rows, campaign }: GlancePage): Leads {
    return GoldKept.over(leads, PileLead.led(leads.acts, rows.led, campaign));
  }
  static worded(leads: Leads, page: GlancePage): Leads {
    const { campaign, screen } = page, aside = SetAsideWaits.of(campaign, screen);
    const acts = HeldActs.puttingOff(leads.acts, screen, aside);
    return { ...leads, acts: LedWords.with(page, acts) };
  }
  // A row beyond the hex is the map's, led only as the aim's step, in gold to the map (DoableJourneys.beyond, OR-9840).
  static mapped(leads: Leads, { screen }: GlancePage): Leads {
    return { ...leads, acts: DoableJourneys.within(screen, leads.acts, true) };
  }
  // None first that could end the one who plays, with another beside it (Stranded.last).
  static spared(leads: Leads, { screen, rows }: GlancePage): Leads {
    return { ...leads, acts: Stranded.last(screen, leads.acts, rows.led) };
  }
  // Last, what makes the going safe before the going (Readied).
  static readied(leads: Leads, { rows }: GlancePage): Leads {
    return { ...leads, acts: Readied.led(leads.acts, rows.led) };
  }
  // That one held is the company's to take up is said of a page with the row that takes it up, and of no other: the row
  // gives its place after six decisions unchosen, and waits for a danger here (folded), and the page had said it was
  // there for all that, or said nothing (OR-13722). Without it, where they are to be followed; and nothing, where the
  // company was only told of what there is, which is no page of its Notes (Undertakings.unasked). Where one was set
  // aside, that it waits, and for what (SetAsideWaits), names what is held and stands for both.
  static offered(leads: Leads, { campaign, screen }: GlancePage): Leads {
    const { continuance, ...rest } = leads;
    if (continuance?.said !== AimContinuity.unfollowed || this.taking(leads)) { return leads; }
    const said = (screen.engaged ? undefined : SetAsideWaits.said(campaign, screen))
      ?? (screen.aims?.some(a => !a.unasked) ? AimContinuity.noted : undefined);
    return said ? { ...rest, continuance: { ...continuance, said } } : rest;
  }
  // The row of the page that takes an aim up, where there is one.
  static taking({ acts, pull }: Pick<Leads, 'acts' | 'pull'>): Promoted | undefined {
    return pull && acts.find(a => a.choice === pull.choice);
  }
  private static these(...names: Exclude<keyof typeof GlanceLeads, 'prototype' | 'passes' | 'of' | 'taking'>[]): LeadPass[] {
    return names.map(name => ({ name, of: this[name].bind(this) }));
  }
}
