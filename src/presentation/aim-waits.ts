import type { CampaignView } from '../campaign-view';
import { type Objective, type Operator, type Predicate, EntityIndex, ModuleWriter } from 'kyr-lang';
import { AimAdvances } from './aim-advances';
import { AimLeads } from './aim-leads';
import { CampaignReading } from './campaign-reading';
import { CompanySenses } from './company-senses';
import { CompanyRecall } from './company-recall';
import { Undertakings } from './undertakings';
import { Knowing } from './knowing';
import { Promotion, type Candidate } from './promotion';
import type { Promoted } from './glance-types';
import type { Continuance } from './aim-continuity';
import type { Screen } from './screen-types';

// Why the aim followed waits, where every act that would further it is refused here and now by its own requirement on
// the company or the hour, wherever it would be done (OR-7986): "Earn your living" is toward the store, and hiring on
// there wants the company not weary and the day not dark (labour.kyr's hire_store). The gold had led to Holgar's
// salt-house four times after the second job ("Nobody will take you on again until you have slept"), and nothing was
// to be had there. Read of the acts' requirements, never of their words: a requirement that names only the one who
// acts, or nothing (the hour), and not where anyone is, holds or fails the same wherever the act is offered.
// sleep: what lifts it is a night's sleep, weary or waiting for the light, so a bed leads (OR-7537, OR-10378), or, for
// the light, the wait for it; else nothing the company can do.
interface Due { watch: number; coin?: number }
export interface AimWait { said: string; sleep?: true }
export class AimWaits {
  static readonly slept = 'Your aim waits until you have slept.';
  static readonly light = 'Your aim waits for the light.';
  static readonly now = 'Your aim waits: nothing that would further it can be done now.';
  // Read of the acts that could be done but for that: one done only at a place it names, where it could not be done now
  // for some other want (the house's keeper has no coin to pay with), is none of them.
  static of(campaign: CampaignView, def: Objective | undefined = Undertakings.followed(campaign)): AimWait | undefined {
    if (!def) { return undefined; }
    const ids = AimAdvances.schemas(campaign, def), acts = campaign.module.actions.filter(a => ids.has(a.id));
    if (!acts.length || acts.length !== ids.size) { return undefined; }
    const actor = campaign.playerActor ?? 'party', bars: string[][] = [];
    for (const act of acts) {
      const bar = this.bars(campaign, act, actor), at = this.place(act);
      if (bar.length) { bars.push(bar); }
      else if (at === undefined || AimLeads.offered(campaign, at, new Set([act.id])).length) { return undefined; }
    }
    // Weary bars one of them: sleep lifts it (a bed leads); else, the hour alone bars one, the light; else said
    // plainly, where nothing else keeps one of them from being done (AimAside.frontier says who is away).
    if (bars.some(b => b.includes('weary'))) { return { said: this.slept, sleep: true }; }
    if (bars.some(b => b.every(x => x === 'dark'))) { return { said: this.light, sleep: true }; }
    return bars.length === acts.length ? { said: this.now } : undefined;
  }
  // Where what would further the aim can be done now, each act of it done only at a place it names, and not at the
  // place the aim names (OR-10378: "hire on at the store, or split wood at the house"; the store takes no one on after
  // dark, and the gold had led there from the green and back out of it all evening, the wood at the house unsplit):
  // those places; none where one of its acts is done anywhere, or the aim's own place will do.
  static elsewhere(campaign: CampaignView, def: Objective, named: ReadonlySet<string>): string[] {
    const kept = this.places(campaign, def);
    if (kept.length < 2 || !kept.some(x => named.has(x.at))) { return []; }
    const able = kept.filter(x => !this.bars(campaign, x.act, campaign.playerActor ?? 'party').length
      && AimLeads.offered(campaign, x.at, new Set([x.act.id])).length > 0).map(x => x.at);
    return able.some(at => named.has(at)) ? [] : able;
  }
  // The acts that would further the aim, each with the one place it is done at; none where any is done anywhere.
  private static places(campaign: CampaignView, def: Objective): { act: Operator; at: string }[] {
    const ids = AimAdvances.schemas(campaign, def), acts = campaign.module.actions.filter(a => ids.has(a.id));
    const placed = acts.flatMap(act => { const at = this.place(act); return at === undefined ? [] : [{ act, at }]; });
    return placed.length === acts.length && acts.length === ids.size ? placed : [];
  }
  // The place an act wants the one who does it at, by name.
  private static place(act: Operator): string | undefined {
    const [who, ...rest] = (act.parameters ?? []).map(p => p.name);
    return this.conjuncts(act.requires).flatMap(p => p.kind === 'call' && p.name === 'at' && p.args[0] === who
      && !rest.includes(p.args[1]!) && !p.args[1]!.startsWith('?') ? [p.args[1]!] : [])[0];
  }
  // Whoever an act done here for the aim wants here, and who is not: seen to be gone, never where they are.
  static away(campaign: CampaignView, def: Objective, here: string): string | undefined {
    return this.places(campaign, def).filter(x => x.at === here).flatMap(({ act }) => this.conjuncts(act.requires))
      .flatMap(p => p.kind === 'call' && p.name === 'at' && p.args[1] === here ? [p.args[0]!] : [])
      .find(id => EntityIndex.of(campaign.module.entities).byId.has(id) && CompanyRecall.where(campaign, id) !== here);
  }
  // The aim waiting: the bed, or the wait for the light, gold, said with why; else what stands said, and nothing
  // toward the aim's place led, since nothing is to be had there now (Holgar's salt-house, four times).
  static led(campaign: CampaignView, at: { acts: Promoted[]; cands: Candidate[] }):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    const wait = this.of(campaign);
    if (!wait) { return undefined; }
    const off = at.acts.filter(a => !a.continues && !Promotion.continuing.includes(a.why));
    const open = wait.sleep ? at.cands.filter(c => !c.barred && !c.held) : [];
    const bed = open.find(c => c.whys.includes('night'))
      ?? (wait.said === this.light ? open.find(c => c.does === 'wait_for_light') : undefined);
    if (!bed) { return { acts: off, continuance: { kind: 'frontier', said: wait.said, need: true } }; }
    const rest = off.filter(a => a.choice !== bed.choice);
    return { acts: Promotion.continued([Promotion.gild(bed), ...rest].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: bed.choice, said: wait.said, need: true } };
  }
  // Weary, a bed to be had (OR-7537; the review of 9 December: a blocking bodily need outranks an aim whose acts are
  // still possible but unwise now): where the aim's step is a way on (a way gone by, a journey set out on: the debt's
  // expedition from Finnan's, the shrine's pallet passed over), the bed leads, gold, said; an act done here for the aim
  // (a word, a thing tried) is no setting out, and stands. Weariness alone is the body's must: a company ready to
  // spend a development is led as ever, for that wants no sleep.
  static readonly rest = 'You are weary: rest before you go on.';
  // Where weariness bars every act the aim wants, its wait says so instead (led: until you have slept).
  static rested(campaign: CampaignView, screen: Pick<Screen, 'expedition'>, at: { acts: Promoted[]; cands: Candidate[] }):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    if (!screen.expedition.weary || this.of(campaign)?.sleep) { return undefined; }
    const bed = at.cands.find(c => !c.barred && !c.held && c.whys.includes('night'));
    const gold = at.acts.find(a => a.continues), step = gold && at.cands.find(c => c.choice === gold.choice);
    if (!bed || (step && !['way', 'travel', 'step'].includes(step.kind)) || gold?.choice === bed.choice) {
      return undefined;
    }
    const rest = at.acts.filter(a => a.choice !== bed.choice && !a.continues && !Promotion.continuing.includes(a.why));
    return { acts: Promotion.continued([Promotion.gild(bed), ...rest].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: bed.choice, said: this.rest, need: true } };
  }
  // What bars an act wherever it is done: a requirement on the one who acts alone, or on nothing, that fails now; only
  // one that something must not be (not weary, not dark), never one that must come about, which going there and
  // waiting may bring (the cellar watched after dark is gone to by day, and waited in).
  private static bars(campaign: CampaignView, act: Operator, actor: string): string[] {
    const who = act.parameters?.[0]?.name, own = this.done(act);
    return this.conjuncts(act.requires).flatMap(p => {
      const call = p.kind === 'not' ? p.value : undefined;
      if (call?.kind !== 'call' || call.name === 'at' || own.has(call.name) || !call.args.every(a => a === who)) {
        return [];
      }
      const grounded = ModuleWriter.call(call.name, ...call.args.map(() => actor));
      return Knowing.ownState(campaign, grounded) ? [call.name] : [];
    });
  }
  // What an act makes so of itself: a guard against doing it again (asked once: lead_led), which done means the act is
  // spent, not waited for; the lead asked on the green had read as waiting, and nothing led to the map (CI, 7 Dec).
  private static done(act: Operator): Set<string> {
    return new Set([...act.success, ...act.failure].flatMap(c => c.kind === 'assert' ? [c.call.name] : []));
  }
  private static conjuncts(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
  // What an aim that ends on a day wants by then, read of the rules that end it (OR-10378): "Keep 100 coin for your
  // house's creditor. His man comes on the fifth day" is met by no act, only by the day (watch(clock) >= 576) and the
  // coin in the purse then (quantity(party, gold) >= 100). The page had said that what it waits on was still to be
  // found, at every place, for the whole of an heir's first days.
  // The first day a rule ends the aim by, and the coin any that does so asks for; none where anything else would end it
  // (the sea-gate to be mended before the spring tide: the tide is no day to wait for).
  private static due(campaign: CampaignView, def: Objective): Due | undefined {
    return CampaignReading.derived(campaign, 'aim due', [def], () => {
      const ends = this.conjuncts(def.when).flatMap(p => p.kind === 'not' && p.value.kind === 'call' ? [p.value] : []);
      const by = ends.map(c => CompanySenses.making(campaign.module, c));
      if (!by.length || by.some(rules => !rules?.every(r => this.least(r.when, 'watch', 'clock').length))) { return undefined; }
      const rules = by.flatMap(r => r ?? []);
      const [watch] = rules.flatMap(r => this.least(r.when, 'watch', 'clock')).toSorted((x, y) => x - y);
      const [coin] = rules.flatMap(r => this.least(r.when, 'quantity', 'gold')).toSorted((x, y) => y - x);
      return watch === undefined ? undefined : { watch, ...coin === undefined ? {} : { coin } };
    });
  }
  // Whether the aim waits for a day at all: with no place its words or its rules name, no room is explored for it.
  static dated(campaign: CampaignView, def: Objective): boolean { return !!this.due(campaign, def); }
  // The numbers a condition wants a measure of its last argument to come to, under its ands.
  private static least(p: Predicate, name: string, last: string): number[] {
    if (p.kind === 'and') { return [...this.least(p.left, name, last), ...this.least(p.right, name, last)]; }
    return p.kind === 'compare' && p.operator === '>=' && p.left.kind === 'call' && p.left.name === name
      && p.left.args.at(-1) === last && p.right.kind === 'number' ? [p.right.value] : [];
  }
  // Whether the coin it wants by its day is not in the purse yet: what raises coin is its step (AimAdvances).
  static short(campaign: CampaignView, def: Objective): boolean {
    const coin = this.due(campaign, def)?.coin;
    return coin !== undefined && this.purse(campaign) < coin;
  }
  // What stands, said: how long until its day, and the coin it wants then.
  static dueSaid(campaign: CampaignView, def: Objective): string | undefined {
    const due = this.due(campaign, def);
    if (!due || due.watch <= campaign.elapsed) { return undefined; }
    const when = Undertakings.until(campaign, due.watch), have = this.purse(campaign);
    return due.coin === undefined ? `Your aim waits for its day, ${when}.`
      : have < due.coin ? `Your aim wants ${due.coin} coin ${when}. You have ${have}.`
        : `Your aim waits for its day, ${when}. You have the ${due.coin} coin it wants.`;
  }
  private static purse(campaign: CampaignView): number {
    return Knowing.coin(campaign, campaign.playerActor ?? 'party') ?? 0;
  }
}
