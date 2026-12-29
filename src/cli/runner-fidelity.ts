import type { Operator } from 'kyr-lang';
import type { PlaySession } from '../session/play-session';
import { ActAnswers, type ActAnswer, type AnswersAt } from '../campaign/act-answers';
import type { CampaignEvent } from '../record/command-event';
import { PresentationResources } from '../ports/presentation-resources';
import { AtlasRead } from '../presentation/atlas-read';
import { Companions } from '../process';
import { VisitedPlaces } from '../presentation/visited-places';
import { KnownWays } from '../presentation/known-ways';
import { Presses, type Pressed } from '../presentation/presses';
import type { Aspect, Glance } from '../presentation/glance-types';
import { Knowing } from '../presentation/knowing';
import { Laden } from '../presentation/laden';
import { PlayerView } from '../presentation/player-view';

// Whether each facet a glance draws is kept by what its act does (promise fidelity: the owner, 15 November). The act
// is done in a fresh copy of the world, and an opener's facet by the act within it that it is for; what came of it is
// read as the engine types it (ActAnswers), never from anything said, and held to what the setting's Atlas says keeps
// that aspect (Keeps, data/rules/atlas.mercy; OR-10740). Instruments only: nothing here is shown.
// traces: for each promise broken, what the act was drawn for (its why), what it does, and what came of it. chance:
// what the one roll a copy of the world replays did not bring (a check that failed, its promise its success's; a risk
// run that did not strike, its danger no less for it: the way felt along in the dark, OR-10744's census).
export interface Fidelity { drawn: Aspect[]; broken: string[]; traces: string[]; chance: string[] }
export interface Judged { verdict: 'kept' | 'chance' | 'broken'; came: string[]; changes: string[] }
// An act done in a copy of the world: what came of it, whether it was a check that failed or put someone at a
// risk, whether it brought the company nearer the unseen, to someone who might join, or to someone who would buy what
// it carries, or nearer to them; and its changes, for a trace.
interface Done { came: ReadonlySet<ActAnswer>; failed: boolean; risked: boolean; nearer: boolean; met: boolean;
  buys: boolean; sooner: boolean; changes: string[] }
export class RunnerFidelity {
  // The aspects that promise something, each with what keeps it, as the setting's Atlas declares them.
  static get keeps(): Readonly<Record<Aspect, readonly string[]>> {
    return AtlasRead.of(PresentationResources.atlas()).keeps;
  }
  // fork: the world as the glance was drawn from it, afresh for each act. as: facets to read an act's commands as
  // drawn with, where a spec would have the drawing wrong.
  static async of(glance: Glance, fork: () => PlaySession | Promise<PlaySession>,
    as: Partial<Record<Aspect, string[]>> = {}): Promise<Fidelity> {
    const broken: string[] = [], drawn = new Set<Aspect>(), traces: string[] = [], chance: string[] = [];
    for (const act of glance.acts.filter(a => a.command)) {
      const aspects = [...act.aspects, ...Object.entries(as).filter(([, c]) => c?.includes(act.command!))
        .map(([a]) => a as Aspect)];
      const judged = Presses.of(glance, act, aspects.filter(a => this.keeps[a])), read = await this.judge(judged, fork);
      for (const [i, p] of judged.entries()) {
        const { verdict, came, changes } = read[i]!;
        drawn.add(p.aspect);
        if (verdict === 'kept') { continue; }
        if (verdict === 'chance') { chance.push(`${act.label}: drawn ${p.aspect}, not on this roll`); continue; }
        broken.push(`${act.label}: drawn ${p.aspect}, brought none`);
        traces.push(`${act.why} ${act.command} ${JSON.stringify(act.inside ?? [])}\n${came.join(', ')}\n`
          + changes.join('  '));
      }
    }
    return { drawn: [...drawn], broken, traces, chance };
  }
  // Each press done in a copy of the world of its own (an act that bears several aspects once for them all), and
  // whether what came of it keeps the mark.
  static async judge(presses: readonly Pressed[], fork: () => PlaySession | Promise<PlaySession>): Promise<Judged[]> {
    const done = new Map<string, Done>(), out: Judged[] = [], { keeps } = this;
    for (const p of presses) {
      const key = `${p.command} ${p.leaf ?? ''}`, did = done.get(key) ?? await this.done(await fork(), p);
      done.set(key, did);
      const rolled = did.failed || (did.risked && p.aspect === 'danger');
      out.push({ verdict: this.kept(p, did, keeps[p.aspect] ?? []) ? 'kept' : rolled ? 'chance' : 'broken',
        came: [...did.came], changes: did.changes });
    }
    return out;
  }
  // By what the Atlas says keeps it; or, toward somewhere, by coming nearer it: a way onward nearer the unseen it leads
  // on to, some legs off (OR-1502; see LeadsOn), a way along which someone who might join is perceived to where they
  // stand, to be asked (it had been judged by a joining that only asking does: the weir's errand, walked back to the
  // gate-yard where Gesk sits, OR-247), a way to where a sale is to be had by whoever buys being there ("To Holgar's
  // salt-house, to sell the garnet in the spoil", seventy-seven times in a night judged by the coin of a sale not yet
  // made: OR-12458), or nearer to them: a company in a cellar with a stone to sell is led up through the store over it
  // to the green where it is bought (OR-13522).
  private static kept(p: Pressed, did: Done, keeps: readonly string[]): boolean {
    return keeps.some(k => did.came.has(k as ActAnswer)) || (p.reach === 'toward'
      && ((p.aspect === 'companionship' && did.met) || (p.aspect === 'exploration' && did.nearer)
        || (p.aspect === 'payoff' && (did.buys || did.sooner))));
  }
  // How many legs, by the ways known and open to the company, to the nearest place it has not been.
  private static unseen(session: PlaySession): number {
    const c = session.campaign, actor = c.playerActor ?? 'party', here = Knowing.here(c) ?? '';
    const been = VisitedPlaces.of(c, actor);
    return KnownWays.way(c, here, id => !been.has(id), { able: true })?.legs.length ?? Infinity;
  }
  // How many legs so to the nearest shop where something it carries is bought.
  private static shop(session: PlaySession): number {
    const c = session.campaign, shops = new Set(Laden.worth(c).map(s => s.at));
    return shops.size ? KnownWays.way(c, Knowing.here(c) ?? '', id => shops.has(id), { able: true })?.legs.length ?? Infinity
      : Infinity;
  }
  // The act done, and, where it opens onto others, the one within it that the facet is for (unless it was said at the
  // press already: a word a talk is titled by is, OR-2324). Every event the press brought is read (OR-8304: the
  // starstone seam kindled, then the badger in the drift fell on the company, and only the fight's, the press's last,
  // had been read: a wonder woken read as none).
  private static async done(session: PlaySession, p: Pressed): Promise<Done> {
    const c = session.campaign, log = c.history, from = log.length, on = (p.legs ?? 1) > 1, leaf = p.leaf ?? p.command;
    const op = this.op(session, leaf), at = this.at(session, p, { leaf, op });
    const before = on ? this.unseen(session) : 0, toSell = p.reach === 'toward' && p.aspect === 'payoff';
    const shop = toSell ? this.shop(session) : 0;
    await session.command({ key: p.command, quiet: true, unsealed: true });
    if (leaf !== p.command && !this.said(log.slice(from), leaf)) {
      await session.command({ key: leaf, quiet: true, unsealed: true });
    }
    const events = log.slice(from), present = Knowing.of(c).present;
    return { came: ActAnswers.of(events, at), risked: op?.resolve?.name === 'expose', failed: op?.resolve?.name === 'check'
      && events.some(e => e.result === 'failure'), nearer: on && this.unseen(session) < before,
      sooner: toSell && this.shop(session) < shop,
      met: [...Companions.possible(c)].some(w => present.has(w)),
      buys: Knowing.sales(c).some(s => present.has(s.buyer)), changes: events.flatMap(e => e.changes ?? []) };
  }
  // The act a command does, as the rules offer it: by its whole id, which the page's leaves arguments out of.
  private static op(session: PlaySession, command: string): Operator | undefined {
    const c = session.campaign;
    try {
      const id = PlayerView.resolve(c, command);
      return c.offered().find(o => o.id === id);
    } catch { return undefined; }
  }
  private static said(events: readonly CampaignEvent[], c: string): boolean {
    return events.some(e => e.action === c || e.action.startsWith(`${c}(`));
  }
  // What the act is done to: its command's own arguments, and what it is about (change_thing's argument is the way of
  // changing, the cairn mended is its subject); and, of a thing said, the rule it would wake in its hearer (Telling:
  // the reeve, told how Mardle counts the droves, takes his book, OR-8303).
  private static at(session: PlaySession, act: Pressed, { leaf, op }: { leaf: string; op?: Operator }): AnswersAt {
    const c = session.campaign, args = [act.command, leaf].flatMap(x => /\((.*)\)/.exec(x)?.[1]?.split(',') ?? []);
    const company = c.playerActor ?? 'party', wakes = op && Knowing.of(c).moved(op)?.act;
    const on = new Set([...args.map(a => a.trim()), ...act.subject ? [act.subject] : []].filter(a => a !== company));
    const moved = wakes ? (c.module.rules ?? []).find(r => r.id === wakes) : undefined;
    return { company, on, ...moved ? { moved } : {} };
  }
}
