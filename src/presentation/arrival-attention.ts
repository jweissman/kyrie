// Layer: the generic player (presentation). Knows no setting; reads the frame's rows and the projection (Knowing).
import type { CampaignView } from '../campaign-view';
import { EntityIndex } from 'kyr-lang';
import { PlayerFrame, type FrameRow } from './player-frame';
import { AimLeads } from './aim-leads';
import { Companions, Demands } from '../process';
import { Deals } from './deals';
import { CompanyRecall } from './company-recall';
import { Knowing } from './knowing';
import { GlanceLines } from './glance-lines';
import { AttentionReads } from './attention-reads';
import { CampaignReading } from './campaign-reading';
import { PlayerRevision } from './player-revision';
import { PlayerView } from './player-view';

// Why the player is needed where a journey's leg has come, or why not: one engine-owned reading of attention (the fifth
// review, 25 November: "a leg without a frame needs an engine-owned account of attention"; platform-separation.md's
// immediate queue, step 2). Travel had built the whole page (ScreenModel and the narrator's leaf) on every leg where
// something was said, to read from the glance whether anything there asked the player: two definitions of "the player
// is needed". There is one now, read from the frame's rows and the projection (asks): Travel stops by it, and the
// glance carries it (Glance.asks). test/small/arrival-attention holds it to the verdict the glance's offers would
// give (the old oracle, the screen and leaf built whole) over a matrix of arrivals.
export type AttentionReason =
  // What the leg itself came to, the player's whatever else: a fight fought, a way that did not let the company by, a
  // hurt, someone here who would fight it and does not let it be, night come on, weariness, hunger.
  | 'set-upon' | 'barred' | 'hurt' | 'hostile' | 'dark' | 'weary' | 'hungry'
  // What is said to the company where it comes, or going on there and newly seen: the player's only where something
  // here asks (below); else told with the leg as passed.
  | 'said' | 'staged'
  // A story begun by what is said there: an aim held from then on, the player's to take up or go by (StoryBegun).
  | 'story'
  // Heard or met, and asking nothing: a word from whoever goes with the company, a trouble somebody calls across to it
  // (kept in the Notes, and offered where the journey ends: OR-11113), something staged seen before, a
  // creature that lets the company be (tolerates it, or a beast at home with no temper to meet a company with).
  | 'aside' | 'seen' | 'tolerated'
  // What here asks of the player (the glance's material aspects and its noticed reasons): a danger with something to
  // do about it besides the fight (a toll, a talk round), a warning, an answer owed, the aim followed's own act, a
  // payoff (spoils, a sale, a lesson), someone who would join, a marvel, a sign, a thing not yet looked at.
  | 'threat' | 'warning' | 'answer' | 'aim' | 'payoff' | 'companion' | 'wonder' | 'sign' | 'unlooked';
// requiresDecision: whether the journey stops here. stop: in the words the page shows under where it stopped; passed:
// what came on the leg and asked nothing, in the words a stop would have said. by: the rule whose words the stop is, as
// the line told of them names it (ExchangeLine.source).
export interface Attention { requiresDecision: boolean; reasons: AttentionReason[]; stop?: string; by?: string;
  passed?: string }

// What the attention reads of the rows: the frame's whole, or the rows of the schemas its reasons read
// (AttentionReads); what each is done to (PlayerFrame.bound), and each by its command, the first (PlayerFrame.row).
interface Rows { readonly rows: readonly FrameRow[]; bound: Map<string, string[]>; byId: Map<string, FrameRow> }

export class ArrivalAttention {
  // What where the company stands asks of the player, read from the rows and what the company knows and perceives,
  // never from the page. Worked out once a revision. Where the revision is not worked out yet (a journey's leg), of
  // the rows of the schemas its reasons read alone (OR-5412), grounded through the line the whole frame's are, so that
  // a frame asked after shares them; the whole where a sign, a marvel or someone to fight is here.
  static asks(campaign: CampaignView): AttentionReason[] {
    if (!PlayerRevision.keeping || CampaignReading.held(campaign)) { return this.whole(campaign); }
    return CampaignReading.derived(campaign, 'arrival attention', [], () => {
      const reasons = this.indexed(campaign);
      if (ArrivalAttention.checking) { ArrivalAttention.check(campaign, reasons); }
      return reasons;
    });
  }
  // The oracle (a spec's): every verdict of the reasons' rows held to the whole frame's, and any difference kept here.
  static checking = false;
  static readonly checked = { asked: 0, differ: [] as string[] };
  private static check(campaign: CampaignView, reasons: AttentionReason[]) {
    this.checked.asked++;
    const whole = this.whole(campaign);
    if (whole.join() !== reasons.join()) { this.checked.differ.push(`${whole.join()} != ${reasons.join()}`); }
  }
  private static whole(campaign: CampaignView): AttentionReason[] {
    const frame = PlayerFrame.of(campaign);
    return frame.reading('arrival attention', () => this.asked(campaign, this.read(frame.rows, frame.bound()),
      () => this.signs(campaign, frame)));
  }
  private static indexed(campaign: CampaignView): AttentionReason[] {
    const signs = AttentionReads.signs(campaign);
    let schemas = AttentionReads.schemas(campaign, signs), rows = this.some(campaign, schemas);
    // Someone here who could be fought: and what is done to them.
    const more = campaign.operators.families.on(campaign, Demands.threats(campaign, rows.map(r => r.action)));
    if ([...more].some(s => !schemas.has(s))) {
      schemas = new Set([...schemas, ...more]); rows = this.some(campaign, schemas);
    }
    return this.asked(campaign, this.read(rows), () => signs);
  }
  // The rows of these schemas as the frame has them; with an ask, what its informants speak, which words it.
  private static some(campaign: CampaignView, schemas: Set<string>): readonly FrameRow[] {
    const informants = schemas.has('ask')
      ? (campaign.offeredOf(new Set(['ask'])) ?? []).map(o => o.bindings?.informant ?? '') : [];
    return PlayerView.some(campaign, campaign.operators.families.worded(schemas, informants));
  }
  // The rows given, read as the frame reads its own (PlayerFrame.bound, row).
  private static read(rows: readonly FrameRow[], bound?: Map<string, string[]>): Rows {
    return { rows, bound: bound ?? new Map(rows.map(r => [r.choice.id, Object.entries(r.action.bindings ?? {})
      .filter(([k]) => !PlayerFrame.doer.includes(k)).map(([, v]) => v)])),
    byId: new Map([...rows].reverse().map(r => [r.choice.id, r])) };
  }
  private static asked(campaign: CampaignView, frame: Rows, signs: () => string[]): AttentionReason[] {
    const rows = frame.rows, on = ArrivalAttention.on.bind(ArrivalAttention, frame);
    const bound = new Set([...frame.bound.values()].flat());
    const threats = Demands.threats(campaign, rows.map(r => r.action)).filter(g => on(g).length > 0);
    const reasons: [AttentionReason, boolean][] = [
      ['threat', threats.length > 0],
      // One of them warning the company off where it stands, and something to be done toward them besides the fight.
      ['warning', threats.some(g => Knowing.warns(campaign, g))],
      // A question just put to the company, and its answer offered (Topic … answering: Operator.answers).
      ['answer', rows.some(r => !!r.action.answers)],
      ['aim', this.aimed(campaign, frame)],
      ['payoff', rows.some(r => this.payoff(campaign, r, frame))],
      ['companion', this.joins(campaign, frame)],
      ['wonder', [...Knowing.marvels(campaign, bound)].some(id => on(id).some(r => r.action.schema !== 'look_closely'))],
      ['sign', signs().some(id => id ? on(id).length > 0 : rows.some(r => r.action.searchPlace))],
      ['unlooked', this.unlooked(campaign, frame)]];
    return reasons.filter(([, holds]) => holds).map(([reason]) => reason);
  }
  // The rows done to someone or something, but the fight with it (the fight is danger's: Travel stops for it) and the
  // ways: those that bind it, are spoken by it, or change its standing (a toll paid at the bar the keepers hold).
  private static on(frame: Rows, id: string): FrameRow[] {
    const bound = frame.bound;
    return frame.rows.filter(r => !/^(attack|go)\(/.test(r.choice.id) && (r.action.speaker === id
      || (bound.get(r.choice.id) ?? []).includes(id)
      || (r.action.success ?? []).some(c => (c.call?.args ?? []).includes(id))));
  }
  // The aim followed's own act here, not done here yet (AimLeads.advances: what brings about what it waits on). A way
  // on to where the aim is to be is no act here: the last street before an inn had asked to be stopped in, for its
  // door.
  private static aimed(campaign: CampaignView, frame: Rows): boolean {
    const here = Knowing.here(campaign) ?? '', recall = CompanyRecall.of(campaign);
    return [...AimLeads.advances(campaign, frame.rows)].some(c => !c.startsWith('go(') && !!frame.byId.get(c)
      && !recall.did(here, c));
  }
  // A treasure lying here to take up, not someone's; something of the company's to sell; a lesson to be had.
  private static payoff(campaign: CampaignView, r: FrameRow, frame: Rows): boolean {
    const schema = r.action.schema ?? r.action.id;
    if (['train_member', 'learn_spell'].includes(schema)) { return true; }
    if (Deals.is(Knowing.worn.bind(Knowing, campaign), schema, frame.bound.get(r.choice.id)?.[0])) { return true; }
    const item = /^(take_item|take_out)\(/.test(r.choice.id) ? frame.bound.get(r.choice.id)?.[0]
      : schema === 'change_thing' ? r.action.bindings?.thing : undefined;
    return !!item && Knowing.spoils(campaign, item);
  }
  // Someone here who would join the company: asked along (recruit), or asked what would have them willing.
  private static joins(campaign: CampaignView, frame: Rows): boolean {
    const possible = Companions.possible(campaign), alone = campaign.readout.partyIds.length <= 1;
    return frame.rows.some(r => {
      const schema = r.action.schema ?? r.action.id, who = r.action.speaker ?? frame.bound.get(r.choice.id)?.[0];
      return (schema === 'recruit' && (alone || (!!who && possible.has(who)))) || (!!r.action.speaker
        && possible.has(r.action.speaker) && (r.action.success ?? []).some(c => c.kind === 'assert'
          && c.call?.name === 'willing'));
    });
  }
  // The signs perceived here and not seen before, by whom or what they are of ('' for the place's own). What is
  // perceived is worked out only where the module has a sign to perceive.
  private static signs(campaign: CampaignView, frame: PlayerFrame): string[] {
    const defs = GlanceLines.defs(campaign.module), recall = CompanyRecall.of(campaign);
    if (![...defs.values()].some(d => d.aspect === 'sign')) { return []; }
    const knowing = frame.knowing, there = new Set(knowing.inView);
    return knowing.perceived.observations.flatMap(o => {
      const def = defs.get(o.id.split('@')[0]!);
      return def?.aspect === 'sign' && !recall.saw(o.id) ? [GlanceLines.whose(def, o.id, there) ?? ''] : [];
    });
  }
  // A mechanism or a door here not yet looked at closely.
  private static unlooked(campaign: CampaignView, frame: Rows): boolean {
    const here = Knowing.here(campaign) ?? '', recall = CompanyRecall.of(campaign);
    const byId = EntityIndex.of(campaign.module.entities).byId;
    return frame.rows.some(r => r.action.schema === 'look_closely' && !recall.did(here, r.choice.id)
      && (frame.bound.get(r.choice.id) ?? []).some(t => ['mechanism', 'door'].includes(byId.get(t)?.type ?? '')));
  }
}
