import type { CampaignView } from '../campaign-view';
import { type Call, type Objective, type Operator, type Predicate, ModuleWriter } from 'kyr-lang';
import { AimAdvances } from './aim-advances';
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
// weary: what lifts it is sleep, so a bed leads (OR-7537); else the light, or nothing the company can do.
export interface AimWait { said: string; weary?: true }
export class AimWaits {
  static readonly slept = 'Your aim waits until you have slept.';
  static readonly light = 'Your aim waits for the light.';
  static readonly now = 'Your aim waits: nothing that would further it can be done now.';
  static of(campaign: CampaignView, def: Objective | undefined = Undertakings.followed(campaign)): AimWait | undefined {
    if (!def) { return undefined; }
    const ids = AimAdvances.schemas(campaign, def), acts = campaign.module.actions.filter(a => ids.has(a.id));
    if (!acts.length || acts.length !== ids.size) { return undefined; }
    const actor = campaign.playerActor ?? 'party', bars: Call[] = [];
    for (const act of acts) {
      const bar = this.bar(campaign, act, actor);
      if (!bar) { return undefined; }
      bars.push(bar);
    }
    // Weary bars one of them: sleep lifts it (a bed leads); else, all of them dark, the light; else said plainly.
    if (bars.some(b => b.name === 'weary')) { return { said: this.slept, weary: true }; }
    return { said: bars.every(b => b.name === 'dark') ? this.light : this.now };
  }
  // The aim waiting: the bed, weary, gold, said with why; else what stands said, and nothing toward the aim's place
  // led, since nothing is to be had there now (Holgar's salt-house, four times).
  static led(campaign: CampaignView, at: { acts: Promoted[]; cands: Candidate[] }):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    const wait = this.of(campaign);
    if (!wait) { return undefined; }
    const off = at.acts.filter(a => !a.continues && !Promotion.continuing.includes(a.why));
    const bed = wait.weary ? at.cands.find(c => !c.barred && !c.held && c.whys.includes('night')) : undefined;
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
    if (!screen.expedition.weary || this.of(campaign)?.weary) { return undefined; }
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
  private static bar(campaign: CampaignView, act: Operator, actor: string): Call | undefined {
    const who = act.parameters?.[0]?.name, own = this.done(act);
    return this.conjuncts(act.requires).flatMap(p => {
      const call = p.kind === 'not' ? p.value : undefined;
      if (call?.kind !== 'call' || call.name === 'at' || own.has(call.name) || !call.args.every(a => a === who)) {
        return [];
      }
      const grounded = ModuleWriter.call(call.name, ...call.args.map(() => actor));
      return Knowing.ownState(campaign, grounded) ? [grounded] : [];
    })[0];
  }
  // What an act makes so of itself: a guard against doing it again (asked once: lead_led), which done means the act is
  // spent, not waited for; the lead asked on the green had read as waiting, and nothing led to the map (CI, 7 Dec).
  private static done(act: Operator): Set<string> {
    return new Set([...act.success, ...act.failure].flatMap(c => c.kind === 'assert' ? [c.call.name] : []));
  }
  private static conjuncts(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
}
