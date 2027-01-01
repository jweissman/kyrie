import { EntityIndex } from 'kyr-lang';
import { AimAdvances } from './aim-advances';
import { AimAnswer, type Answer, type Ended } from './aim-answer';
import { AimAside } from './aim-aside';
import type { AimCase } from './aim-case';
import { AimStride } from './aim-stride';
import { CompanyRecall } from './company-recall';
import type { Promoted } from './glance-types';
import { Guarded } from './guarded';
import { KeptOff } from './kept-off';
import { Undertakings } from './undertakings';

// Whether the row the glance's own reading made gold is the aim's step, each a rule of the aim's order (AimOrder).
// One that is not has its gold taken off, and the case is asked again with none, so that the lead decides.
export class AimGold {
  // Where what the aim waits on lies here to be found or learned (AimLeading.lies), no way out is its step: in the
  // ossuary, the lettered flag's ring to be found there, the way on into the crypt had been gold, and in the crypt
  // nothing, and the way back (OR-168).
  static here(c: AimCase): Answer | undefined { return c.gold && c.back && c.stand.lies ? this.off(c) : undefined; }
  // Its next step across the hex, the map's, which no client draws without one (OR-7280): decided by the lead's step,
  // never by a row the aims pass by (the lead's ruling on OR-8741, 19 December). Nor is a way out toward it gold: the
  // page outside would deny it (OR-10378: out of every shop to the green, and there "you carry no map"). The map comes
  // with a level (Earned, DR-409), by no act here: what stands is said.
  static mapless(c: AimCase): Answer | undefined {
    return c.going && c.stand.across ? AimAnswer.stands(AimAnswer.ungilded(c.acts), AimAside.unmapped) : undefined;
  }
  // The gold as it stands, or the walk it begins (AimStride).
  static step(c: AimCase): Answer | undefined {
    const { gold, screen, stand } = c;
    if (!gold || this.wrong(c)) { return undefined; }
    const walk = AimStride.of(screen, stand.ways,
      { step: gold, cands: c.eligible, grave: AimAnswer.grave, on: c.along, past: true });
    // By another way than the one it was warned off, why (KeptOff).
    const said = c.back ? KeptOff.round(c, c.here, c.lead.next) : undefined;
    if (walk) { return AimAnswer.gold(AimStride.besides(screen, walk, c.acts.filter(a => a !== gold)), walk, said); }
    return { acts: c.acts, continuance: { kind: 'step', witness: gold.choice, ...said ? { said, need: true } : {} } };
  }
  // Gold on what is no step of the aim's: taken off, with what its way comes to said (AimStops).
  static misplaced(c: AimCase): Answer | undefined { return c.gold ? this.off(c, c.stops.of(c.gold)) : undefined; }
  private static off(c: AimCase, ended?: Ended): Answer {
    const acts = this.risks(c, c.gold) ? this.answered(c, c.gold!) : c.acts;
    return { again: { ...c.at, acts: AimAnswer.ungilded(acts, c.gold), ...ended ? { ended } : {} } };
  }
  // First of the four as the gold, a step that risks a fight goes back after what answers the danger here, where that
  // risks nothing the step does not: the little dragons over the hall of doors warned a mage of k7 off, and before the
  // driving off of them she was led to unsay the glyph past them, at which they fell on her and she died (OR-11709).
  // Never after a worse risk (a charge pelted from afar in the haulers' hall, a snare besides, talirawe's warrior dead
  // of it), nor for the way back alone.
  private static answered(c: AimCase, gold: Promoted): Promoted[] {
    const own = this.graver(gold), first = c.acts.filter(a => a !== gold && a.tier < gold.tier && a.why !== 'retreat'
      && this.graver(a).every(kind => own.includes(kind)));
    return [...first, ...c.acts.filter(a => !first.includes(a))];
  }
  private static graver({ marks }: Promoted): string[] {
    return marks.filter(m => !!m.ask || AimAnswer.grave.includes(m.kind)).map(m => m.kind);
  }
  // A way gold by the glance's reading is the step only where it goes on the lead's way, when it goes back to a
  // place already been to (AT-14: from the back-stone the gold had led back to the chamber the lead had come from,
  // and the two pointed at each other) or where another way offered here does go on it (AT-15: from the chamber,
  // the back-stone and the stair down from it known, the gold had gone into a side recess); taken off, the lead
  // decides. Toward a place, or by the author's route or the means, the glance's ways are the lead's; a way toward
  // where what the aim waits on lies hidden, a way into what is not yet seen with nothing else known, and an act done
  // here (the ruts followed, the search), are the glance's to gild, as before.
  // Nor a risk taken at a snare (OR-7768: the pump-room's enchanted object, Orm going first, had been the step), nor
  // a row whose own words risk the one who goes (risks): the gold never carries one, and the lead decides.
  private static wrong(c: AimCase): boolean {
    return !!c.stops.said(c.gold) || c.candidate?.does === 'risk' || this.risks(c, c.gold) || this.astray(c)
      || this.aside(c);
  }
  // A row whose own words ask a fight again before it is joined, one that could be lost or fell the one who goes
  // (Marks.asks): the way down from the back-stone, the halls' foot reckoned hard with the monk who could fall there
  // since the reckoning plays plain blows too (OR-10310), had been gold (GoldBreach's fatal). A drop made safe to go
  // down (the ore pass, looked down first) stays the step; but not one with something in wait below it that the page
  // leads into no fight with (Guarded.hostile), there being no coming back. A fight a company should win is no reason
  // to turn round, the drop's row saying that something waits: refused, the aim had led talirawe's warrior from the
  // ore pass out of the deep and in again. Nor an act that asks first for what it costs for good (AimAnswer.grave: to
  // own to it before the reeve, who "will have to take you for it", OR-11596): led, and said, and the player's to do.
  static risks(c: AimCase, a: Pick<Promoted, 'marks' | 'exit'> | undefined): boolean {
    const has = new Set(a?.marks.map(m => m.kind)), to = a && c.to(a);
    return has.has('grave') || !!a?.marks.some(m => m.kind === 'fight' && (!!m.ask || !!m.kept))
      || (has.has('one-way') && has.has('lurks') && !!to && Guarded.hostile(c.campaign, to));
  }
  // The gold off the lead's way: back to a place been to, or where another way here goes on it.
  private static aside(c: AimCase): boolean {
    if (!c.back || ['route', 'toward', 'means'].includes(c.lead.source)) { return false; }
    return (c.stepping.length > 0 || !!c.back.visited) && !c.stepping.some(x => x.choice === c.gold!.choice)
      && !this.sought(c, c.back.destination.id);
  }
  // A way toward the aim's place gilded by the glance's own reading that is not the first leg of the way the company
  // knows there, where that leg is offered here: the known way's, by the ways themselves (OR-2036, the Atlas census: on
  // the old ride, the stair known by the slope up to the stones, the gold had gone round by the burners' clearing).
  private static astray(c: AimCase): boolean {
    // Only a way gilded as toward the aim's place: never one led for what the step needs (the chandler's, for a light).
    if (c.lead.source !== 'toward' || !c.back || c.gold?.why !== 'toward') { return false; }
    const first = Guarded.step(c.campaign, c.here, id => c.lead.next.includes(id), { able: true });
    return !!first && first !== c.back.destination.id && c.eligible.some(x => !!x.exit && c.to(x) === first);
  }
  // Whether a way goes toward where what the aim waits on lies hidden, is to be learned or is to be come to, which the
  // glance reads and the lead may not (a1's cross under the door-stone, outside the site gone into past it:
  // test/gold-thread; a hold's rooms each to be been in, in the glance's order: test/small/aim-lead's survey).
  // And where one the aim names stands (the rats of a job to clear them, back in their runs: test/small/idle-aim); of
  // the places it names, those not yet been to: from the middle of a bridge, the hall over it the aim, the gold had
  // turned back to its near end, which the aim is told by (OR-13146).
  // Never on to one held by what could end the company, nor toward it: the page there leads back (OR-12558).
  private static sought({ campaign, screen, lead, here }: AimCase, to: string): boolean {
    const { byId } = EntityIndex.of(campaign.module.entities), recall = CompanyRecall.of(campaign);
    const named = (campaign.module.objectives?.find(o => o.id === lead.aim)?.toward ?? [])
      .filter(id => !byId.get(id)?.space || !recall.been(id));
    const waits = Undertakings.waits(campaign), there = new Set([...waits.searched, ...AimAdvances.taughtAt(campaign),
      ...waits.reached, ...named.flatMap(id => CompanyRecall.whereabouts(campaign, screen, id) ?? [])]
      .filter(id => !Guarded.hostile(campaign, id)));
    return there.has(to) || (there.size > 0
      && Guarded.step(campaign, here, id => there.has(id), { able: true }) === to);
  }
}
