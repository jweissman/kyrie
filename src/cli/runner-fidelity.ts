import type { PlaySession } from '../session/play-session';
import { Companions } from '../presentation/companions';
import { VisitedPlaces } from '../presentation/visited-places';
import { KnownWays } from '../presentation/known-ways';
import type { Aspect, Glance, Promoted } from '../presentation/glance-types';
import { Knowing } from '../presentation/knowing';
import { Telling } from '../presentation/telling';
import { PlayerView } from '../presentation/player-view';

// Whether each facet a glance draws is kept by what its act does (promise fidelity: the owner, 15 November). The act
// is done in a fresh copy of the world, and an opener's facet by the act within it that it is for; what came of it is
// read from the event's changes, by relation, never from anything said. Instruments only: nothing here is shown.
// traces: for each promise broken, what the act was drawn for (its why), what it does, and what it changed. chance:
// what a check did not bring on the one roll a copy of the world replays (its promise is its success's, not judged).
export interface Fidelity { drawn: Aspect[]; broken: string[]; traces: string[]; chance: string[] }
export class RunnerFidelity {
  // What each facet promises, as a change the act makes: something come to the company (an item now a member's,
  // coin), a fact known, someone willing to come or come, a hostile met (its standing or wakefulness changed); and
  // what is worth a look, somewhere been for the first time, something found out (a tower climbed shows the country),
  // or the thing it is done to changed (see seen). The aim's gold is the golden thread's (test/small/gold-*).
  static readonly brings: Partial<Record<Aspect, RegExp>> = {
    payoff: /^[+-] (at\(\w+, \w*member_|ownedItem\(|quantity\(party, (gold|rations)\))/,
    // Or a try at a thing (push, listen): how its working is found out, which the next look answers (pick it, wrench
    // it, it gave).
    knowledge: /^\+ (knows|tried|toldBy)\(/,
    // (Joining spends the willingness it was asked on, and leaves where they stood: PB-24, Gimgen at the taproom.)
    companionship: /^(\+ (willing|companion|memberOf)\(|- willing\()/,
    // (Or its standing toward the company: let be, warned off, coming at it: a band talked round or not; or how long
    // it waits before it comes, its patience: whether and when it assails is the danger, OR-6902.)
    danger: /^[+-] (able|awake|hostile|fighting|engaged|tolerates|warned|assails|patience)\(/,
    // (Or what lives there coming at the company as it arrives: the cellar's rats, met at the foot of the trapdoor, are
    // what going down brought, the arrival told with the fight: 19 November.)
    exploration: /^(\+ (been|knows)\(party, |[+-] assails\()/,
    // A wonder met is woken (or its power taken up): the thing's own state changes, or what it gives.
    wonder: /^[+-] (state\(|strikes\()/,
  };
  // fork: the world as the glance was drawn from it, afresh for each act. as: facets to read an act's commands as
  // drawn with, where a spec would have the drawing wrong.
  static async of(glance: Glance, fork: () => PlaySession | Promise<PlaySession>,
    as: Partial<Record<Aspect, string[]>> = {}): Promise<Fidelity> {
    const broken: string[] = [], drawn = new Set<Aspect>(), traces: string[] = [], chance: string[] = [];
    for (const act of glance.acts.filter(a => a.command)) {
      const aspects = [...act.aspects, ...Object.entries(as).filter(([, c]) => c?.includes(act.command!))
        .map(([a]) => a as Aspect)];
      for (const aspect of aspects.filter(a => this.brings[a])) {
        drawn.add(aspect);
        const session = await fork(), checked = this.checked(session, act, aspect);
        const before = aspect === 'exploration' && act.why === 'leads' ? this.unseen(session) : undefined;
        const swayed = aspect === 'payoff' ? this.sway(session, act) : undefined;
        const changes = await this.done(session, act, aspect);
        if (!changes.some(c => this.brings[aspect]!.test(c) || (aspect === 'exploration' && this.seen(c, act))
          || !!swayed?.some(w => c.startsWith(w)))
          && !(aspect === 'companionship' && this.met(session))
          && !(before !== undefined && this.unseen(session) < before)) {
          if (checked) { chance.push(`${act.label}: drawn ${aspect}, not on this roll`); continue; }
          broken.push(`${act.label}: drawn ${aspect}, brought none`);
          traces.push(`${act.why} ${act.command} ${JSON.stringify(act.inside ?? [])}\n${changes.join('  ')}`);
        }
      }
    }
    return { drawn: [...drawn], broken, traces, chance };
  }
  // How many legs, by the ways known and open to the company, to the nearest place it has not been: a way onward keeps
  // its promise by bringing the company nearer the unseen it leads on to (OR-1502; see LeadsOn).
  private static unseen(session: PlaySession): number {
    const c = session.campaign, actor = c.playerActor ?? 'party', here = Knowing.here(c) ?? '';
    const been = VisitedPlaces.of(c, actor);
    return KnownWays.way(c, here, id => !been.has(id), { able: true })?.legs.length ?? Infinity;
  }
  // A way along which someone who might join is perceived (Perception: the Go mark's companion) keeps its promise by
  // coming to where they stand, to be asked: it had been judged by a joining that only asking does (the weir's errand,
  // walked back to the gate-yard where Gesk sits, OR-247).
  private static met(session: PlaySession): boolean {
    const c = session.campaign, knowing = Knowing.of(c);
    return [...Companions.possible(c)].some(w => knowing.present.has(w));
  }
  // Whether what the facet is for is a check (its action resolves by one), as against an act that does what it does.
  private static checked(session: PlaySession, act: Promoted, aspect: Aspect): boolean {
    const command = act.inside?.find(i => i.aspects.includes(aspect))?.command ?? act.command;
    return session.campaign.offered().find(o => o.id === command)?.resolve?.name === 'check';
  }
  // A change to what the act is done to (its command's own arguments): its state, or a try at it.
  // (Or what it is about: change_thing's argument is the way of changing, the cairn mended is its subject, and the
  // thing it is a change of: the padlock's hasp wrenched out, once the hand on the green would lend the brawn, MT-15.)
  private static seen(change: string, act: Promoted): boolean {
    const on = /\((.*)\)/.exec(act.command ?? '')?.[1]?.split(',').map(a => a.trim()) ?? [];
    return [...on, ...act.subject ? [act.subject] : []].some(a => change.startsWith(`+ state(${a},`) || change.startsWith(`+ tried(${a},`)
      || change.startsWith(`+ changedBy(${a},`));
  }
  // The act done, and, where it opens onto others, the one within it that the facet is for.
  // Every change the press made, each event it brought read (OR-8304: the starstone seam kindled, then the badger in
  // the drift fell on the company, and only the fight's event, the press's last, had been read: a wonder woken read as
  // none).
  // (Unless it was said at the press already: a word a talk is titled by is, OR-2324.)
  private static async done(session: PlaySession, act: Promoted, aspect: Aspect): Promise<string[]> {
    const log = session.campaign.history, from = log.length;
    await session.command({ key: act.command!, quiet: true, unsealed: true });
    const inside = act.inside?.find(i => i.aspects.includes(aspect) && i.command !== act.command);
    if (inside && !this.said(log.slice(from), inside.command)) {
      await session.command({ key: inside.command, quiet: true, unsealed: true });
    }
    return log.slice(from).flatMap(e => e.changes ?? []);
  }
  private static said(events: readonly { action: string }[], c: string): boolean {
    return events.some(e => e.action === c || e.action.startsWith(`${c}(`));
  }
  // A telling's payoff (CL-31, Aspects: sways is what the company gains by what it learned): the hearer moved to act,
  // the rule it wakes writing what it writes (OR-8303: the reeve, told how Mardle counts the droves, takes his book;
  // the census had read only an item, coin or a member come to the company). Each of that rule's writes, as a change
  // says it.
  private static sway(session: PlaySession, act: Promoted): string[] | undefined {
    const c = session.campaign, word = act.inside?.find(i => i.whys?.includes('sways'))?.command
      ?? (act.whys?.includes('sways') ? act.command : undefined);
    if (!word) { return undefined; }
    let id: string;
    try { id = PlayerView.resolve(c, word); } catch { return undefined; }
    const op = c.offered().find(o => o.id === id), moved = op && Telling.moved(c.world, op, Knowing.of(c));
    const rule = moved && (c.module.rules ?? []).find(r => r.id === moved.act);
    return rule?.effects.map(e => `${e.kind === 'retract' ? '-' : '+'} ${e.call.name}(`
      + `${e.call.args[0] && !e.call.args[0].startsWith('?') ? e.call.args[0] : ''}`);
  }
}
