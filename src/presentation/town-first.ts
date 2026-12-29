import { EntityIndex } from 'kyr-lang';
import { AimLeading } from './aim-lead';
import { AimSought } from './aim-sought';
import { CompanyLodging } from './company-lodging';
import type { GlancePage } from './glance-page';
import type { Promoted } from './glance-types';
import { Laden } from './laden';
import { LedUnchosen } from './led-unchosen';
import { Promotion, type Candidate } from './promotion';
import { Served } from './served';

type Town = Pick<GlancePage, 'campaign' | 'screen'>;

// What the company needs of a town is had before its aim takes it out of there again (OR-13283): what it is owed here,
// then the sale of what it found, then a bed, where one of it is under three quarters of their hit points, or weary,
// or has a level to take. Each is a row of the page before the aim's gold, whoever here pays, buys or lets a bed, or
// the way to them; and the gold is the next. Three lives out of six had gone out again with a bounty unclaimed, a
// friend at five of eight and a bed kept for them for nothing, and a town used a press at a time took thirty presses.
// Only what this town can meet now: a bed the company can pay for, a buyer with the coin (Laden, CompanyLodging). Not
// while something presses, and is led before the aim itself: a danger, a warning, an answer owed, somebody down or to
// be taken home, an aim that the day would take. (A trader's own question, led after the bed, had kept his sale from
// standing before it: a warrior with sixteen finds went to the bed, back to sell them and to the bed again, twice.)
// Nor for ever: a row left standing here as long as any may be comes after the gold.
export class TownFirst {
  // Whether the company stands in a town, out of the ruins and the woods that are its ground.
  private static stands({ screen }: Town): boolean {
    return screen.path.some(p => p.kind === 'settlement') && !screen.path.some(p => p.kind === 'site');
  }
  // Whether its next step goes out of the town or down under it, or it has none.
  private static leaving(town: Town): boolean {
    const { campaign, screen } = town, next = AimLeading.at(campaign, screen)?.next ?? [];
    const { to, out } = CompanyLodging.setting(campaign, screen.place.id, next);
    return !to || out || !!AimSought.site(EntityIndex.of(campaign.module.entities).byId, to);
  }
  static led(acts: Promoted[], page: GlancePage): Promoted[] {
    const at = acts.findIndex(a => a.continues), gold = acts[at], bed = !!gold?.whys?.includes('night');
    const before = gold ? acts.slice(0, at + 1) : acts;
    if (!this.stands(page) || page.s.down || before.some(a => Laden.first.has(a.why)) || Laden.stopped(page)
      || Laden.presses(page) || (gold && !bed && !(this.goes(gold) && this.leaving(page)))) { return acts; }
    const rows = this.rows(page, bed).filter(a => !LedUnchosen.stood(page.campaign, page.here, a));
    const had = new Set(rows.flatMap(a => [a.choice, a.command]));
    // The aim's gold among the four still, whatever else gives way.
    const rest = acts.filter(a => !had.has(a.choice) && !had.has(a.command)), room = Promotion.all - rows.length;
    const kept = rest.slice(0, room), aim = rest.slice(room).find(a => a.continues);
    return [...rows, ...aim ? [...kept.slice(0, -1), aim] : kept];
  }
  private static goes(a: Promoted): boolean { return !!(a.exit ?? a.command?.startsWith('travel:')); }
  // bed: the aim's gold is the bed already. A way gone by before there was anything to go that way for (LedUnchosen) is
  // led now for what is needed there: for how long is this rule's own to say (stood).
  private static rows(page: GlancePage, bed: boolean): Promoted[] {
    const { needs } = page.reading, open = page.rows.led.filter(c => !c.barred && !c.held && !c.spent);
    const owed = open.find(c => c.leaves?.owed), sale = needs.sale && Laden.row(open, needs.sale, page.here);
    const tired = !bed && (needs.weary || needs.hurt.size > 0 || page.screen.party.some(CompanyLodging.grown));
    const abed = tired ? open.find(c => c.leaves?.night) ?? open.find(c => c.whys.includes('night')) : undefined;
    return [...owed ? [this.for(owed, 'owed')] : [], ...sale ? [Promotion.ledFor(sale, 'spoils', ['spoils', ...sale.whys])] : [],
      ...abed ? [this.for(abed, 'night')] : []].map(a => Served.of(a, page));
  }
  private static for(c: Candidate, why: 'owed' | 'night'): Promoted {
    const act = c.leaves?.[why];
    return Promotion.ledFor(act ? { ...c, for: act } : c, why);
  }
}
