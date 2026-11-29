import { EngineHost } from '../../web/engine/engine-host';
import type { CreationState } from '../../web/engine/engine-creation';
import type { PlaySession } from '../../src/session/play-session';
import { PlayerView } from '../../src/presentation/player-view';
import { Canon } from '../../src/canon/canon';
import { HonestPlayer } from './honest-player';

// A calling's first hour in the reference game (the owner, 28 November, "really dialing things back": a human of four
// callings, no perk; the core of a playable experience). The life is made as the page makes it, by the engine's own
// creation on the reference seed (EngineHost: the world, each step, set out), the calling chosen and the rest left as
// the making draws it, the reason for coming the world's own; then followed by the page's leads alone (HonestPlayer,
// the gold-follower) for so many moves: through the town, up into the old woods and down under the fallen stones. What
// is read: the steps creation asked and the callings it offered, the move at which the company first stood at the stair
// under the fallen stones, whether it stands at the end, every row it was offered on the way (by its words), and the
// techniques and spells the one who plays used in its fights.
export interface Hour {
  asked: string[]; callings: string[]; life: string[]; stair: number | null; standing: boolean;
  offered: Set<string>; used: Map<string, number>; log: string[];
  // The one who plays as the walk ends: their hit points of their most, and whether the game still runs.
  hp: [number, number]; running: boolean;
  // Their power points of their most after every move (a mystic's: none for a calling without them).
  points: [number, number][];
}
export class FirstHour {
  static readonly seed = 's0';
  static async made(calling: string): Promise<{ s: PlaySession; state: CreationState }> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'world', seed: this.seed });
    const first = await host.handle({ kind: 'creation' }) as CreationState;
    const state = await host.handle({ kind: 'creation', step: 'calling', value: calling }) as CreationState;
    await host.handle({ kind: 'set-out' });
    return { s: host.played!, state: { ...state, steps: first.steps } };
  }
  static async walk(calling: string, moves = 40): Promise<Hour> {
    const { s, state } = await this.made(calling), c = s.campaign, h = new HonestPlayer(s);
    const offered = new Set<string>(), used = new Map<string, number>(), points: [number, number][] = [];
    const stones = c.module.entities.find(e => /_wood_stones$/.test(e.id))?.id ?? '';
    const stair = stones.replace(/_wood_stones$/, '_ud');
    let at: number | null = null;
    for (let i = 0; i < moves && c.running; i++) {
      for (const r of PlayerView.choices(c)) { offered.add(r.choice.name); }
      const here = c.world.one('at', 'party') ?? '';
      if (at === null && stair && (here === stair || here.startsWith(`${stair}_`))) { at = i; }
      const from = c.history.length, ok = await h.step();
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
    return { asked: state.steps.map(x => x.id), callings, life: state.life, stair: at,
      standing: c.running && (you?.hp ?? 0) > 0, offered, used, log: h.log, hp: [you?.hp ?? 0, you?.maxHp ?? 0],
      running: c.running, points };
  }
  // The spells among what was used.
  static spells(used: Map<string, number>): string[] {
    return [...used.keys()].filter(id => !!Canon.abilities[id]?.spell);
  }
}
