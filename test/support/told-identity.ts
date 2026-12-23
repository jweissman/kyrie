import type { Campaign } from '../../src/campaign/campaign';
import type { CampaignEvent } from '../../src/record/command-event';
import { InertAct } from '../../src/campaign/inert-act';
import { ToldPlaces } from '../../src/record/told-places';
import { Passages } from '../../src/presentation/passages';
import { EntityIndex, Spatial } from 'kyr-lang';

type Breach = { kind: 'inert' | 'retold' | 'false'; act: string; change: string; telling: string[] };
// What the telling's contract holds of an act's identity and its events' (the careful reader's fifth run,
// careful-reader-v3-5; OR-10200, OR-10201):
// - inert: an act taken that did nothing: nothing written to the world, not a minute, nothing said or perceived
//   (InertAct, the lifecycle's own diagnostic on the command's receipt). "Every act does something told, or is not
//   offered."
// - retold: an event of the world's, by its stable identity (the rule that told it: its perception's id, kept in the
//   history), told again as new in its first words, where its rule has no words for each time after the first (a
//   rule's again or then), its occurrence the same: its rule's condition has held since it was told (a bell rung,
//   stilled and rung again is told twice, rightly). Narration is durable: what was told is history, and history is
//   appended to, never told over again as though it were happening now.
// - a place told of that the company cannot get to (false; OR-10202): a telling that names a place (by the entity its
//   words were written with, ToldPlaces) names somewhere the world holds a way to from where the company stands (by
//   its passages, known or not), or beyond the hex (the map's), or the line is not said. Words that name a place are
//   a lead.
export class ToldIdentity {
  // Each event the company perceived, by its identity, with the words it was first told in.
  private readonly told = new Map<string, string>();
  static inert(event: CampaignEvent): Breach[] {
    return event.result === 'success' && InertAct.of(event) ? [{ kind: 'inert', act: event.action,
      change: 'an act taken that did nothing and said nothing', telling: [] }] : [];
  }
  retold(c: Campaign, event: CampaignEvent): Breach[] {
    const out: Breach[] = [];
    for (const p of event.perceptions ?? []) {
      if (p.kind !== 'event') { continue; }
      const first = this.told.get(p.id);
      if (first === undefined) { this.told.set(p.id, p.text); continue; }
      if (first !== p.text || ToldIdentity.varies(c, p.id)) { continue; }
      out.push({ kind: 'retold', act: event.action, change: `${p.id} told again as new`, telling: [p.text] });
    }
    // An event whose condition no longer holds may happen again: told again then, it is told anew.
    for (const id of [...this.told.keys()]) {
      const rule = ToldIdentity.rule(c, id);
      if (!rule || !c.world.test(rule.when)) { this.told.delete(id); }
    }
    return out;
  }
  static unreached(c: Campaign, event: CampaignEvent): Breach[] {
    const here = c.world.one('at', c.playerActor ?? 'party');
    if (!here) { return []; }
    return ToldPlaces.places(event).filter(p => !ToldIdentity.reached(c, here, p)).map(p => ({ kind: 'false' as const,
      act: event.action, change: `${p} told of, and no way from ${here} reaches it`, telling: [] }));
  }
  // Whether the world joins where the company stands to a place (or a place within it) by its passages (connects), or
  // it lies beyond the hex.
  private static reached(c: Campaign, here: string, place: string): boolean {
    if (Passages.leaves(c.module, here, [place]) || !c.world.relates('connects')) { return true; }
    // A place within it is it (the town told of, the company in its shop or come to its green).
    const byId = EntityIndex.of(c.module.entities).byId;
    const inside = (id: string) => Spatial.ancestry(byId, id).some(e => e.id === place);
    if (inside(here)) { return true; }
    const next = new Map<string, string[]>();
    for (const r of c.world.related('connects')) { next.set(r.args[1]!, [...next.get(r.args[1]!) ?? [], r.args[2]!]); }
    const seen = new Set([here]), queue = [here];
    for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
      if (at === place || inside(at)) { return true; }
      for (const n of next.get(at) ?? []) { if (!seen.has(n)) { seen.add(n); queue.push(n); } }
    }
    return false;
  }
  private static rule(c: Campaign, id: string) { return c.module.rules?.find(r => r.id === id); }
  // A rule that says other words each time after the first: its repeats are its own, and never a telling over.
  private static varies(c: Campaign, id: string): boolean {
    const rule = this.rule(c, id);
    return !!rule?.again || !!rule?.then?.length;
  }
}
