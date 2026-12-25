import type { Campaign } from '../../src/campaign/campaign';
import type { Screen } from '../../src/presentation/screen-types';
import { Narrator } from '../../src/presentation/narrator';
import { ToldContract, type ToldBreach } from './told-contract';
import { BannerClaims } from './banner-claims';
import { EntityIndex } from 'kyr-lang';
import { SiteOutsides } from '../../src/presentation/site-outsides';

// One fact, one reckoning (OR-10211; the impatient presser's second run, impatient-presser-v3-2), held at every turn of
// the told walk (ToldContract):
// - a forecast for the same foes that changes from one page to the next says why (Reckoning.cause, read by value:
//   ForecastCause): untold where it does not (P46/P78/P121: the goblins "a hard fight", "beyond you", "should be won";
//   P76-P77: a blasting charge "you could fall", then "easily won", a candle lit);
// - a banner that says nothing more of a site is open to the company, while a way the page offers leads somewhere in
//   it unvisited, is false (P33/P45: "nothing more … is open … more hands", and "To the adit" went on in).
// Kept per contract (one walk's pages), from the page before.
interface Said { danger: string; label: string }
export class ReckonedContract {
  private static readonly of = new WeakMap<object, ReckonedContract>();
  // The one kept for a walk's contract (made at its first turn).
  static for(contract: object): ReckonedContract {
    let r = this.of.get(contract);
    if (!r) { r = new ReckonedContract(); this.of.set(contract, r); }
    return r;
  }
  // What each band's forecast said when last shown, by the band (its row) or the act that names it (its command).
  private readonly said = new Map<string, Said>();
  turn(c: Campaign, screen: Screen): ToldBreach[] {
    return [...this.changed(c, screen), ...ReckonedContract.open(c, screen)];
  }
  // Each forecast shown now against the one shown for the same foes before: a change says its cause.
  changed(c: Campaign, screen: Screen): ToldBreach[] {
    const act = c.history.at(-1)?.action ?? 'look', out: ToldBreach[] = [];
    const shown: (readonly [string, string, { danger: string; text: string; cause?: string; band?: string }])[] = [
      ...screen.people.flatMap(p => p.reckoning ? [[`row:${p.id}`, p.name, p.reckoning] as const] : []),
      ...[...ToldContract.acts(screen).values()].flatMap(a => a.reckoned && a.command
        ? [[ReckonedContract.act(screen.place.id, a.command, a.reckoned.band), a.label, a.reckoned] as const] : [])];
    for (const [key, label, r] of shown) {
      const was = this.said.get(key);
      if (was && was.danger !== r.danger && !r.cause) {
        out.push({ kind: 'untold', act, change: `the forecast for ${label} went from ${was.danger} to ${r.danger
        }, no cause told`, telling: [r.text] });
      }
      this.said.set(key, { danger: r.danger, label });
    }
    return out;
  }
  // The foes an act is reckoned against: what is heard in a room is the same band by whichever way it is gone to or
  // drawn out (the gallery's, its change told at the hall of the bones, had been called untold at the stair's foot).
  // Where the row says which band it is (Act.reckoned's band), that band: others come to stand where the first fell are
  // another's forecast (the corpse-lights at the stair's foot, once its own dead were put down).
  private static act(place: string, command: string, band?: string): string {
    const heard = /^(go|draw_out)\((?:.*,)?([^,()]+)\)$/.exec(command);
    return heard ? `act:${heard[1]}:${band ?? heard[2]}` : `act:${place}:${band ?? ''}:${command}`;
  }
  // The banner's "nothing more … is open" against the ways the page offers: none open into a room unvisited.
  static open(c: Campaign, screen: Screen): ToldBreach[] {
    const said = Narrator.leaf(c, screen).glance?.continuance?.said;
    const named = said && BannerClaims.seasoning.exec(said)?.[1];
    if (!named) { return []; }
    const byId = EntityIndex.of(c.module.entities).byId;
    const site = c.module.entities.find(e => e.space?.kind === 'site' && e.name === named)?.id;
    const ways = screen.exits.filter(e => !e.blocked && !e.visited && !e.crosses && e.acts.length > 0
      && SiteOutsides.siteOf(byId, e.destination.id) === site);
    const act = c.history.at(-1)?.action ?? 'look', where = ways.map(e => e.name).join(', ');
    return ways.length ? [{ kind: 'false', act, change: `said nothing more is open, where ${where} leads on unvisited`,
      telling: [said] }] : [];
  }
}
