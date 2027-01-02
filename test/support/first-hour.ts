import { EngineHost } from '../../web/engine/engine-host';
import type { CreationState } from '../../web/engine/engine-creation';
import type { PlaySession } from '../../src/session/play-session';
import { PlayerView } from '../../src/presentation/player-view';
import { Canon } from '../../src/canon/canon';
import { HonestPlayer } from './honest-player';
import { LedAgain } from '../../src/presentation/led-again';
import type { Frame } from '../../src/creation/protocol';
import { GoldFollower } from './gold-follower';
import { Walked } from './walked';

// A calling's first hour in the reference game (the owner, 28 November, "really dialing things back": a human of four
// callings, no perk; the core of a playable experience). The life is made as the page makes it, by the engine's own
// creation on the reference seed (EngineHost: the world, each step, set out), the calling chosen and the rest left as
// the making draws it, the reason for coming the world's own; then followed by the page's leads alone (HonestPlayer,
// the gold-follower) for so many moves: through the town, up into the old woods and down under the fallen stones. What
// is read: the steps creation asked and the callings it offered, the move at which the company first stood in the deep
// (GoldFollower.down: the vault under the church that opens on it, or the stair under the fallen stones), and at that
// stair or past it, whether it stands at the end, every row it was offered on the way (by its words), and the
// techniques and spells the one who plays used in its fights.
export interface Hour {
  asked: string[]; callings: string[]; life: string[]; deep: number | null; stair: number | null; standing: boolean;
  offered: Set<string>; used: Map<string, number>; log: string[];
  // The one who plays as the walk ends: their hit points of their most, and whether the game still runs.
  hp: [number, number]; running: boolean;
  // Where the company stood before each move; and each way the page led with again from where it had led with it
  // before, for whatever reason, nothing having happened since (LedAgain's mark: OR-2096, OR-2430), as the place and
  // the way's words. Something come since moves the mark (the dead of the mound come up the passage: the way back
  // from them).
  places: string[]; round: string[];
  // Where the walk ended: the place its last move brought the company to, whether or not anyone stood after it.
  end: string;
  // Their power points of their most after every move (a mystic's: none for a calling without them).
  points: [number, number][];
}
export type Moves = number | { most: number; until?: (places: readonly string[]) => boolean };
export class FirstHour {
  static readonly seed = 's0';
  // opening: 'none', a spec whose claim is the town's or the deep's begins without one whatever its country keeps (7
  // December); 'oubliette', one whose claim is that opening's begins there, as the condemned do.
  static async made(calling: string, opening?: 'none' | 'oubliette', seed = this.seed): Promise<{ s: PlaySession; state: CreationState }> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'world', seed });
    const first = await host.handle({ kind: 'creation' }) as CreationState;
    const state = await host.handle({ kind: 'creation', step: 'calling', value: calling }) as CreationState;
    const f = await host.handle({ kind: 'set-out', ...opening ? { opening } : {} }) as Frame;
    if (opening !== 'none') { await this.opened(host, f); }
    // The session is played from here by whoever asked for it, with no page between: the host lets go of it, or what it
    // does while a player reads (fights reckoned ahead, countries drawn ahead) runs on beside the whole walk, for
    // nobody (OR-14283).
    await host.letGo();
    return { s: host.played!, state: { ...state, steps: first.steps } };
  }
  // A life begun in the oubliette (every reference life's beginning, 6 to 28 December; the condemned's since, OR-10895)
  // is walked first by its gold alone, as the contested opening's pin walks it (Walked.fought), to its release; the
  // hour, and its dozen moves to the stair, are counted from there. One begun on the road is there already.
  static async opened(host: EngineHost, frame: Frame): Promise<void> {
    let f = frame;
    for (let acts = 0; acts < 40; acts++) {
      if (!f.screen.aims?.find(a => a.followed)?.id.startsWith('oubliette__')) { return; }
      const gilt = GoldFollower.rows(f).filter(x => x.tone === 'gold');
      const gold = gilt.find(x => x.row.command)?.row ?? gilt.flatMap(x => x.row.children ?? []).find(c => c.command);
      // The yard lost (a bout: whoever goes down first is beaten), nothing is gold; the life goes down the ford road
      // as a player beaten there would (or the way into it the page draws), the opening left behind.
      const ways = GoldFollower.rows(f).filter(x => /^To /.test(x.row.label));
      const road = (ways.find(x => /^To the road into /.test(x.row.label)) ?? ways[0])?.row.command;
      if (!gold?.command && road) { await Walked.fought(host, road); return; }
      if (!gold?.command) {
        throw new Error(`The oubliette walked by gold: nothing gold at ${f.screen.place.name}: ${GoldFollower.rows(f).map(x => x.row.label).join(" | ")}`);
      }
      f = await Walked.fought(host, gold.command);
      if (!GoldFollower.rows(f).length) { f = await host.handle({ kind: 'unbind' }) as Frame; }
    }
    throw new Error('The oubliette walked by gold: not released in forty acts');
  }
  // Words to a band that could fail, as the page offers them ("Ask the robbers' captain to let you by · an even
  // chance").
  static readonly words = /^(Ask .+ to let you by|Warn .+ off|Pretend to .+ you are after the same thing)\b/;
  // failing: whether words to a band the page leads with fail, whatever the die would say (OR-2091: the robbers'
  // captain's parley, led at an even chance, had killed a thief and a monk when it failed).
  // moves: how many, or the most there may be and where they end before it, by the places stood in so far: once what is
  // asked of the walk is seen.
  static async walk(calling: string, moves: Moves = 40, failing = false, seed = this.seed): Promise<Hour> {
    const { most, until } = typeof moves === 'number' ? { most: moves, until: undefined } : moves;
    const { s, state } = await this.made(calling, undefined, seed), c = s.campaign, h = new HonestPlayer(s);
    const offered = new Set<string>(), used = new Map<string, number>(), points: [number, number][] = [];
    const stones = c.module.entities.find(e => /_wood_stones$/.test(e.id))?.id ?? '';
    const stair = stones.replace(/_wood_stones$/, '_ud');
    let at: number | null = null, deep: number | null = null;
    const places: string[] = [], round: string[] = [], ways = new Set<string>();
    for (let i = 0; i < most && c.running; i++) {
      // A turn of the loop, or no limit of a spec's could stop a walk: nothing else here waits on anything.
      await Bun.sleep(0);
      for (const r of PlayerView.frameRows(c)) { offered.add(r.choice.name); }
      const here = c.world.one('at', 'party') ?? '', lead = h.glanced.glance.acts[0];
      places.push(here);
      if (until?.(places)) { break; }
      if (lead?.command && PlayerView.only(c, new Set(['go'])).some(r => r.choice.id === lead.command)) {
        const way = `${here}|${lead.command}|${LedAgain.of(c).mark}`;
        if (ways.has(way)) { round.push(`${here}: ${lead.label}`); }
        ways.add(way);
      }
      if (GoldFollower.down(here)) { deep ??= i; }
      if (at === null && stair && (here === stair || here.startsWith(`${stair}_`))) { at = i; }
      const forced = failing && this.words.test(h.glanced.glance.acts[0]?.label ?? '');
      if (forced) { c.forced = 'fail'; }
      const from = c.history.length, ok = await h.step();
      if (forced) { c.forced = undefined; }
      for (const x of c.history.slice(from).flatMap(e => e.combat)) {
        if (x.type === 'action' && x.command.actor === c.readout.partyIds[0]) {
          used.set(x.command.ability, (used.get(x.command.ability) ?? 0) + 1);
        }
      }
      const me = c.readout.creatures.find(x => x.id === c.readout.partyIds[0])!;
      points.push([me.state.mana, me.base.maxMana]);
      if (!ok) { break; }
    }
    const you = c.fighters.find(f => f.id === c.readout.partyIds[0]);
    const callings = state.steps.find(x => x.id === 'calling')?.cards.map(x => x.id) ?? [];
    return { asked: state.steps.map(x => x.id), callings, life: state.life, deep, stair: at,
      standing: c.running && (you?.hp ?? 0) > 0, offered, used, log: h.log, hp: [you?.hp ?? 0, you?.maxHp ?? 0],
      running: c.running, places, round, points, end: c.world.one('at', 'party') ?? '' };
  }
  // The spells among what was used.
  static spells(used: Map<string, number>): string[] {
    return [...used.keys()].filter(id => !!Canon.abilities[id]?.spell);
  }
}
