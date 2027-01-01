import { PlaceQuestion } from '../../src/frame/place-question';
import { EngineHost } from '../../web/engine/engine-host';
import { Fold } from '../../src/presentation/fold';
import { Creation } from '../../web/engine/creation';
import { AimContinuity } from '../../src/presentation/aim-continuity';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import type { Frame } from '../../src/creation/protocol';
import type { Choice } from '../../src/presentation/choice-list';
import { Walked } from './walked';

// A player who follows the gold and nothing else (the owner, 28 November, afternoon: "I still feel like I'm wandering
// and can't find a dungeon"; OR-2036, OR-2130): a life begun as the page's creation begins one, by the origin chosen,
// on the page's own host, then at every frame the one row of the question drawn in the aim's gold (at the place, in a
// talk, or inside a thing's opener drawn gold); where none is, the aim to take up (the page's "take it up as your aim"
// row, the player's own choice: nothing is followed for them); and in a talk that has nothing gold, leaving it. No row
// is ever chosen for its words. Where an aim held waits to be taken up till what is here is settled, or a step away
// (DR-501: the robbers on the road, 28 December), the row the page lights (DR-502). Each act is logged, and where
// nothing leads on, what the page drew there.
export interface Followed { origin: string; reached: boolean; acts: number; log: string[]; stopped?: string }
export class GoldFollower {
  static readonly most = 30;
  // The origins the creation page offers on a seed, as it offers them.
  static async offered(seed: string): Promise<string[]> {
    const setting = await new Creation().generate(seed, undefined, NodeBundleSource.shared);
    return (setting.origins ?? []).map(o => o.id);
  }
  // Whether the company stands in the deep: in the founder's vault under a village's church, whose wall opens on it
  // (Village.crypt, DR-510: every reason but the debt goes in by it), past whatever holds the way there; on the stair
  // under the fallen stones, its mouth (RegionWoods); or in a room of it.
  static deep(f: Frame): boolean { return this.down(f.screen.place.id); }
  static down(place: string): boolean { return /_(ud(_|$)|crypt_vault$)/.test(place); }
  // One host to a country, a life after another on it, as New Game begins one: the country drawn once for them all, a
  // life's beginning at half the time (OR-11338).
  private static kept?: { seed: string; host: EngineHost };
  private static host(seed: string): EngineHost {
    if (this.kept?.seed !== seed) { this.kept = { seed, host: new EngineHost(() => undefined) }; }
    return this.kept.host;
  }
  // each: every frame the follower stands before, for a property held at every one (OR-7814).
  static async walk(seed: string, origin: string, most = this.most, each?: (f: Frame) => void): Promise<Followed> {
    const host = this.host(seed), log: string[] = [], seen = new Map<string, number>();
    // The town's gold thread; contested openings are proved by the-contested-opening pin.
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed, origin, opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    for (let acts = 0; acts <= most; acts++) {
      each?.(f);
      if (this.deep(f)) { return { origin, reached: true, acts, log }; }
      const pick = this.pick(f) ?? this.fight(f);
      if (!pick || acts === most) {
        const stopped = `at ${f.screen.place.name}: ${this.drawn(f)}`;
        return { origin, reached: false, acts, log, stopped };
      }
      // The same row at the same place a third time: the gold has led round (OR-417), and nothing leads on.
      const key = `${f.screen.place.id}|${pick.command}`, n = (seen.get(key) ?? 0) + 1;
      seen.set(key, n);
      if (n > 2) {
        return { origin, reached: false, acts, log, stopped: `led round at ${f.screen.place.name}: ${pick.label}` };
      }
      log.push(`${acts + 1}. ${f.screen.place.name}${f.question?.talk ? ' (talk)' : ''}: ${pick.label}`);
      const c = pick.command!;
      Walked.drawn(f.screen, c);
      f = await Walked.fought(host, c);
    }
    return { origin, reached: false, acts: most, log };
  }
  // The rows the question draws, each with the tone of its mark, an opener's rows as the menu holds them.
  static rows(f: Frame): { row: Choice; tone?: string }[] {
    // The place's rows and its controls (see more, Back), as every client draws them (PlaceQuestion.drawn).
    const q = f.question, talk = q?.talk, rows = talk ? talk.rows : q?.place ? PlaceQuestion.drawn(q.place) : [];
    const marks = talk ? talk.marks : q?.place?.marks ?? {};
    // An opener's rows as the menu holds them: in its sections and the scene's subjects (a thing to look at).
    const all = [...f.question!.resting!.choices, ...f.question!.resting!.sections.flatMap(x => x.choices),
      ...f.question!.resting!.scene.subjects.flatMap(x => x.choices)];
    const full = new Map(this.flat(all).filter(c => c.children?.length || c.command).map(c => [c.id, c]));
    return this.flat(rows).map(r => ({ row: full.get(r.id) ?? r, tone: Fold.mark(marks[r.id] ?? [], true)?.tone }));
  }
  // The row that takes up the aim offered, by itself or as the way out of here that is its step (HeldWay).
  static taking(f: Frame): Choice | undefined {
    const { choice } = f.leaf.glance?.acts.find(a => a.why === 'held') ?? {};
    return this.rows(f).find(x => !!choice && x.row.id === choice)?.row;
  }
  static pick(f: Frame): Choice | undefined {
    const rows = this.rows(f), gold = rows.filter(x => x.tone === 'gold');
    const act = gold.find(x => x.row.command && !x.row.command.startsWith('focus:'))?.row;
    const opener = gold.find(x => !x.row.command && x.row.children?.length)?.row;
    const inside = opener ? this.flat(opener.children!).filter(c => c.command) : [];
    const within = inside.find(c => Fold.mark(f.question?.marks?.within[c.id] ?? [], true)?.tone === 'gold') ?? inside[0];
    const page = gold.find(x => x.row.command?.startsWith('focus:'))?.row;
    const follow = this.taking(f);
    return act ?? within ?? page ?? follow ?? this.leave(f) ?? this.lit(f);
  }
  // What a talk is left by, a row of it or not (TalkAsked.dismiss, DR-332).
  static leave(f: Frame): Choice | undefined { return f.question?.talk?.dismiss; }
  private static lit(f: Frame): Choice | undefined {
    const at = f.leaf.glance?.continuance, place = f.question?.place;
    const waits = at && 'said' in at && [AimContinuity.unfollowed, AimContinuity.noted].includes(at.said ?? '');
    return waits && place ? this.flat(place.rows).find(r => r.id === place.lit && r.command) : undefined;
  }
  // No fight is gold (AimAnswer.grave). Where the page says that the one here stands in the aim's way or warns the
  // company off, and the fight is one it is told it likely wins, a hard one too (LedFight leads into it, and its words
  // say so of one alone since OR-14025), it is the player's to take, and a walk (walk) takes it.
  static fight(f: Frame): Choice | undefined {
    const at = f.leaf.glance?.continuance;
    return at?.kind !== 'frontier' ? undefined : this.rows(f).find(x => x.row.command?.startsWith('attack(')
      && /^(easily won|should be won|a hard fight)/.test(x.row.note ?? ''))?.row;
  }
  private static drawn(f: Frame): string {
    return this.rows(f).map(x => `${x.row.label}${x.tone ? ` (${x.tone})` : ''}`).join(' | ');
  }
  private static flat(cs: readonly Choice[]): Choice[] { return cs.flatMap(c => [c, ...this.flat(c.children ?? [])]); }
}
