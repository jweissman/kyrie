import { expect } from 'bun:test';
import { EntityIndex } from 'kyr-lang';
import { Crossing } from '../../src/campaign/crossing';
import { PendingPlacements } from '../../src/campaign/pending-placements';
import { Digest } from '../../src/session/digest';
import type { PlaySession } from '../../src/session/play-session';
import { EngineHost } from '../../web/engine/engine-host';
import { AtOnce } from './at-once';

// What one press asked of the world held back: what it needs itself, the fewest another act offered with it needs, and
// what was taken up before it was done.
interface Asked { readonly needs: readonly string[]; readonly few: readonly string[]; readonly took: readonly string[] }
// The ways of a new life pressed on the page itself, one upon another, as soon as each frame is there. What stands in a
// place is asked of the world and not named here, for every new building adds to it; and a press that needs none takes
// the fewest of another along however many they are, the most it may being test/small/held-settles's.
export class PressedOn {
  static async ways(world: string, ways: readonly (readonly [door: string, to: string])[]): Promise<Asked[]> {
    const { along } = PendingPlacements;
    PendingPlacements.along = Infinity;
    try { return await this.pressed(world, ways); } finally { PendingPlacements.along = along; }
  }
  // What each needs is asked while nothing is being taken up: before the page has the life, and as a frame is there.
  private static async pressed(world: string, ways: readonly (readonly [string, string])[]): Promise<Asked[]> {
    const life = await AtOnce.life(world), again = life.copy(), out: Asked[] = [];
    const host = new EngineHost(() => undefined);
    let asked = this.asked(life, ways[0]![1]);
    host.adopt(life);
    await Bun.sleep(20);
    expect([life.acting, life.transcript.steps.length]).toEqual([true, 0]);
    for (const [i, [door, to]] of ways.entries()) {
      const from = life.transcript.steps.length, next = ways[i + 1];
      await host.handle({ kind: 'perform', command: `go(${door},${to})` });
      out.push({ ...asked, took: life.transcript.steps.slice(from).flatMap(x => this.taken(x.command)) });
      if (next) { asked = this.asked(life, next[1]); }
    }
    // They come as the player reads, and the record plays again to the same game.
    await Bun.sleep(20);
    await host.handle({ kind: 'idle' });
    await host.letGo();
    expect(AtOnce.held(life)).toBe(0);
    await again.replay(life.transcript.steps);
    expect(Digest.of(again.campaign)).toBe(Digest.of(life.campaign));
    return out;
  }
  private static asked({ campaign }: PlaySession, to: string): Pick<Asked, 'needs' | 'few'> {
    const needs = PendingPlacements.needs(campaign), some = [...needs.values()].filter(x => x.length > 0);
    const way = campaign.offered().find(a => a.id.startsWith('go(') && Crossing.whither(a) === to);
    expect([to, EntityIndex.of(campaign.module.entities).byId.has(to), !!way]).toEqual([to, true, true]);
    return { needs: needs.get(way!.id)!, few: some.sort((a, b) => a.length - b.length)[0] ?? [] };
  }
  private static taken(command: string): string[] {
    return command.startsWith('take-up:') ? command.slice('take-up:'.length).split(',') : [];
  }
}
