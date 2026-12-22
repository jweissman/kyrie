import { CompanySenses } from './company-senses';
import { Guarded } from './guarded';
import { KnownWays } from './known-ways';
import { Knowing } from './knowing';
import { EntityIndex } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import type { Candidate } from './promotion';

// The aim's step while one of the company lies senseless and not dead (OR-6020; the lead's ruling, 2 December). On s0
// the boar put Thea down in the woods of Bearhurst on the road to Skelder Moor; the gold leads no way on while someone
// is down (Promotion.allowed: round 8's bard led on senseless), a rest might kill her (OR-683), and nothing tended her,
// so the frontier said that nothing here bore on the aim while its way was known. Now the care is the aim's interim
// step, and gold: their wounds bound where they lie (care.kyr's bind_wounds, under "Tend …"); bound, a rest here,
// which no longer risks them; else the way to a bed (the first town's, where a shrine's pallet and an inn are), the
// company carrying them as it goes; and with none known, the care said, never that nothing bears on the aim.
// What leads: the candidate made the aim's interim step, gold, and what is said of it; or, with none, only what is said
// (a frontier, with the needs). AimContinuity draws the four from it.
export type Care = { step?: Candidate; said: string };
export class AimCare {
  // Who of the company lies senseless and not dead, and whether their wounds are bound (care.kyr's woundsBound).
  static down(campaign: CampaignView, screen: Pick<Screen, 'party'>): { m: Screen['party'][number]; bound: boolean }[] {
    return screen.party.filter(m => m.hp <= 0 && !m.conditions.includes('slain'))
      .map(m => ({ m, bound: !!m.ref && CompanySenses.bound(campaign, m.ref) }));
  }
  // Whether a rest could still kill one of them: someone down whose wounds are not bound.
  static dying(campaign: CampaignView, screen: Pick<Screen, 'party'>): boolean {
    return this.down(campaign, screen).some(d => !d.bound);
  }
  // bed: the way toward a bed from here (AimContinuity.bed), if one is known.
  static of(campaign: CampaignView, screen: Screen, at: { cands: Candidate[]; bed?: Candidate; past?: string }):
    Care | undefined {
    const down = this.down(campaign, screen);
    if (!down.length) { return undefined; }
    const who = this.names(down.map(d => d.m.name)), is = down.length > 1 ? 'are' : 'is';
    const open = at.cands.filter(c => !c.barred && !c.held);
    const tend = open.find(c => c.kind === 'tend' && down.some(d => !d.bound && c.choice === `mend:${d.m.id}`));
    if (tend) { return { step: tend, said: `${who} ${is} down: the wounds bound before anything else.` }; }
    // A rest that rests: not one with nothing to eat (care.kyr's rest_unfed), which only says that it cannot be had,
    // and had been the gold 28 times running at Lugh's shrine (the repetition census's s0 gold-follower, Wenna bound
    // and the rations gone): then the way to a bed or a healer, where a ration is to be had.
    const rest = down.every(d => d.bound) && open.find(c => (c.kind === 'rest' || c.kind === 'camp')
      && c.does !== 'rest_unfed');
    if (rest) { return { step: rest, said: `${who}: wounds bound. At a rest, ${who} will come round.` }; }
    // Never carried past a band that would fall on the company (see past): what stands is said.
    if (at.past) { return { said: `${who} ${is} down, and the way to a healer lies through ${at.past}.` }; }
    // Help here, with someone the company stands beside (a priestess's dressing, her pallet): said as here, never as a
    // healer to be carried to (impatient-presser-v3-1, P72).
    const by = at.bed && !at.bed.exit && at.bed.subject ? screen.people.find(p => p.id === at.bed!.subject) : undefined;
    if (at.bed && by) {
      return { step: at.bed, said: `${who} ${is} down, and ${by.name.split(', ')[0]} here can tend them.` };
    }
    if (at.bed) {
      return { step: at.bed, said: `${who} ${is} down, and nothing here mends them: carried to a healer, first.` };
    }
    return { said: `${who} ${is} down, and no way to a bed or a healer is known from here.` };
  }
  // The first room on a way to a bed, from its first on toward the town, where a band would fall on the company in a
  // fight it could lose (Guarded.dreading: the page leads into none), and who ("the mill yard, past Captain Morrow").
  // The careful reader's second run (OR-10022): Aled down and bound in the mill's cellar, the way to a healer went up
  // into the yard to Captain Morrow, "A fight: beyond you", and back, and up again; read a room out too, or the gold
  // goes round a room further off. town: where the way goes on to; none for a healer's own room, the way's end.
  static past(campaign: CampaignView, screen: Screen, bed: Candidate, town?: (id: string) => boolean):
    string | undefined {
    const to = bed.exit ? screen.exits.find(e => e.id === bed.exit)?.destination.id : undefined;
    if (!to) { return undefined; }
    const on = !town || town(to) ? [] : KnownWays.way(campaign, to, town, { able: true })?.legs.map(l => l.to) ?? [];
    const place = [to, ...on].find(p => Guarded.dreading(campaign, p));
    const band = place && Guarded.dreading(campaign, place);
    return band && `${EntityIndex.of(campaign.module.entities).byId.get(place)?.name ?? place}, past ${
      Guarded.named(campaign, band)}`;
  }
  // A way toward the town past no such band, taken where the nearest goes past one: its first room's way from here,
  // by the fewest legs, or none.
  // avoid: the places a way from here goes to only at a risk (risks).
  static around(campaign: CampaignView, cands: Candidate[], town: (id: string) => boolean,
    avoid: ReadonlySet<string> = new Set()): Candidate | undefined {
    const here = Knowing.here(campaign);
    if (!here) { return undefined; }
    const graph = KnownWays.graph(campaign), first = new Map<string, string>([[here, here]]);
    const safe = cands.filter(c => !c.barred && !!c.exit && !c.marks.some(m => AimCare.graves.includes(m.kind)));
    for (const open = [here]; open.length;) {
      const at = open.shift()!;
      if (at !== here && town(at)) { return safe.find(c => c.exit!.endsWith(first.get(at)!)); }
      for (const w of graph.get(at) ?? []) {
        if (w.status === 'needs' || first.has(w.to) || Guarded.dreading(campaign, w.to)
          || (at === here && avoid.has(w.to))) { continue; }
        first.set(w.to, at === here ? w.to : first.get(at)!);
        open.push(w.to);
      }
    }
    return undefined;
  }
  // The marks of a way at a risk, never the way to a bed (AimContinuity.grave's, but a fight: one met on the way is
  // the band's to say, past).
  static readonly graves = ['grave', 'trap', 'one-way'];
  // A way toward a bed taken only at a risk: what stands, said by the place it goes to ("the air shaft, at a risk").
  static risky(bed: Candidate | undefined, screen: Screen, grave: readonly string[]): string | undefined {
    const risk = bed?.marks.some(m => grave.includes(m.kind) && this.graves.includes(m.kind));
    const to = risk ? screen.exits.find(e => e.id === bed!.exit)?.destination.name : undefined;
    return risk ? `${to ?? bed!.label.split(' — ')[0]}, at a risk` : undefined;
  }
  // The places the ways from here reach only at a risk.
  static risks(cands: Candidate[], screen: Screen, grave: readonly string[]): Set<string> {
    return new Set(cands.filter(c => c.exit && this.atRisk(c, grave))
      .flatMap(c => screen.exits.filter(e => e.id === c.exit).map(e => e.destination.id)));
  }
  private static atRisk(c: Candidate, grave: readonly string[]): boolean {
    return c.marks.some(m => grave.includes(m.kind) && this.graves.includes(m.kind));
  }
  private static names(names: string[]): string {
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]!;
  }

}
