import type { Operator } from 'kyr-lang';
import type { PlaySession } from '../session/play-session';
import { ActAnswers, type ActAnswer, type AnswersAt } from '../campaign/act-answers';
import type { CampaignEvent } from '../campaign/campaign-types';
import { PresentationResources } from '../ports/presentation-resources';
import { AtlasRead } from '../presentation/atlas-read';
import { Companions } from '../presentation/companions';
import { VisitedPlaces } from '../presentation/visited-places';
import { KnownWays } from '../presentation/known-ways';
import type { Aspect, Glance, Promoted } from '../presentation/glance-types';
import { Knowing } from '../presentation/knowing';
import { PlayerView } from '../presentation/player-view';

// Whether each facet a glance draws is kept by what its act does (promise fidelity: the owner, 15 November). The act
// is done in a fresh copy of the world, and an opener's facet by the act within it that it is for; what came of it is
// read as the engine types it (ActAnswers), never from anything said, and held to what the setting's Atlas says keeps
// that aspect (Keeps, data/rules/atlas.mercy; OR-10740). Instruments only: nothing here is shown.
// traces: for each promise broken, what the act was drawn for (its why), what it does, and what came of it. chance:
// what a check that failed did not bring on the one roll a copy of the world replays (its promise is its success's).
export interface Fidelity { drawn: Aspect[]; broken: string[]; traces: string[]; chance: string[] }
// An act done in a copy of the world: what came of it, whether it was a check that failed, whether it brought the
// company nearer the unseen, or to someone who might join; and its changes, for a trace.
interface Done { came: ReadonlySet<ActAnswer>; failed: boolean; nearer: boolean; met: boolean; changes: string[] }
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
    const { keeps } = this;
    for (const act of glance.acts.filter(a => a.command)) {
      const aspects = [...act.aspects, ...Object.entries(as).filter(([, c]) => c?.includes(act.command!))
        .map(([a]) => a as Aspect)], done = new Map<string, Done>();
      for (const aspect of aspects.filter(a => keeps[a])) {
        drawn.add(aspect);
        const leaf = this.leaf(act, aspect), did = done.get(leaf) ?? await this.done(await fork(), act, leaf);
        done.set(leaf, did);
        if (this.kept(aspect, did, keeps[aspect]!)) { continue; }
        if (did.failed) { chance.push(`${act.label}: drawn ${aspect}, not on this roll`); continue; }
        broken.push(`${act.label}: drawn ${aspect}, brought none`);
        traces.push(`${act.why} ${act.command} ${JSON.stringify(act.inside ?? [])}\n${[...did.came].join(', ')}\n`
          + did.changes.join('  '));
      }
    }
    return { drawn: [...drawn], broken, traces, chance };
  }
  // By what the Atlas says keeps it; or, along a way, by coming nearer what it leads to: a way onward the unseen it
  // leads on to (OR-1502; see LeadsOn), a way along which someone who might join is perceived where they stand, to be
  // asked (it had been judged by a joining that only asking does: the weir's errand, walked back to the gate-yard where
  // Gesk sits, OR-247).
  private static kept(aspect: Aspect, did: Done, keeps: readonly string[]): boolean {
    return keeps.some(k => did.came.has(k as ActAnswer)) || (aspect === 'companionship' && did.met)
      || (aspect === 'exploration' && did.nearer);
  }
  // The act an aspect is for: the one within an opener that bears it, else the act itself.
  private static leaf(act: Promoted, aspect: Aspect): string {
    return act.inside?.find(i => i.aspects.includes(aspect))?.command ?? act.command!;
  }
  // How many legs, by the ways known and open to the company, to the nearest place it has not been.
  private static unseen(session: PlaySession): number {
    const c = session.campaign, actor = c.playerActor ?? 'party', here = Knowing.here(c) ?? '';
    const been = VisitedPlaces.of(c, actor);
    return KnownWays.way(c, here, id => !been.has(id), { able: true })?.legs.length ?? Infinity;
  }
  // The act done, and, where it opens onto others, the one within it that the facet is for (unless it was said at the
  // press already: a word a talk is titled by is, OR-2324). Every event the press brought is read (OR-8304: the
  // starstone seam kindled, then the badger in the drift fell on the company, and only the fight's, the press's last,
  // had been read: a wonder woken read as none).
  private static async done(session: PlaySession, act: Promoted, leaf: string): Promise<Done> {
    const c = session.campaign, log = c.history, from = log.length, leads = act.why === 'leads';
    const op = this.op(session, leaf), at = this.at(session, act, { leaf, op });
    const before = leads ? this.unseen(session) : 0;
    await session.command({ key: act.command!, quiet: true, unsealed: true });
    if (leaf !== act.command && !this.said(log.slice(from), leaf)) {
      await session.command({ key: leaf, quiet: true, unsealed: true });
    }
    const events = log.slice(from), present = Knowing.of(c).present;
    return { came: ActAnswers.of(events, at), failed: op?.resolve?.name === 'check'
      && events.some(e => e.result === 'failure'),
      nearer: leads && this.unseen(session) < before,
      met: [...Companions.possible(c)].some(w => present.has(w)), changes: events.flatMap(e => e.changes ?? []) };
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
  private static at(session: PlaySession, act: Promoted, { leaf, op }: { leaf: string; op?: Operator }): AnswersAt {
    const c = session.campaign, args = [act.command!, leaf].flatMap(x => /\((.*)\)/.exec(x)?.[1]?.split(',') ?? []);
    const company = c.playerActor ?? 'party', wakes = op && Knowing.of(c).moved(op)?.act;
    const on = new Set([...args.map(a => a.trim()), ...act.subject ? [act.subject] : []].filter(a => a !== company));
    const moved = wakes ? (c.module.rules ?? []).find(r => r.id === wakes) : undefined;
    return { company, on, ...moved ? { moved } : {} };
  }
}
