#!/usr/bin/env bun
import '../../src/boot/preload';
import { writeFileSync } from 'node:fs';
import { Earned } from 'kyr-lang';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { Invariants, type Violation } from '../../src/autoplay/invariants';
import { PlayerFrame } from '../../src/presentation/player-frame';
import type { PlaySession } from '../../src/session/play-session';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import { HonestPlayer } from '../../test/support/honest-player';
import { QuantityOrigins } from '../quantity/origins';

// No gamebreaker in the first fifteen minutes of play (the owner, 4 December: "encode the reasons for any subpar
// experiences I have as components of the metric (ie 'no gamebreakers', ie no p0/p1 in first 15m of play)"; OR-7493).
// The golden walk and a life of each origin creation offers on the reference seed, followed by the page's own leads
// (HonestPlayer), are played for their first presses, a quarter hour of a player's time at about thirty seconds a
// press, and every press is held to the invariants the autoplay runs keep (src/autoplay/invariants.ts), each named by
// the P0/P1 class it is: a softlock (nothing offered, or no one standing and the game going on), an act that lies (it
// told nothing, or took other than the time it said), a blank row (a selectable row with no words), lost state (a
// creature the rules forbid, or a game kept and opened again that differs). The reading is the count, held to fall to
// none; the health page scores it pass or fail by the walk.
//   bun scripts/health/opening.ts [out.json]
export type Gamebreaker = 'softlock' | 'lies' | 'blank' | 'lost';
export interface Broken { walk: string; press: number; kind: Gamebreaker; message: string }
export interface Opening { at: string; presses: number; walks: string[]; broken: Broken[] }

export class OpeningWalks {
  static readonly presses = 30;
  // Kept and opened again every so many presses, as the autoplay runs keep a game.
  static readonly keep = 10;
  static readonly classes: Record<Violation['kind'], Gamebreaker> = { softlock: 'softlock', party: 'softlock',
    silent: 'lies', time: 'lies', creature: 'lost', roundtrip: 'lost', faces: 'lost' };
  static check(s: PlaySession, press: number): Violation[] {
    const event = s.campaign.history.at(-1);
    const blank = s.campaign.running ? PlayerFrame.of(s.campaign).rows.filter(r => !r.choice.name?.trim()) : [];
    // In a fight the fight's own rows are offered (the frame's are the scene's), so a softlock is read outside one.
    return [...Invariants.creatures(s), ...s.campaign.fighting ? [] : Invariants.offered(s), ...Invariants.party(s),
      ...event && press > 0 ? Invariants.told(event) : [],
      ...press % this.keep === this.keep - 1 ? Invariants.roundtrip(s) : [],
      ...blank.map(() => ({ kind: 'softlock' as const, message: 'blank' }))];
  }
  static broken(walk: string, press: number, vs: Violation[]): Broken[] {
    return vs.map(v => ({ walk, press, message: v.message,
      kind: v.message === 'blank' ? 'blank' as const : this.classes[v.kind] }));
  }
  static async golden(): Promise<Broken[]> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    Earned.grant(journey.session.campaign);
    const r = new Runner(journey.session), out: Broken[] = [];
    r.said();
    const lines = GoldenWalk.lines().slice(0, this.presses);
    for (let i = 0; i < lines.length && journey.session.campaign.running; i++) {
      try { await AsMeant.ask(r, lines[i]!); } catch (error) {
        out.push({ walk: 'golden', press: i, kind: 'softlock', message: (error as Error).message.slice(0, 120) });
        break;
      }
      out.push(...this.broken('golden', i, this.check(journey.session, i)));
    }
    return out;
  }
  static async origin(origin: string): Promise<Broken[]> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', QuantityOrigins.as,
      '--origin', origin]));
    const s = journey.session, h = new HonestPlayer(s), walk = `origin ${origin}`;
    const out = this.broken(walk, 0, this.check(s, 0));
    for (let i = 1; i <= this.presses && s.campaign.running; i++) {
      const ok = await h.step().catch((error: Error) => {
        out.push({ walk, press: i, kind: 'softlock', message: error.message.slice(0, 120) });
        return false;
      });
      if (!ok) { break; }
      out.push(...this.broken(walk, i, this.check(s, i)));
    }
    return out;
  }
  static async run(): Promise<Opening> {
    const origins = await QuantityOrigins.offered('s0'), broken = await this.golden();
    for (const o of origins) { broken.push(...await this.origin(o)); }
    return { at: new Date().toISOString(), presses: this.presses, walks: ['golden', ...origins], broken };
  }
}

if (import.meta.main) {
  const o = await OpeningWalks.run(), out = process.argv[2];
  if (out) { writeFileSync(out, `${JSON.stringify(o, null, 1)}\n`); }
  console.log(`${o.broken.length} gamebreakers in the first ${o.presses} presses of ${o.walks.length} walks`);
  for (const b of o.broken) { console.log(`  ${b.walk} press ${b.press}: ${b.kind}, ${b.message}`); }
}
