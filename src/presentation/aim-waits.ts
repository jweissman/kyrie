import type { CampaignView } from '../campaign-view';
import { type Objective, EntityIndex } from 'kyr-lang';
import { Acts, type ProcessStep, Processes } from '../process';
import { FictionalTime } from '../time';
import { AimLeads } from './aim-leads';
import { AimPlaced } from './aim-placed';
import { AimSaid } from './aim-said';
import { CompanyRecall } from './company-recall';
import { Undertakings } from './undertakings';
import { KnownWays } from './known-ways';
import { Knowing } from './knowing';
import { Promotion, type Candidate } from './promotion';
import { AimBesides } from './aim-besides';
import { CompanyLodging } from './company-lodging';
import type { Promoted } from './glance-types';
import type { Continuance } from './aim-answer';
import type { Screen } from './screen-types';

// Why the aim followed waits, where every act that would further it is refused here and now by its own requirement on
// the company or the hour, wherever it would be done (OR-7986): "Earn your living" is toward the store, and hiring on
// there wants the company not weary and the day not dark (labour.kyr's hire_store). The gold had led to Holgar's
// salt-house four times after the second job ("Nobody will take you on again until you have slept"), and nothing was
// to be had there. Read of the acts' requirements, never of their words: a requirement that names only the one who
// acts, or nothing (the hour), and not where anyone is, holds or fails the same wherever the act is offered.
// sleep: what lifts it is a night's sleep, weary or waiting for the light, so a bed leads (OR-7537, OR-10378), or, for
// the light, the wait for it; else nothing the company can do.
export interface AimWait { said: string; sleep?: true }
export class AimWaits {
  static readonly slept = 'Your aim waits until you have slept.';
  static readonly light = 'Your aim waits for the light.';
  static readonly now = 'Your aim waits: nothing that would further it can be done now.';
  // Read of the acts that could be done but for that: one done only at a place it names, where it could not be done now
  // for some other want (the house's keeper has no coin to pay with), is none of them.
  static of(campaign: CampaignView, def: Objective | undefined = Undertakings.followed(campaign)): AimWait | undefined {
    if (!def) { return undefined; }
    const day = this.day(campaign, def); if (day) { return { said: day }; }
    const steps = this.steps(campaign, def), bars = steps.flatMap(s => s.bars.length ? [s.bars] : []);
    // Nothing barred, it waits on nothing, and no act is asked after.
    if (!bars.length || steps.some(s => !s.bars.length && (s.at === undefined || this.offered(campaign, s, s.at)))) {
      return undefined;
    }
    // Weary bars one of them: sleep lifts it (a bed leads); else, the hour alone bars one, the light; else said
    // plainly, where nothing else keeps one of them from being done (AimAside.frontier says who is away).
    if (bars.some(b => b.includes('weary'))) { return { said: this.slept, sleep: true }; }
    if (bars.some(b => b.every(x => x === 'dark'))) { return { said: this.light, sleep: true }; }
    return bars.length === steps.length ? { said: this.now } : undefined;
  }
  // Nothing can end it before an hour of a later day, and nothing anyone does brings that sooner (OR-10722): the
  // Finding before the Council wants the Hearing open, at noon on the seventh day, and from the first the gold had led
  // to the empty hall and back again. On the day itself its place leads, to be there when it opens.
  // How long until then, or until the hour that time alone brings its end (ahead); none where it waits for neither.
  static hence(campaign: CampaignView): number | undefined {
    const def = Undertakings.followed(campaign), at = def && this.hour(campaign, def);
    return at !== undefined && at > campaign.elapsed ? at - campaign.elapsed : undefined;
  }
  // That hour, as a stop there is kept till it (LedAgain).
  static till(campaign: CampaignView): { till?: number } {
    const hence = this.hence(campaign);
    return hence === undefined ? {} : { till: campaign.elapsed + hence };
  }
  // The hour its place opens, before the one that ends it: on the Hearing's own day the page had said to wait until
  // two, which was when it would be over, and a company that had sat out the week for it was told that it never came.
  private static hour(campaign: CampaignView, def: Objective): number | undefined {
    const { opens, comes } = Processes.of(campaign, def).waitsOn;
    return opens !== undefined && opens > campaign.elapsed ? opens : comes;
  }
  private static day(campaign: CampaignView, def: Objective): string | undefined {
    const { opens } = Processes.of(campaign, def).waitsOn;
    return opens !== undefined && Undertakings.later(campaign, opens)
      ? `Your aim waits for its day, ${Undertakings.until(campaign, opens)}.` : undefined;
  }
  // Where what would further the aim can be done now, each act of it done only at a place it names, and not at the
  // place the aim names (OR-10378: "hire on at the store, or split wood at the house"; the store takes no one on after
  // dark, and the gold had led there from the green and back out of it all evening, the wood at the house unsplit):
  // those places; none where one of its acts is done anywhere, or the aim's own place will do.
  static elsewhere(campaign: CampaignView, def: Objective, named: ReadonlySet<string>): string[] {
    const kept = this.places(campaign, def);
    if (kept.length < 2 || !kept.some(x => named.has(x.at))) { return []; }
    const able = kept.filter(x => !x.bars.length && this.offered(campaign, x, x.at)).map(x => x.at);
    return able.some(at => named.has(at)) ? [] : able;
  }
  // The acts that would further the aim, as its process says them (ProcessView.steps); none where a thing bought would
  // further it too (AimAdvances.schemas), which is done wherever it is sold and never waits.
  private static steps(campaign: CampaignView, def: Objective): readonly ProcessStep[] {
    return AimLeads.sellers(campaign, def).length ? [] : Processes.of(campaign, def).steps
      .map(s => this.carried(campaign, s));
  }
  // One done where no open way known goes, and the company is brought there by an act alone: what bars every such act
  // bars it too (Wrayford's hanged men are cut down on the gatehouse leads, behind a locked door, and the sergeant
  // walks a mourner up there by day: after dark the gold had gone round the bridge, its chapel and the burned
  // toll-house for twenty moves, OR-11317).
  private static carried(campaign: CampaignView, s: ProcessStep): ProcessStep {
    const here = Knowing.here(campaign), shut = !s.bars.length && s.brought?.every(b => b.length);
    const there = here === s.at || (here && KnownWays.way(campaign, here, id => id === s.at, { able: true }));
    if (!shut || !here || there) { return s; }
    return { ...s, bars: s.brought!.find(b => b.every(x => x === 'dark')) ?? s.brought![0]! };
  }
  // Those, each done at one place it names; none where any is done anywhere.
  private static places(campaign: CampaignView, def: Objective): (ProcessStep & { at: string })[] {
    const steps = this.steps(campaign, def);
    const placed = steps.flatMap(s => s.at === undefined ? [] : [{ ...s, at: s.at }]);
    return placed.length === steps.length ? placed : [];
  }
  private static offered(campaign: CampaignView, step: ProcessStep, at: string): boolean {
    return Acts.at(campaign, at, new Set([step.act])).length > 0;
  }
  // Whoever an act done here for the aim wants here, and who is not: seen to be gone, never where they are.
  static away(campaign: CampaignView, def: Objective, here: string): string | undefined {
    return this.places(campaign, def).filter(x => x.at === here).flatMap(x => x.wants)
      .find(id => EntityIndex.of(campaign.module.entities).byId.has(id) && CompanyRecall.where(campaign, id) !== here);
  }
  // Whether every act that would bring what it waits on about is somebody's whom the company does not know.
  static unmet(campaign: CampaignView, def: Objective): boolean {
    const process = Processes.of(campaign, def), by = process.advancesBy;
    const acts = campaign.module.actions.filter(a => by.has(a.id) && process.advancedBy(a));
    return acts.length > 0 && acts.every(a => !!a.speaker && !CompanyRecall.where(campaign, a.speaker));
  }
  // The aim waiting: the bed, or the wait for the light, gold, said with why; else what stands said, and nothing
  // toward the aim's place led, since nothing is to be had there now (Holgar's salt-house, four times).
  static led(campaign: CampaignView, at: { acts: Promoted[]; cands: Candidate[] }):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    const wait = this.of(campaign);
    if (!wait) { return this.opening(campaign, at); }
    const off = AimBesides.of(at.acts);
    const open = wait.sleep ? at.cands.filter(c => !c.barred && !c.held) : [];
    const night = open.find(c => c.whys.includes('night'));
    const bed = night ? CompanyLodging.letting(night)
      : wait.said === this.light ? open.find(c => c.does === 'wait_for_light') : undefined;
    if (!bed) { return { acts: off, continuance: { kind: 'frontier', said: wait.said, need: true } }; }
    const rest = off.filter(a => a.choice !== bed.choice);
    return { acts: Promotion.continued([Promotion.gild(bed), ...rest].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: bed.choice, said: wait.said, need: true } };
  }
  // Here, where what the aim waits on opens at its hour: sitting it out is the step (AimPlaced.waited, OR-10561), and
  // no way on is, back to the inn it had come from.
  private static opening(campaign: CampaignView, at: { acts: Promoted[]; cands: Candidate[] }):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    const def = Undertakings.followed(campaign), wait = def && AimPlaced.waited(campaign, def);
    if (!wait?.next.includes(Knowing.here(campaign) ?? '')) { return undefined; }
    const step = at.cands.find(c => !c.barred && !c.held && wait.acts.has(c.does ?? ''));
    if (!step) { return undefined; }
    const rest = AimBesides.of(at.acts).filter(a => a.choice !== step.choice);
    // The way on shut by the hour, that said beside the wait, and by what (OR-10860).
    const said = KnownWays.shut(campaign, Knowing.here(campaign)!, Processes.of(campaign, def!).about);
    return { acts: Promotion.continued([Promotion.gild(step), ...rest].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: step.choice, ...said ? { said, need: true as const } : {} } };
  }
  // Weary, a bed to be had (OR-7537; the review of 9 December: a blocking bodily need outranks an aim whose acts are
  // still possible but unwise now): where the aim's step is a way on (a way gone by, a journey set out on: the debt's
  // expedition from Finnan's, the shrine's pallet passed over), the bed leads, gold, said; an act done here for the aim
  // (a word, a thing tried) is no setting out, and stands. Weariness alone is the body's must: a company ready to
  // spend a development is led as ever, for that wants no sleep.
  static readonly rest = 'You are weary: rest before you go on.';
  // Where weariness bars every act the aim wants, its wait says so instead (led: until you have slept). Nor to a bed
  // that would take it past the hour its aim waits for (tonight): told to lie down in the Lull's own way when evening
  // came, and weary by two in the afternoon, a led life was put to bed at the carver's, and woke with the valley shut
  // on it for six days (OR-12489).
  static rested(campaign: CampaignView, screen: Pick<Screen, 'expedition'>, at: { acts: Promoted[]; cands: Candidate[] }):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    return screen.expedition.weary && !this.of(campaign)?.sleep && !this.tonight(campaign) ? this.before(at, 'night', this.rest) : undefined;
  }
  // Whether what the aim waits for comes sooner than a night's sleep, begun now, would be over.
  static tonight(campaign: CampaignView): boolean {
    const def = Undertakings.followed(campaign), comes = def && Processes.of(campaign, def).waitsOn.comes;
    return comes !== undefined && comes > campaign.elapsed && comes - campaign.elapsed < this.night;
  }
  private static readonly night = 8 * 6;
  // Hungry in a town, with food to be had there that the company can pay for (OR-12486): the same. Hungry, a company
  // cannot camp, and what it had with it is eaten: s0's had been led from the innkeeper's out to the woods and over to
  // another town, "To Levan's store, for food" passed by on eight pages of its four. Out of a town it goes on, for food
  // there is a journey home; and with no coin, that an evening's work would feed it is on its row, and no more: the aim
  // may be what pays.
  static readonly eat = 'You are hungry: eat before you go on.';
  static fed(campaign: CampaignView, screen: Pick<Screen, 'expedition' | 'path' | 'exits' | 'place'>,
    at: { acts: Promoted[]; cands: Candidate[] }): { acts: Promoted[]; continuance: Continuance } | undefined {
    if (!screen.expedition.hungry || !screen.path.some(p => p.kind === 'settlement')) { return undefined; }
    const sold = Knowing.provisions(campaign);
    return this.before({ ...at, cands: at.cands.filter(c => !c.whys.includes('hungry') || sold.has(this.goes(screen, c))) },
      'hungry', this.eat);
  }
  // Where a row goes: by a way from here, or by a walk across the town (a journey's row); else here.
  private static goes(screen: Pick<Screen, 'exits' | 'place'>, c: Candidate): string {
    const way = c.exit && screen.exits.find(e => e.id === c.exit)?.destination.id;
    return way || (/^travel:(.+)$/.exec(c.choice)?.[1] ?? screen.place.id);
  }
  private static before(at: { acts: Promoted[]; cands: Candidate[] }, why: 'night' | 'hungry', said: string):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    const [met] = at.cands.filter(c => !c.barred && !c.held && c.whys.includes(why))
      .map(c => CompanyLodging.letting(c, why));
    const gold = at.acts.find(a => a.continues), step = gold && at.cands.find(c => c.choice === gold.choice);
    if (!met || (step && !['way', 'travel', 'step'].includes(step.kind)) || gold?.choice === met.choice) {
      return undefined;
    }
    const rest = AimBesides.of(at.acts).filter(a => a.choice !== met.choice);
    return { acts: Promotion.continued([Promotion.gild(met), ...rest].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: met.choice, said, need: true } };
  }
  // Whether the aim waits for a day at all, or only waits, by its author's word: with no place its words or its rules
  // name, no room is explored for it.
  static dated(campaign: CampaignView, def: Objective): boolean {
    return !!Processes.of(campaign, def).waitsOn.due || this.only(campaign, def);
  }
  // Whether it only waits: written toward the company itself.
  static only(campaign: CampaignView, def: Objective): boolean {
    return !!def.toward?.includes(campaign.playerActor ?? 'party');
  }
  // Whether it only waits, on no day that is to be reckoned: nothing is to be done for it, whatever it says of itself.
  static idle(campaign: CampaignView, def: Objective): boolean {
    return this.only(campaign, def) && this.hour(campaign, def) === undefined;
  }
  // What stands, said: how long until its day, and the coin it wants then.
  static dueSaid(campaign: CampaignView, def: Objective): string | undefined {
    const { due } = Processes.of(campaign, def).waitsOn;
    if (!due || due.watch <= campaign.elapsed) { return undefined; }
    const when = Undertakings.until(campaign, due.watch), have = this.purse(campaign);
    return due.coin === undefined ? `Your aim waits for its day, ${when}.`
      : have < due.coin ? `Your aim wants ${due.coin} coin ${when}. You have ${have}.`
        : `Your aim waits for its day, ${when}. You have the ${due.coin} coin it wants.`;
  }
  // What stands, said, where time alone brings the aim's end, by whatever count of days its story keeps, or the hour of
  // an act for it that is done here (ProcessWaits.comes, OR-11706): until when, and how long that is. An aim written
  // toward the company itself only waits, by its author's word: where no day is to be reckoned, that it does.
  static readonly meanwhile = 'Your aim waits: there is nothing to do for it yet.';
  static ahead(campaign: CampaignView, def: Objective): string | undefined {
    const comes = this.hour(campaign, def);
    if (comes === undefined) { return this.idle(campaign, def) ? this.stands(def) : undefined; }
    if (Undertakings.later(campaign, comes)) { return `Your aim waits for its day, ${Undertakings.until(campaign, comes)}.`; }
    const [, hour] = FictionalTime.at(comes).split(', ');
    return `Your aim waits until ${hour}, ${FictionalTime.spoken(comes - campaign.elapsed)} from now.`;
  }
  // What it waits for, where its author says so in its last words: "Your aim waits: there is nothing to do for it yet"
  // had stood beside an aim that says it wants four of the tenth level (OR-12954).
  private static stands(def: Objective): string {
    const last = AimSaid.sentences(def.text).slice(1).at(-1);
    return last && !AimSaid.doing(last) && !last.includes('{') ? `Your aim waits. ${last}` : this.meanwhile;
  }
  private static purse(campaign: CampaignView): number {
    return Knowing.coin(campaign, campaign.playerActor ?? 'party') ?? 0;
  }
}
