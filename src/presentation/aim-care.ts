import { AimBack } from './aim-back';
import { CompanyLodging } from './company-lodging';
import { CompanySenses } from './company-senses';
import { Conditions as ConditionSense } from '../ports/conditions';
import { Guarded } from './guarded';
import { KnownWays } from './known-ways';
import { WayPast } from './way-past';
import { Knowing } from './knowing';
import type { CampaignView } from '../campaign-view';
import type { WayInfo } from '../process';
import type { Screen } from './screen-types';
import { CompanyBed } from './company-bed';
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
  // Who of the company lies senseless and not dead, and whether their wounds are bound (care.kyr's woundsBound). The
  // dead had been read as down: s0's thief, Hob dead at the shrine, was led to ask for a dressing nine times over, and
  // then out by every way and back to the healer, and never on (OR-11492).
  static down(campaign: CampaignView, screen: Pick<Screen, 'party'>): { m: Screen['party'][number]; bound: boolean }[] {
    return screen.party.filter(m => m.hp <= 0 && !ConditionSense.dead(m.conditions))
      .map(m => ({ m, bound: !!m.ref && CompanySenses.bound(campaign, m.ref) }));
  }
  // Whether a rest could still kill one of them: someone down whose wounds are not bound.
  static dying(campaign: CampaignView, screen: Pick<Screen, 'party'>): boolean {
    return this.down(campaign, screen).some(d => !d.bound);
  }
  // bed: the way toward a bed from here (bed), if one is known.
  static of(campaign: CampaignView, screen: Screen, at: { cands: Candidate[]; bed?: Candidate; past?: string }):
    Care | undefined {
    const down = this.down(campaign, screen);
    if (!down.length) { return undefined; }
    const who = this.names(down.map(d => d.m.name)), is = down.length > 1 ? 'are' : 'is';
    const open = at.cands.filter(c => !c.barred && !c.held);
    const back = down.some(d => !d.bound) ? AimBack.from(campaign, screen, open) : undefined;
    if (back) {
      return { step: back.way, said: `${who} ${is} down, with ${back.by} at hand: go back, and bind the wounds there.` };
    }
    const tend = open.find(c => c.kind === 'tend' && down.some(d => !d.bound && c.choice === `mend:${d.m.id}`));
    if (tend) { return { step: tend, said: `${who} ${is} down: the wounds bound before anything else.` }; }
    // A rest that rests (CompanyLodging.mends): else the way to a bed or a healer, where a ration is to be had.
    const rest = down.every(d => d.bound) && CompanyLodging.resting(open, screen);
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
    // Nobody here tends them and no way to anybody who would is known: somebody here is asked where one is (DR-528).
    const ask = CompanyBed.asking(open);
    if (ask) { return { step: ask, said: `${who} ${is} down, and no healer is known: somebody here may know of one.` }; }
    return { said: `${who} ${is} down, and no way to a bed or a healer is known from here.` };
  }
  // The way toward a healer or a bed, for one of the company down (of; see CompanyBed.way), else the first way toward
  // the town (as townward).
  // Never one past a band that would fall on the company in a fight it could lose (past, OR-10022): another way toward
  // the town, else what stands.
  // Never by a way at a risk (a trap risked, a way with no coming back: the grave marks), which the gold never carries:
  // the way round it, else what stands said (impatient-presser-v3-3, P73: Wenna down and Tam at four, the way to a
  // healer had been gold on "Risk the humming thing … it could kill").
  // grave: the marks never led in gold; cures: whether a healer will do, or a bed alone (a level is taken by a night,
  // AimGrown).
  static bed(campaign: CampaignView, screen: Screen, cands: Candidate[],
    { grave, cures = true }: { grave: readonly string[]; cures?: boolean }): { bed?: Candidate; past?: string } {
    const healer = CompanyBed.way(campaign, screen, cands, cures), bed = healer ?? WayPast.homeward(campaign, cands);
    const town = WayPast.townly(campaign), risky = this.risky(bed, screen, grave);
    const past = risky ?? (bed ? this.past(campaign, screen, bed, healer ? undefined : town)
      : this.held(campaign, town));
    const avoid = this.risks(cands, screen, grave), round = this.around.bind(this, campaign, cands, town);
    const around = past && (!healer || risky) ? round({ avoid })
      : !healer && this.snared(campaign, town) ? round({ avoid, shuns: AimCare.snares }) : undefined;
    return around ? { bed: around } : past ? { past } : bed ? { bed } : {};
  }
  // Whether the way home goes, further on, over a snare the company knows: the page there takes the way round it, so
  // the way round is taken from here too. A cleric's company, hurt, was led from a gallery with a clear way to the
  // stair back into the hall of the bones, whose way to that stair has a glyph on it, and by it straight back to the
  // gallery (test/gold-rounds-c; OR-12895).
  private static snared(campaign: CampaignView, town: (id: string) => boolean): boolean {
    const here = Knowing.here(campaign), way = here ? KnownWays.way(campaign, here, town, { able: true }) : undefined;
    const over = new Set(way?.legs.slice(1).map(l => `${l.passage}>${l.to}`));
    return KnownWays.every(campaign).some(w => AimCare.snares(w) && over.has(`${w.passage}>${w.to}`));
  }
  private static snares(this: void, way: Pick<WayInfo, 'snare'>): boolean { return !!way.snare; }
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
    return this.band(campaign, [to, ...on]);
  }
  // The same where no way that stands open is known: the way the company knows, shut while such a band holds a room of
  // it (the ford road, below Morrow's yard), is never said to be unknown.
  static held(campaign: CampaignView, town: (id: string) => boolean): string | undefined {
    const here = Knowing.here(campaign);
    const way = here ? KnownWays.way(campaign, here, town, { barred: true }) : undefined;
    return this.band(campaign, way?.legs.map(l => l.to) ?? []);
  }
  private static band(campaign: CampaignView, places: string[]): string | undefined {
    const place = places.find(p => Guarded.dreading(campaign, p));
    const band = place && Guarded.dreading(campaign, place);
    return band && `${CompanySenses.label(campaign, place)}, past ${
      Guarded.named(campaign, band)}`;
  }
  // A way toward the town past no such band, taken where the nearest goes past one: its first room's way from here,
  // by the fewest legs, or none.
  // avoid: the places a way from here goes to only at a risk (risks); shuns: the ways not taken further on either.
  static around(campaign: CampaignView, cands: Candidate[], town: (id: string) => boolean,
    over: { avoid?: ReadonlySet<string>; shuns?: (way: Pick<WayInfo, 'snare'>) => boolean } = {}): Candidate | undefined {
    const here = Knowing.here(campaign);
    if (!here) { return undefined; }
    const safe = cands.filter(c => !c.barred && !!c.exit && !c.marks.some(m => AimCare.graves.includes(m.kind)));
    const first = WayPast.round(campaign, here, town, { ...over, risky: true });
    return first ? safe.find(c => c.exit!.endsWith(first)) : undefined;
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
