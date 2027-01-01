import { Companions, type Hand, Processes } from '../process';
import { EntityIndex } from 'kyr-lang';
import { AimBesides } from './aim-besides';
import { AimAnswer, type Aimed, type Ended, type Said } from './aim-answer';
import { AimAside } from './aim-aside';
import type { AimCase } from './aim-case';
import { AimGrown } from './aim-grown';
import { AimStride } from './aim-stride';
import { AimWaits } from './aim-waits';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { FindsFirst } from './finds-first';
import type { Promoted, Why } from './glance-types';
import { Guarded } from './guarded';
import { HeldLead } from './held-lead';
import { HomeTown } from './home-town';
import { Homeward } from './homeward';
import { KnownWays } from './known-ways';
import { LedAgain } from './led-again';
import { LensKept } from './lens-kept';
import { Outmatched } from './outmatched';
import { Promotion, type Candidate } from './promotion';
import type { Screen } from './screen-types';
import { RegionIds } from '../region-ids';
import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { SnareRound } from './snare-round';
import { Undertakings } from './undertakings';
import { WayPast } from './way-past';
import { Words } from './words';

// A company told that what its aim goes to is beyond it as it stands, "more hands, or more seasoning, first", is led to
// the one or the other (OR-11106). Of sixteen led lives a quarter of the moves had stood so, with an aim and nothing
// led toward it: s4's mage, the goblins in the adit beyond her, went forty moves about the woods by whatever was near,
// the empty carts at Myriil's house held all the while and offered her third or fourth of the four. In turn:
// - someone here who would come along, whom the company can pay: the hands;
// - else someone it knows of who would, by having met them or been told of them (CompanyRecall.where), and can pay: the
//   way to where they are, before any other aim (OR-11544: fourteen led lives of twenty set the undertaking they had
//   chosen aside for other work with the one who was looking for work at the inn told to them from their first page);
// - a room of the aim's own site known of and not yet seen, by ways that stand open and through nothing beyond the
//   company (unseen; OR-11621: three of the same twenty lives had gone off to other work with such rooms behind them);
// - another aim held that has a step to take now (HeldLead.open): the seasoning, taken up in its place, the one that
//   waits set aside and gone back to after (Pursuit.follow);
// - a way on from here not yet taken, into no fight beyond the company (a fight it would likely win is the seasoning
//   itself: the beetles in a barrow's cross-chamber, past a glyph to be looked at): plain, being no step of the aim's,
//   after what else is here and before the way back;
// - from out in the country or a site with nothing further on in it, the way to the first town, where either is to be
//   looked for: never from the town, nor straight back by the way the gold has just led in (said, and led from the next
//   place).
// What was said is said still, and what each is for after it.
// Only where that was said: as a need, or as what stops the aim here (AimContinuity.grown's callers); a way past the
// keeper, at a risk, is a step, and stands.
export class AimMeanwhile {
  // The reasons of rows that go on from here to something not yet seen: the charnel passage out of an undercroft too, a
  // way like any other never taken, with the vault behind the company spent (the first quarter hour).
  private static readonly on = new Set<Why>(['deeper', 'onward', 'leads', 'opened', 'unvisited']);
  private static readonly back = new Set<Why>(['retreat', 'out', 'way']);
  static led(aim: AimCase, told: Aimed): Said | undefined {
    const { campaign, screen } = aim, said = told.continuance?.said;
    if (!said || !(told.stop ?? told.continuance?.need)) { return undefined; }
    const sooner = this.sooner(aim, told, said);
    if (sooner) { return sooner; }
    const other = HeldLead.instead(campaign, screen);
    if (this.lying(aim)) {
      const at = other || told.continuance?.kind !== 'frontier' ? undefined : this.home(aim)?.name;
      return this.stays(told, at ? this.sought(aim, said, at) : said);
    }
    if (other) { return this.taking(other, told, this.whileWaiting(aim, said)); }
    if (told.continuance?.kind !== 'frontier') { return undefined; }
    if (told.acts.some(a => this.goes(a))) { return this.named(aim, told, said); }
    const untaken = this.untaken(aim);
    if (untaken) {
      // Never beside itself, where the way back is that very way.
      const acts = told.acts.filter(a => a.choice !== untaken.choice);
      const here = acts.filter(a => !this.back.has(a.why)), back = acts.filter(a => this.back.has(a.why));
      return { acts: [...here, untaken, ...back].slice(0, Promotion.all),
        continuance: { ...told.continuance, said: this.whoever(aim, said) } };
    }
    const home = this.home(aim);
    return home ? this.sent(aim, told, home.step, this.sought(aim, said, home.name)) : this.named(aim, told, said);
  }
  // Nothing else led for it than what stands, with whoever would go named; or nothing, where nobody would.
  private static named(aim: AimCase, told: Aimed, said: string): Said | undefined {
    const asks = this.whoever(aim, said);
    return asks === said ? undefined : { acts: told.acts, continuance: { kind: 'frontier', ...told.continuance, said: asks } };
  }
  // The hands; home in a town, other work in hand (homework); or the rooms unseen.
  private static sooner(aim: AimCase, told: Aimed, said: string): Said | undefined {
    return this.hands(aim, told, { said }) ?? this.homework(aim, told, said) ?? this.unseen(aim, told, said);
  }
  // What of these is worth doing before a fight led into last of all (AimInstead.first): with none, that is led.
  static before(aim: AimCase, told: Said): Said | undefined {
    const said = told.continuance.said ?? '', other = HeldLead.instead(aim.campaign, aim.screen);
    return this.sooner(aim, told, said) ?? (other && this.taking(other, told, this.whileWaiting(aim, said)));
  }
  // Barred by a thing nothing the company knows of would open: another aim held with a step to take now, as where it
  // waits on hands (OR-11549: at the gap in the Shift Bridge three lives had been led nowhere for forty moves).
  static barred({ campaign, screen }: AimCase, told: Said): Said {
    const other = HeldLead.instead(campaign, screen), said = told.continuance?.said;
    return other && said ? { ...told, ...this.taking(other, told, this.besides(said)) } : told;
  }
  // Nothing the company knows of bears on the aim at all, here or anywhere: another taken up in its place, whether set
  // aside for it or itself wanting more than the company is (OR-12237). Its lead then is only where the company stands,
  // or somebody it knows no place of (AimAside.unplaced: OR-12844).
  // Or it has seen all of the site it names (through): other work, and with none, once what is here is seen to, the way
  // home, where word of it is to be had (OR-13286).
  static nowhere(aim: AimCase, told: Said, through = this.through(aim, told)): Said | undefined {
    const { campaign, screen, lead } = aim;
    const said = told.continuance?.said;
    // Somebody not met yet is looked for before any other work, by a way here never taken (OR-13145).
    if (said === AimAside.stranger && this.untaken(aim)) { return undefined; }
    const lost = through || (said === AimAside.unfound || said === AimAside.stranger ? lead.source === 'here'
      : !!said && said === AimAside.unplaced(campaign, lead.next[0]!));
    const other = lost ? HeldLead.elsewhere(campaign, screen, told.acts.some(a => this.goes(a))) : undefined;
    if (other && said) { return { ...told, ...this.taking(other, told, this.besides(said)) }; }
    return through && told.acts.every(a => !!a.exit || !!a.command?.startsWith('travel:'))
      ? this.homeward(aim, told, 'word of it') : undefined;
  }
  private static through({ campaign, here }: AimCase, { continuance: { said } }: Said): boolean {
    const def = Undertakings.followed(campaign);
    return !!def && !!said && said === SiteRest.seen({ campaign }, here, Processes.of(campaign, def).about);
  }
  private static taking(other: Promoted, told: Aimed, said: string): Said {
    return AimAnswer.taking(other, AimBesides.of(told.acts), said);
  }
  private static besides(said: string): string { return `${said} There is other work in hand meanwhile.`; }
  private static whileWaiting(aim: AimCase, said: string): string {
    return this.dear(aim) ?? this.besides(this.whoever(aim, said));
  }
  // Nothing to do for the aim here, and what it waits on said, the hours to it or that it is still to be found: a way
  // never taken, plain, after what is led here, where the four have room and none of them goes anywhere new. With
  // eleven hours to an evening of the Lull's, its green had shown a ribbon and a talk, and a dozen doors under Go…
  // (OR-11106). Not under the ground, where a way on is weighed first (AimLed.inward).
  static passing(aim: AimCase, acts: Promoted[]): Promoted[] {
    const full = acts.length >= Promotion.all || !!aim.screen.place.underground || acts.some(a => this.goes(a));
    const way = full ? undefined : this.untaken(aim);
    return way ? [...acts, way] : acts;
  }
  // Its day or its hour still to come (AimWaits.hence), the way into a place it names is a way like any other never
  // taken, though nothing is to be had for the aim there yet: at the head of the Stair over Ammerlin, seven days to the
  // Hearing, the page had no row, the way down into the city being the aim's, and dropped with it (OR-12375). And where
  // nothing else would be led, no act here nor a way not gone along since anything happened, another aim is taken up,
  // or, with none, the time waited out; under the ground, the way toward the town is led before either. Never a wait
  // beside anything else: led on every page of such an aim, it had stood unchosen in the Lull for eighteen, and been
  // taken before a hand-line that was the aim's own.
  static until(aim: AimCase, told: Said): Said {
    const { campaign, screen } = aim, hence = AimWaits.hence(campaign), led = this.passing(aim, told.acts);
    if (hence === undefined || led.length >= Promotion.all || !led.every(a => this.back.has(a.why))) {
      return { ...told, acts: led };
    }
    const into = this.leading(aim, c => !aim.exits.get(c.exit!)?.visited
      && c.whys.some(w => LensKept.continuing.includes(w)));
    if (into) { return { ...told, acts: [...led, Promotion.ledFor(into, 'unvisited')] }; }
    const up = screen.place.underground ? Homeward.led(campaign, { ...aim.at, acts: led }) : [];
    if (up.length) { return { ...told, acts: up }; }
    if (!led.every(a => aim.cands.find(c => c.choice === a.choice)?.taken)) { return { ...told, acts: led }; }
    const other = HeldLead.instead(campaign, screen, !led.length), said = told.continuance?.said;
    if (other) {
      return led.length && said ? { ...told, ...this.taking(other, told, this.besides(said)) } : { ...told, acts: led };
    }
    return { ...told, acts: [...this.waited(aim, hence), ...led].slice(0, Promotion.all) };
  }
  // The longest wait that does not go past it (hence: in tens of minutes).
  private static waited({ open }: AimCase, hence: number): Promoted[] {
    const waits = open.filter(c => this.waits.has(c.does ?? '') && !c.barred && (c.minutes ?? 0) <= hence * 10);
    const wait = waits.toSorted((a, b) => (b.minutes ?? 0) - (a.minutes ?? 0))[0];
    return wait ? [Promotion.ledFor(wait, 'night')] : [];
  }
  private static readonly waits = new Set(['wait', 'wait_hour', 'wait_for_light', 'wait_for_dark']);
  // From a room whose way on comes to such a stop, the stop said as it was there: the same hands (OR-11544: told in the
  // barrow's cross-chamber to ask one at the inn, the way out gold, s0's wizard came into the long passage, nothing
  // gold there, and went to and fro between the two).
  // Come home to a town, other work in hand comes before the rooms unseen: they are a journey down again, and the aim
  // waits as well by the other (S0's warrior had the way to the Lull told him at his eleventh move, and with the
  // king's hall held against him had yet to take it at his hundred and seventieth: DR-510).
  static past(aim: AimCase, at: Ended, told: Said): Said {
    return (at.hands ? this.hands(aim, told, at) ?? this.homework(aim, told, at.said) ?? this.unseen(aim, told, at.said)
      : at.through && this.nowhere(aim, told, true)) || told;
  }
  private static homework(aim: AimCase, told: Aimed, said: string): Said | undefined {
    const { campaign, screen } = aim;
    const home = screen.path.some(p => p.kind === 'settlement') && !screen.path.some(p => p.kind === 'site');
    const other = home ? HeldLead.instead(campaign, screen) : undefined;
    return other && { ...told, ...this.taking(other, told, this.whileWaiting(aim, said)) };
  }
  // Someone here, or the way to someone known of; asked: whom to ask is said already.
  static hands(aim: AimCase, told: Aimed, { said, hands }: Ended): Said | undefined {
    const hand = this.hand(aim);
    if (hand) { return AimGrown.led(told.acts, hand.step, `${said} ${hand.name} might come along.`); }
    const known = this.known(aim), over = known && hands !== 'asked' ? `${said} ${known.said}` : said;
    return known && this.sent(aim, told, known.step, over);
  }
  // What lies here to be had comes before work elsewhere, or going to whoever would come: a life in the gallery of a
  // barrow's halls had been led out to ask a question in the town, over a burst coffer's coins at its feet, and came
  // back by the same rooms for them.
  private static stays(told: Aimed, said: string): Said {
    return { acts: this.first(told.acts), continuance: { ...told.continuance ?? { kind: 'frontier' as const }, said } };
  }
  // A room of the aim's own site that the company knows of and has not seen, the nearest first, by ways that stand open
  // and through nothing beyond it or that it could lose to: what is met there is the seasoning. A room seen is done
  // with, so that each step comes nearer one or ends there. Into a fight it should win, first and never gold.
  private static unseen(aim: AimCase, told: Aimed, stands: string): Said | undefined {
    const { step, at } = this.nearer(aim) ?? this.snared(aim) ?? {};
    if (!step || !at) { return undefined; }
    const { byId } = EntityIndex.of(aim.campaign.module.entities), site = SiteOutsides.siteOf(byId, at)!;
    // Said of a site with nothing more of it open, it stands alone: the two together were each the other's denial.
    const more = `There is more of ${byId.get(site)!.name} to be seen first.`;
    const asks = this.whoever(aim, stands), said = stands === aim.stand.spent ? more : asks === stands ? `${stands} ${more}` : asks;
    const led = AimGrown.led(AimStride.besides(aim.screen, step, told.acts), step, said);
    return !AimAnswer.risky(step) ? led : { acts: AimAnswer.ungilded(led.acts),
      continuance: { kind: 'led', witness: step.choice, need: true, said } };
  }
  // The step of the way there, and the room it comes to.
  private static nearer(aim: AimCase): { step: Candidate; at: string } | undefined {
    const ways = this.untrodden(aim), on = this.toUnseen(aim, new Set(ways.map(c => aim.to(c))));
    const first = ways.find(c => on && aim.to(c) === on[0]);
    return on && first ? { at: on.at(-1)!, step: AimStride.of(aim.screen, aim.stand.ways,
      { step: first, cands: aim.open, grave: AimAnswer.grave, on }) ?? first } : undefined;
  }
  // Or, where a snare lies on the way from here into one, what is safely done at it: three of them come in by the
  // workings' other way, s4's thief had been turned back at a tripwire, a pole in the pack to pull it with, from a
  // crossing whose rats the three should beat, and sent across the fields to pay a heifer's fine (OR-11676).
  private static snared(aim: AimCase): { step: Candidate; at: string } | undefined {
    const step = aim.able.find(c => {
      const way = aim.exits.get(c.exit ?? '');
      return !!way && SnareRound.at(c) && !AimAnswer.risky(c) && !aim.dark(c) && this.snare(aim, way);
    });
    return step && { step, at: aim.to(step)! };
  }
  // A snare set on a way into a room of the aim's site not yet seen, nothing beyond the company there.
  private static snare(aim: AimCase, { passage, visited, oneWay, destination: { id: to } }: Screen['exits'][number]):
    boolean {
    const { byId } = EntityIndex.of(aim.campaign.module.entities);
    return passage === 'hazard' && !visited && !this.shuns(aim, { from: aim.here, to, oneWay: !!oneWay })
      && AimAside.sites(aim.campaign, aim.lead.next).has(SiteOutsides.siteOf(byId, to) ?? '');
  }
  // The ways on from here that could be led to one by: into no fight that asks again, nor the dark, nor by a drop it
  // could not come back by; nor straight back by the way the gold has just brought it in, nothing new seen since.
  private static untrodden(aim: AimCase): Candidate[] {
    const { campaign, here } = aim, led = LedAgain.of(campaign);
    return aim.open.filter(c => c.kind === 'way' && !!c.exit && !c.barred && !aim.dark(c)
      && !c.marks.some(m => !!m.ask || m.kind === 'one-way') && !led.back(campaign, here, c.command));
  }
  // The places on the way to the nearest such room, the first of them one of those (by).
  private static toUnseen(aim: AimCase, by: ReadonlySet<string | undefined>): string[] | undefined {
    const { campaign, screen, here, lead } = aim, { byId } = EntityIndex.of(campaign.module.entities);
    const recall = CompanyRecall.of(campaign), sites = AimAside.sites(campaign, lead.next);
    return WayPast.clear(campaign, here, id => sites.has(SiteOutsides.siteOf(byId, id) ?? '') && !recall.been(id)
      && !RegionIds.wayIn(id), {
      avoid: new Set(screen.exits.map(e => e.destination.id).filter(id => !by.has(id))),
      shuns: this.shuns.bind(this, aim) });
  }
  private static shuns({ campaign }: AimCase, { from, to, oneWay }: { from: string; to: string; oneWay: boolean }):
    boolean {
    return oneWay || Guarded.refused(campaign, to) || Guarded.warded(campaign, to, from);
  }
  // The way there gold; or said, and not led, where it is straight back out by the way the gold has just brought the
  // company in (gold-rounds, s7's commoner: into the barrow's forecourt, and back out to the one waiting at the stair).
  static sent({ campaign, screen, here }: AimCase, told: Aimed, step: Candidate, said: string): Said {
    return LedAgain.of(campaign).back(campaign, here, step.command)
      ? { acts: told.acts, continuance: { kind: 'frontier', said, ...told.continuance?.need ? { need: true } : {} } }
      : AimGrown.led(AimStride.besides(screen, step, told.acts), step, said);
  }
  // Out of the town, the way home, for more hands, or for paid work (HandsSought).
  static homeward(aim: AimCase, told: Said, what: string): Said | undefined {
    const home = this.home(aim), said = told.continuance?.said;
    return home && said ? { ...told, ...this.sent(aim, told, home.step, this.look(said, home.name, what)) } : undefined;
  }
  private static look(said: string, town: string, what = 'either'): string {
    return `${said} Look for ${what} at ${town}.`;
  }
  // What there is to do here before any way from it, and last the ways that ask first, being a risk: over a pot of
  // coins at the head of the ore pass, s4's mage was led down it feet first, to what lay in wait, and died of it.
  private static first(acts: readonly Promoted[]): Promoted[] {
    const ways = acts.filter(a => a.exit);
    return [...acts.filter(a => !a.exit), ...ways.filter(a => !this.asks(a)), ...ways.filter(a => this.asks(a))];
  }
  private static asks(a: Promoted): boolean { return a.marks.some(m => !!m.ask); }
  // A treasure lying here, or loose coin (FindsFirst).
  private static lying({ open }: AimCase): boolean {
    return open.some(c => FindsFirst.lies(c));
  }
  // Someone the company stands beside who could go with it, by their talk's row; what is gold in it is the asking them
  // along (the thread census, s4: the talk with the one at the stair gold, and no row in it). By that asking, whether
  // or not the talk is marked as a companion's: with one along already none is (Companions.marked, OR-14110).
  private static hand({ campaign, screen, open }: AimCase): { step: Candidate; name: string } | undefined {
    const help = Outmatched.hand(campaign);
    const step = help?.at === screen.place.id ? open.find(c => !c.barred && !c.exit && c.subject === help!.who
      && (!!c.leaves?.help || c.whys.some(w => w === 'companion' || w === 'help'))) : undefined;
    const asking = step?.leaves?.help;
    return step && { step: asking ? { ...step, leaves: { ...step.leaves, advance: asking } } : step,
      name: CompanySenses.label(campaign, help!.who) };
  }
  // Someone it knows of elsewhere, by the way to them, who and where said (to): the walk there, where the page offers
  // it as one; else home, where they are in the first town; else the first step of the way there.
  private static known(aim: AimCase): { step: Candidate; said: string } | undefined {
    const help = Outmatched.hand(aim.campaign), step = this.to(aim, help) ?? this.camp(aim, help);
    return step && help ? { step, said: this.would(aim, help) } : undefined;
  }
  private static would({ campaign }: AimCase, { who, at, paid, gone }: Hand): string {
    const name = EntityIndex.of(campaign.module.entities).byId.get(at)?.name ?? at;
    if (gone) { return `Ask at ${name} who would go with you.`; }
    return `${Words.upper(Outmatched.called(campaign, who))}, at ${name}, ${paid ? 'is looking for work' : 'might come along'}.`;
  }
  // Where nobody is led to for their hands: whoever would go, though the way to them is no row here (in kite's
  // undercroft a way not yet taken led, and nobody was named: OR-14037), or who would for more coin than it has.
  private static whoever(aim: AimCase, said: string): string {
    const help = Outmatched.hand(aim.campaign);
    return help && help.at !== aim.here ? `${said} ${this.would(aim, help)}` : this.dear(aim) ?? said;
  }
  // Out of the site what stands in it was said there, and the coin is said alone: with all of it before, six lines of a
  // phone's page.
  private static dear({ campaign, screen }: AimCase): string | undefined {
    return Outmatched.hand(campaign) || screen.path.some(p => p.kind === 'site') ? undefined : Outmatched.dearer(campaign);
  }
  // And what home is gone to for: either; or paid work, where no hands could be had.
  private static sought(aim: AimCase, said: string, town: string): string {
    return this.dear(aim)
      ?? this.look(this.whoever(aim, said), town, Companions.full(aim.campaign.readout) ? 'paid work' : 'either');
  }
  // The row of the way to them from here (Hand.by); none where they are here.
  static to(aim: AimCase, help: Hand | undefined): Candidate | undefined {
    const { campaign, screen } = aim;
    if (!help || help.at === screen.place.id) { return undefined; }
    const open = aim.open.filter(c => !c.barred && !c.marks.some(m => !!m.ask));
    return open.find(c => c.choice === `travel:${help.at}` || aim.to(c) === help.at)
      ?? (HomeTown.rooms(campaign)(help.at) ? this.home(aim)?.step : undefined)
      ?? this.strode(aim, open, help);
  }
  // The first step of the way there, or as far along it as one walk goes (AimStride).
  private static strode(aim: AimCase, open: Candidate[], { at, by }: Hand): Candidate | undefined {
    const { campaign, screen } = aim, step = this.toward(aim, open, by);
    // Across the country the whole journey, as the map has it: a step out of the hex is the map's to take as well.
    const { byId } = EntityIndex.of(campaign.module.entities);
    const over = screen.exits.find(e => e.id === step?.exit)?.crosses;
    const laid = over && (screen.destinations ?? []).find(d => KnownWays.within(byId, at, d.id));
    if (laid) { return AimStride.setting(laid); }
    const on = step && KnownWays.way(campaign, screen.place.id, id => id === at, { able: true })?.legs.map(l => l.to);
    return step && (Homeward.stride({ campaign, screen }, open, step, on ?? []) ?? step);
  }
  // Where the way there is one the page asks about, and it is dark: the night waited out here first. The cold come down
  // on the pass between, s8's warrior was led home at one field, forgetting who was at the old stones, and back toward
  // them at the next, till midnight (OR-11792).
  private static camp(aim: AimCase, help: Hand | undefined): Candidate | undefined {
    const { open } = aim, way = this.toward(aim, open, help?.by);
    return way && !way.barred
      ? open.find(c => c.whys.includes('exposed') && !c.barred && !c.marks.some(m => !!m.ask)) : undefined;
  }
  private static toward(aim: AimCase, open: Candidate[], first?: string): Candidate | undefined {
    return first ? open.find(c => !!c.exit && aim.to(c) === first) : undefined;
  }
  // Out of the charnel passage the ossuary had been left, the way to it no row of the four, and the company led home.
  // None past one here that can be answered otherwise than by a fight, and is not yet: the man with the black candle.
  private static untaken(aim: AimCase): Promoted | undefined {
    const way = this.leading(aim, c => !!this.why(c));
    return way && Promotion.ledFor(way, this.why(way)!);
  }
  private static leading(aim: AimCase, such: (c: Candidate) => boolean): Candidate | undefined {
    return Guarded.parleys(aim.campaign, aim.here) ? undefined : aim.open.find(c => !!c.exit && !c.barred && such(c)
      && !Guarded.over(aim.campaign, aim.to(c) ?? '')
      && !c.marks.some(m => !!m.ask || AimAnswer.grave.includes(m.kind)));
  }
  // Whether anything is led in the aim's place, or to be done here (instead), over what stands (told): never the step
  // it is in place of, nor another act upon the same way (calling out what is in there).
  static elsewhere(instead: Said, told: Said, step: Candidate): boolean {
    return instead.continuance.kind === 'gilded' || instead.continuance.said !== told.continuance.said
      || instead.acts.some(a => a.choice !== step.choice && (!step.exit || a.exit !== step.exit)
        && (a.why === 'spoils' || this.goes(a)));
  }
  // Whether a row led goes on from here to something not yet seen, and could be come back by: feet first down the ore
  // pass, into what lay in wait at its foot, s4's mage and one hired hand were led first of the four, and died of it.
  private static goes(a: Promoted): boolean {
    return this.on.has(a.why) && !a.marks.some(m => m.kind === 'one-way');
  }
  private static why(c: Candidate): Why | undefined { return c.whys.find(w => this.on.has(w)); }
  private static home({ campaign, screen, open }: AimCase): { step: Candidate; name: string } | undefined {
    const inTown = HomeTown.rooms(campaign), town = inTown(screen.place.id) ? undefined : HomeTown.of(campaign);
    // Its first step; else, every step of it past a band or a snare already come by, the journey as the page offers it.
    const step = town ? Homeward.way(campaign, screen, open, 'town').bed
      ?? open.find(c => c.kind === 'travel' && !c.barred && !c.marks.some(m => !!m.ask)
        && inTown(c.choice.replace(/^travel:/, ''))) : undefined;
    return step && { step, name: CompanySenses.label(campaign, town!) };
  }
}
