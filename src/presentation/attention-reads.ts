// Layer: the generic player (presentation). Knows no setting; reads the module's schemas and what is perceived.
import { ModuleLine } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import type { Module, Operator } from 'kyr-lang';
import { Acts } from '../process';
import { AimLeads } from './aim-leads';
import { AskedAbout } from './asked-about';
import { CompanyRecall } from './company-recall';
import { Deals } from './deals';
import { GlanceLines } from './glance-lines';
import { Knowing } from './knowing';
import { Presence } from './presence';

// What the attention where a leg comes reads of the acts on offer, reason by reason (OR-5412): the schemas whose rows
// each reason's test can hold of, so that a leg grounds and words those alone, not every act the company could take.
// Each reason's family is a superset of the schemas any row its test holds of can come from, so that the verdict read
// from their rows is the whole frame's (the rows of a schema are the frame's own: PlayerView.some):
// - threat and warning: attack's, and the rows done to whoever could be fought (Operators.families: SchemaFamilies.on);
// - answer: a schema answering a question; payoff: the sale, the lesson, the thing taken; companion: recruit, and a
//   word that makes its speaker willing; unlooked: look_closely (fixed);
// - aim: what the aim followed waits on (AimLeads.schemas: its semantic dependency);
// - wonder: the rows done to any marvel; sign: those done to whoever or whatever a sign perceived and not seen before
//   is of (or, of the place's own, a search of it).
// An ask is worded by every act its informant speaks (SchemaFamilies.worded). Held to the whole frame's verdict by
// test/small/arrival-attention's matrix and the golden walk's (ArrivalAttention.checking).
export class AttentionReads {
  private static readonly fixing = new WeakMap<Module, ReadonlySet<string>>();
  private static readonly payoffs = [...Deals.schemas, 'train_member', 'learn_spell', 'take_item', 'take_out'];
  // The schemas to ground for the attention here, but for whoever could be fought (on, once attack's rows are in).
  static schemas(campaign: CampaignView, signs: readonly string[]): Set<string> {
    const families = campaign.operators.families, marvels = families.marvels(campaign);
    const want = new Set([...this.fixed(campaign.module), ...AimLeads.schemas(campaign),
      ...families.on(campaign, [...marvels, ...signs, ...Knowing.coinLying(campaign)])]);
    if (signs.includes('')) { for (const s of families.searching) { want.add(s); } }
    return want;
  }
  // What the attention reads of every act of the module, worked out while the player reads (the host's idle: the
  // take-up's slot, EngineTakeUp; the runner's idle): what is fixed by the schemas' shape, the acts that teach
  // (Acts.teaching), the families' typing, searching and what names the world's marvels. Each is kept by module
  // and carried to one joined from it, so that the first telling leg of a life, or after a join, reads them kept.
  static ready(campaign: CampaignView): void {
    const families = campaign.operators.families;
    this.fixed(campaign.module); Acts.teaching(campaign.module); families.ready(families.marvels(campaign));
    AskedAbout.ready(campaign.module);
  }
  // The signs perceived here and not seen before, by whom or what they are of ('' for the place's own), as the whole
  // perception has them (ArrivalAttention.signs), from what is sensed and what is in view alone.
  static signs(campaign: CampaignView): string[] {
    const defs = GlanceLines.defs(campaign.module);
    if (![...defs.values()].some(d => d.aspect === 'sign')) { return []; }
    const recall = CompanyRecall.of(campaign);
    const fresh = Presence.sensed(Presence.stand(campaign, campaign.playerActor!)).filter(o => defs.get(o.id.split('@')[0]!)?.aspect === 'sign'
      && !recall.saw(o.id));
    if (!fresh.length) { return []; }
    const there = Presence.viewed(campaign, fresh.flatMap(o => GlanceLines.whom(defs.get(o.id.split('@')[0]!), o.id)));
    return fresh.map(o => GlanceLines.whose(defs.get(o.id.split('@')[0]!), o.id, there) ?? '');
  }
  // Fixed by the schema's own shape: whoever could be fought (attack), an answer owed (Topic … answering), a payoff (a
  // sale, a lesson, a thing taken up), someone who would join (recruit, or a word that makes them willing), a thing
  // not yet looked at (look_closely).
  private static fixed(module: Module): ReadonlySet<string> {
    let kept = this.fixing.get(module);
    if (!kept) {
      // Of a module joined from one whose are found, those with what the join brought (ModuleLine).
      const near = ModuleLine.nearest(module, m => this.fixing.get(m));
      const added = near && ModuleLine.brought(near.from.actions, module.actions);
      kept = new Set([...near && added ? near.was : [], ...(near && added ? added : module.actions)
        .filter(a => a.id === 'attack' || a.id === 'recruit' || a.id === 'look_closely' || a.answers
          || this.payoffs.includes(a.id) || (a.speaker && this.willing(a))).map(a => a.id)]);
      this.fixing.set(module, kept);
    }
    return kept;
  }
  private static willing(a: Operator): boolean {
    return (a.success ?? []).some(c => c.kind === 'assert' && c.call?.name === 'willing');
  }
}
