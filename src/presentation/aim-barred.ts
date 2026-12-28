import { AimAnswer, type Answer, type Said } from './aim-answer';
import { AimAside } from './aim-aside';
import type { AimCase } from './aim-case';
import { AimInstead } from './aim-instead';
import { AimMeans } from './aim-means';
import { AimMeanwhile } from './aim-meanwhile';
import { CompanySenses } from './company-senses';
import type { Promoted } from './glance-types';
import { Guarded } from './guarded';
import { HeldActs } from './held-acts';
import { Processes } from '../process';
import { Promotion } from './promotion';
import { SupplySought } from './supply-sought';
import { Undertakings } from './undertakings';
import { WayPast } from './way-past';

// What stands in the aim's way as the world has it (AimStand), each a rule of the aim's order (AimOrder).
export class AimBarred {
  // Come to where its own foe stands, and that foe beyond the company or a fight one of them could fall in: said there
  // as from the next place on, and led on from alike. Two in the hollow of the wolf they had been hired to kill were
  // told that nothing there was known to hold what the aim waited on, and that the woods were still to be explored
  // (OR-12556). Where the lead is here, the act on it is led, at a risk (AimLed.grave).
  static foe(c: AimCase): Answer | undefined {
    const { campaign, here } = c, foe = c.going && c.lead.source === 'deeper' ? Guarded.keeper(campaign, here) : undefined;
    const { about, waitsOn } = Processes.of(campaign, Undertakings.followed(campaign)!);
    if (!foe || !(about.has(foe) || waitsOn.calls.some(w => w.args.includes(foe)))) { return undefined; }
    const met = Guarded.at(campaign, { room: here, here }, Guarded.named(campaign, foe));
    return AimInstead.grown(c, AimInstead.said(c, met));
  }
  // The way on into a keeper met there, that the company reckons beyond it, as the world has it (AimAside.guarded):
  // no step of the aim's, and said (the vault's stair had been gold and back again forty times on the first quarter
  // hour's walk). Nor led at all: the page leads into no fight that could end the one who plays (OR-412); unless it
  // is the only way on from here, which is led plain, never gold (OR-411: a lone warrior at Windtower's
  // well-chamber, its one way out past the lookouts, had been led nothing at all). The keeper at the step's own
  // place, the gold elsewhere, is said with what else shuts it (shut).
  static guard(c: AimCase): Answer | undefined {
    const guard = c.stand.guard, into = c.back?.destination.id === guard?.room;
    return guard && (into || !guard.step) ? AimInstead.grown(c, this.kept(c, guard, into)) : undefined;
  }
  // The gold into the keeper taken off, else what leads besides the aim; said by the way into it where that is the
  // gold, else by its place.
  private static kept(c: AimCase, guard: { room: string; keeper: string }, into: boolean): Said {
    const { campaign, gold } = c, back = into ? c.back : undefined;
    const out = WayPast.past(campaign, AimInstead.nearer(c.acts), c.cands);
    if (out) { return AimAside.led([], out); }
    return AimAnswer.stands(gold && back ? this.without(c, gold, back.id) : AimInstead.besides(c),
      back ? Guarded.said(back.way ?? back.name, guard.keeper,
        { ...Guarded.held(campaign, guard.room, guard.keeper), past: !!back.way })
        : Guarded.at(campaign, { room: guard.room, here: c.here }, guard.keeper), { need: true, stop: { held: true } });
  }
  // The four without the way into a keeper beyond the company; where that leaves nothing, the way home, plain, out
  // toward the town (OR-411: the son at Windtower's door, led in and out again); and where that is the way in itself,
  // the only way there is (the well-chamber's), that way plain. With no way home known, a way been by with no danger
  // marked on it: the first in the list had led a warrior bringing Osbert Tolley up in among the goblins at the ore
  // pass, for the rats were in the drift, and the ore pass led her back, round and round (s4, OR-8125).
  private static without(c: AimCase, gold: Promoted, exit: string): Promoted[] {
    const rest = c.acts.filter(a => a !== gold);
    if (rest.length) { return rest; }
    const visited = new Set(c.screen.exits.filter(e => e.visited && !e.blocked && e.id !== exit).map(e => e.id));
    const home = WayPast.homeward(c.campaign, c.cands) ?? c.cands.find(x => !!x.exit && visited.has(x.exit)
      && ['way', 'travel'].includes(x.kind) && !AimAnswer.risky(x));
    return AimAnswer.plain([home && home.exit !== exit ? Promotion.gild(home) : gold]);
  }
  // What shuts the company out of the aim's place, met and with nothing to open it, or a keeper beyond the company
  // at the aim's place itself, from further off than the way in: no step either (see Shut; OR-171).
  // Never of the rooms only still to be seen, beside an act here that moves the aim on (OR-10841: on the gatehouse
  // leads, the three to be cut down there, the page had said that the gate-ward's door barred the way, offered no
  // word of the rail, and led down to the bank and up again, round).
  static shut(c: AimCase): Answer | undefined {
    const shut = c.going || c.lead.source !== 'deeper' ? c.stand.shut : undefined;
    return shut ? AimInstead.said(c, shut) : undefined;
  }
  // Whoever sells what the way in wants, or what somebody the aim waits on is to have (SupplySought), asks more than
  // the company has: that said, and other work in hand leads, or a way not yet taken (OR-12180, OR-12552).
  static dear(c: AimCase): Answer | undefined {
    const acts = c.bearing.some(x => !x.exit && x.kind !== 'travel');
    const said = AimMeans.dear(c.campaign, c.lead) ?? (acts ? undefined : SupplySought.dear(c));
    const told = said ? AimInstead.said(c, said) : acts ? undefined : this.unsold(c);
    return told ? AimMeanwhile.barred(c, { ...told, acts: AimMeanwhile.passing(c, told.acts) }) : undefined;
  }
  // What shuts the aim's way on where it was stood before, which nobody known sells what would open for the coin there
  // is: that, from outside too, and no way back in to it (OR-12987: said at the door alone, whatever was done on the
  // way home had led the company in to it again).
  private static unsold(c: AimCase): Said | undefined {
    const { bar, source } = c.lead;
    return bar && source !== 'means' && source !== 'here' ? AimAnswer.stands(AimInstead.besides(c), c.stops.still(bar),
      { need: true, stop: { held: false, bar } }) : undefined;
  }
  // Nothing of the site the aim goes to left open to the company (SiteRest): no way into it, nor further in, is
  // its step, and what else there is to do leads, or the way out toward the town (OR-2430).
  static spent(c: AimCase): Answer | undefined {
    const spent = c.going ? c.stand.spent : undefined;
    return spent ? AimInstead.grown(c, AimInstead.said(c, spent)) : undefined;
  }
  // The aim's end across the hex held by what is beyond the company (AimAside.far): that said, and what is nearer
  // leads; with nothing nearer to lead, the aim's way after all, first and in no gold, the danger said (OR-10761).
  // Never a way to an adventure known by hearsay alone in its place (OR-10727): only its head is in the world until it
  // is come to, so that nothing can say whether what is there is beyond the company too.
  static far(c: AimCase): Answer | undefined {
    const said = c.at.risked ? undefined : c.stand.far;
    return said ? AimInstead.grown(c, this.across(c, said)) : undefined;
  }
  private static across(c: AimCase, said: string): Said {
    const at = { ...c.at, risked: true as const,
      acts: c.acts.filter(a => !CompanySenses.heardOnly(c.campaign, HeldActs.to(a) ?? '')) };
    if (AimInstead.nearer(at.acts).length) { return AimInstead.said(c, said, at); }
    const { acts } = c.rest(at), gold = acts.find(a => a.continues);
    if (!gold) { return AimInstead.said(c, said, { ...at, acts }); }
    return { acts: AimAnswer.ungilded([gold, ...acts.filter(a => a !== gold)]),
      continuance: { kind: 'led', witness: gold.choice, said, need: true } };
  }
}
