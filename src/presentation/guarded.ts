import type { CampaignView } from '../campaign-view';
import { DeclaredReads, type Operator, ModuleWriter } from 'kyr-lang';
import { DangerSense } from './danger-sense';
import { Knowing } from './knowing';
import { Nearby } from '../campaign/nearby';

// What stands between the company and where its aim goes, met there already: a keeper that warned it off, still at
// its post, that the company reckons beyond it (DangerSense: grave or deadly). The World agent's walk of the first
// quarter hour (iscoed, the debt, a warrior): at the sealed vault the keeper warned; the company drew back to the
// undercroft; and the aim's gold led straight back down the stair, and back, and back, never saying the keeper stood
// between. Now the way back in is no step of the aim's (AimContinuity), and the need says why, as a barred way's does
// (Threshold): in the vault itself, engaged, the answer to the keeper is what is offered, the attack among it.
export class Guarded {
  // The keeper beyond a way, by name, where the company has been there, it warns, and it is beyond the company.
  static beyond(campaign: CampaignView, place: string): string | undefined {
    const keeper = Guarded.keeper(campaign, place);
    return keeper && Guarded.named(campaign, keeper);
  }
  // The keeper itself, by id (see beyond).
  static keeper(campaign: CampaignView, place: string): string | undefined {
    const w = campaign.world, party = campaign.playerActor;
    if (!party || !w.test(ModuleWriter.call('been', party, place))) { return undefined; }
    // warning is the inhabitants' relation: a world without them has no keepers (DeclaredReads.optional).
    const there = Nearby.standing(w, place);
    const keepers = [...new Set(DeclaredReads.optional(w, 'warning').map(r => r.args[0]!))]
      .filter(g => there.has(g) && w.one('at', g) === place && w.test(ModuleWriter.call('able', g)));
    // Only where nothing but a fight answers it: one the author gave another answer (the man with the black candle,
    // talked round or his candle put out by the rite) is still the aim's way in, to be answered there (OR-163).
    return keepers.find(g => !Guarded.answered(campaign, g) && DangerSense.beyond(campaign, g))
      ?? Guarded.felling(campaign, place);
  }
  // By its name alone ("the keeper of the vault"), not the role said after it.
  static named(campaign: CampaignView, keeper: string): string {
    return (campaign.module.entities.find(e => e.id === keeper)?.name ?? keeper).split(', ')[0]!;
  }
  // Or any band met there whose fights would fell the one who plays as the company stands (OR-412): the page leads
  // into none, and the aim's way back in to it had been led again at once, the weir route's buck rat to and fro.
  private static felling(campaign: CampaignView, place: string): string | undefined {
    return Guarded.bands(campaign, place).find(g => !!DangerSense.reckon(campaign, g)?.mortal);
  }
  // The bands standing able at a place, none of the company's own, nor peaceable: where each is asked only of those
  // standing there (Nearby.standing; every band of the world had been asked after for every place weighed, some 440
  // questions a still turn of the golden walk: OR-8596).
  static bands(campaign: CampaignView, place: string): string[] {
    const w = campaign.world, ours = new Set([campaign.playerActor, ...campaign.readout.partyIds]);
    const there = Nearby.standing(w, place);
    return Object.keys(campaign.readout.inhabitants).filter(g => !ours.has(g) && there.has(g) && w.one('at', g) === place
      && w.test(ModuleWriter.call('able', g)) && !(w.relates('peaceable') && w.test(ModuleWriter.call('peaceable', g))));
  }
  // Whether a room's dwellers the company reckons could end it, as it would meet them there (DangerSense.there): the
  // page leads into none (Marks.dreaded at the door; OR-412, OR-2092), so none is the rest of a site still to be gone
  // to (Glance.onward). From the barrow's forecourt the way back in had led toward the south recess, whose robbers'
  // captain held it at the cross-chamber, and from there the way out led back to the forecourt (OR-2430).
  static dreaded(campaign: CampaignView, place: string): boolean {
    return Guarded.bands(campaign, place).some(g => Guarded.asks(DangerSense.there(campaign, g)));
  }
  // As dreaded, of those there who would fall on the company: not a band that lets it be (tolerates it: the hobs
  // parleyed with at the hold's mouth, whose cavern is the way on to the bell and the captives).
  static hostile(campaign: CampaignView, place: string): boolean {
    return Guarded.bands(campaign, place).some(g => !Knowing.tolerates(campaign, g)
      && Guarded.asks(DangerSense.there(campaign, g)));
  }
  // Whether any there would fall on the company, however the fight would go: dwellers not peaceable that do not let
  // it be (the goblins at the adit's crossing, a fight that should be won). What the aim's lead weighs before an act
  // done in place there (AimLeading.weighed).
  static fallOn(campaign: CampaignView, place: string): boolean {
    return Guarded.bands(campaign, place).some(g => !Knowing.tolerates(campaign, g));
  }
  // The first band there that would fall on the company in a fight it could lose or that could end the one who plays
  // (as hostile; a door's dreaded mark), by id: no room to carry one of the company down into (AimCare.past, OR-10022).
  static dreading(campaign: CampaignView, place: string): string | undefined {
    return Guarded.bands(campaign, place).find(g => !Knowing.tolerates(campaign, g)
      && Guarded.asks(DangerSense.there(campaign, g)));
  }
  // A fight asked before it is begun, as Marks.asks reads one at a way's door: one that could be lost, or end the one
  // who plays.
  private static asks(r: { danger: string; mortal?: boolean } | undefined): boolean {
    return !!r && (DangerSense.grave.has(r.danger as never) || !!r.mortal);
  }
  // Whether an act of the author's names it, in what it asks or does (as Engaged knows an act that answers a threat),
  // and the company knows what that act asks it to know: the keeper of the vault's rite of the door, read in the book
  // of the dead, is no answer to one who has not read it (it had made the keeper answered for every company, and the
  // way back in to it the aim's again: the gold walk to and fro between the vault and the undercroft).
  private static answered(campaign: CampaignView, g: string): boolean {
    return [...campaign.schemaList, ...campaign.module.actions].some(o => Guarded.words(o).includes(`"${g}"`)
      && Guarded.knowing(campaign, o.requires));
  }
  // What an act asks and does, as words to find a name in: written once for each act (every act of the world had been
  // written out again for every keeper asked of, each glance).
  private static readonly written = new WeakMap<Operator, string>();
  private static words(o: Operator): string {
    let words = this.written.get(o);
    if (words === undefined) { words = JSON.stringify([o.requires, o.success, o.failure]); this.written.set(o, words); }
    return words;
  }
  private static knowing(campaign: CampaignView, requires: unknown): boolean {
    const party = campaign.playerActor ?? 'party';
    return Guarded.asked(requires).every(f => campaign.world.test(ModuleWriter.call('knows', party, f)));
  }
  // The facts a condition asks to be known, by name (not what it asks not to be known).
  private static asked(p: unknown): string[] {
    if (!p || typeof p !== 'object' || (p as { kind?: string }).kind === 'not') { return []; }
    const n = p as { kind?: string; name?: string; args?: string[] };
    const own = n.kind === 'call' && n.name === 'knows' && n.args?.[1] && !n.args[1].startsWith('?') ? [n.args[1]] : [];
    return [...own, ...Object.values(p).flatMap(v => Guarded.asked(v))];
  }
  // Said as a need, of the way: "The stair under the lettered flag: the keeper of the vault is beyond it, and beyond
  // the company as it is; more hands, or more seasoning, first."
  // A band said as many ("the goblins are beyond it": impatient-presser-v3-1, P79 had "the goblins is").
  static said(way: string, keeper: string, many = false): string {
    return `${Guarded.upper(way)}: ${keeper} ${many ? 'are' : 'is'} beyond it, and beyond the company as it is; ${Guarded.tail}`;
  }
  // Whether the keeper so named is a band of more than one (its members as the world counts them).
  static many(campaign: CampaignView, keeper: string): boolean {
    const ids = Object.keys(campaign.readout.inhabitants).filter(g => Guarded.named(campaign, g) === keeper);
    return ids.some(g => (campaign.readout.inhabitants[g]?.length ?? 0) > 1);
  }
  private static readonly tail = 'more hands, or more seasoning, first.';
  private static upper(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
}
