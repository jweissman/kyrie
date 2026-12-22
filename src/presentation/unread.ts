import type { CampaignView } from '../campaign-view';
import { type Call, type Objective, type Observation, type Operator, type Predicate, EntityIndex, ItemNames,
  ModuleWriter } from 'kyr-lang';
import { AimAdvances } from './aim-advances';
import { Means } from './means';
import { CompanyRecall } from './company-recall';

// What the aim followed waits on to be learned at a place, behind a thing the company cannot change: the fact it
// waits on is seen there only once the thing is so (the reeve's receipt held up against the road-grant's seal, the
// grant read), and every change that would make it so asks what the company has not got (reading the grant wants
// lore: OR-175). Gone in, a warrior with the press-door open had read the steward's papers and gone back to the town,
// and the gold had led back in, again and again. As a shut way is (Shut), no step, and the need says so.
export interface Unreadable { thing: string; name: string; needs: string[] }
type World = CampaignView['world'];
export class Unread {
  static at(campaign: CampaignView, place: string, def: Objective): Unreadable | undefined {
    // Not a fact another would teach the company as the world stands (the steward reads the grant aloud: OR-8840).
    const { w, facts: unknown } = AimAdvances.unknown(campaign, def);
    const facts = new Set(unknown.filter(f => !Unread.teaching(w, campaign, f).length));
    const shown = (campaign.module.observations ?? []).filter(o => o.place === place && o.teaches
      && facts.has(o.teaches));
    if (!shown.length) { return undefined; }
    let found: Unreadable | undefined;
    for (const o of shown) {
      const closed = Unread.closed(w, campaign, o);
      if (!closed) { return undefined; }
      const first = closed[0];
      found ??= first && { thing: first.thing, needs: first.needs,
        name: EntityIndex.of(campaign.module.entities).byId.get(first.thing)?.name ?? first.thing };
    }
    return found;
  }
  // Where the company knows one to be who would teach a fact it waits on, where that fact is seen only in what it
  // cannot read (shown: where each is seen), for the gold to go to (the steward, a question's speaker: OR-8840).
  static teachers(campaign: CampaignView, at: { w: World; facts: string[]; shown: Observation[] }): string[] {
    return at.facts.filter(f => {
      const seen = at.shown.filter(o => o.teaches === f);
      return seen.length > 0 && seen.every(o => Unread.closed(at.w, campaign, o));
    }).flatMap(f => Unread.teaching(at.w, campaign, f).flatMap(a => a.speaker
      ? CompanyRecall.where(campaign, a.speaker) ?? [] : []));
  }
  // The acts and questions whose own change is that the fact is known, each condition of theirs on the world that
  // names no one of the company holding now (a question once asked, a press shut, say otherwise).
  private static teaching(w: World, campaign: CampaignView, fact: string): Operator[] {
    return (campaign.module.actions ?? []).filter(a => a.success.some(c => c.kind === 'assert'
      && c.call?.name === 'knows' && c.call.args[1] === fact)
      && Unread.ground(a).every(([held, call]) => w.test(call) === held));
  }
  // What keeps the company from seeing what an observation teaches: the states of things it waits on, not so, each
  // brought about only by changes that ask what the company has not got (reading the grant wants lore: OR-175).
  // Nothing, where it would see it, or could bring it about.
  private static closed(w: World, campaign: CampaignView, o: Observation): Omit<Unreadable, 'name'>[] | undefined {
    const party = campaign.playerActor ?? 'party';
    const wanting = Unread.leaves(o.when).flatMap(l => l.kind === 'call' && l.name === 'state'
      && !w.test(l) ? [l.args as [string, string]] : []);
    if (!wanting.length) { return undefined; }
    const out: Omit<Unreadable, 'name'>[] = [];
    for (const [thing, state] of wanting) {
      const changes = w.related('changeTo').filter(r => r.args[1] === state && w.test(ModuleWriter.call('changeOf',
        r.args[0]!, thing))).map(r => r.args[0]!);
      if (!changes.length || changes.some(c => w.test(ModuleWriter.call('equippedFor', party, c)))) { return undefined; }
      out.push({ thing, needs: [...new Set(changes.flatMap(c => w.related('needs').filter(r => r.args[0] === c)
        .map(r => r.args[1]!)))] });
    }
    return out;
  }
  // An act's conditions that name nothing of who does it nor where (no parameter, no unknown), each with whether it
  // must hold: those at the top of its conditions alone, never what lies under an "or".
  private static ground(a: Operator): [boolean, Call][] {
    const named = new Set([...(a.parameters ?? []).map(p => p.name), 'actor']);
    return Unread.leaves(a.requires).flatMap((l): [boolean, Call][] => l.kind === 'call'
      ? Unread.free(l, named) ? [[true, l]] : []
      : l.kind === 'not' && l.value.kind === 'call' && Unread.free(l.value, named) ? [[false, l.value]] : []);
  }
  private static free(c: Call, named: Set<string>): boolean { return c.args.every(x => !named.has(x) && !x.startsWith('?')); }
  // "The road-grant in the press: it wants lore, and the company has none of it."
  static said(campaign: CampaignView, u: Unreadable): string {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const named = u.needs.map(n => Means.item(campaign.catalog, n)
      ? ItemNames.called(Means.item(campaign.catalog, n)!)
      : (byId.get(n)?.name ?? n.replace(/_/g, ' ')).toLowerCase());
    const list = named.length > 1 ? `${named.slice(0, -1).join(', ')} or ${named.at(-1)}` : named[0] ?? 'more';
    return `${u.name.charAt(0).toUpperCase()}${u.name.slice(1)}: it wants ${list}, and the company has none of it.`;
  }
  private static leaves(p: Predicate | undefined): Predicate[] {
    if (!p) { return []; }
    return p.kind === 'and' ? [...Unread.leaves(p.left), ...Unread.leaves(p.right)] : [p];
  }
}
