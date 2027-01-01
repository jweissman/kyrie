import { ModuleWriter } from 'kyr-lang';
import { EngineHost } from '../../web/engine/engine-host';
import type { PlaySession } from '../../src/session/play-session';
import { PlayerView } from '../../src/presentation/player-view';
import { GeneratedWorld } from './generated';
import { Glanced } from './glanced';

// A life of the reference country made by the page's own making, step by step, and walked by its rows (OR-11388).
export class MadeLife {
  private constructor(readonly s: PlaySession, readonly g: Glanced) {}
  static async made(steps: Record<string, string>): Promise<MadeLife> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'world', seed: 's0' });
    for (const [step, value] of Object.entries(steps)) { await host.handle({ kind: 'creation', step, value } as never); }
    await host.handle({ kind: 'set-out', opening: 'none' } as never);
    await host.letGo();
    return new MadeLife(host.played!, Glanced.of(host.played!));
  }
  offers(act: string): string[] {
    return PlayerView.choices(this.s.campaign).filter(r => r.choice.id.includes(act)).map(r => r.choice.name);
  }
  sold(): boolean { return PlayerView.choices(this.s.campaign).some(r => /^Buy /.test(r.choice.name)); }
  id(act: string): string {
    const row = PlayerView.choices(this.s.campaign).find(r => r.choice.id.includes(act));
    if (!row) { throw new Error(`No ${act} among ${PlayerView.choices(this.s.campaign).map(r => r.choice.id).join(' ')}`); }
    return row.choice.id;
  }
  // What is said as an act is done, whole.
  async does(act: string): Promise<string> {
    await this.g.perform(this.id(act));
    return (this.g.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
  }
  async to(room: string): Promise<void> { await GeneratedWorld.travel(this.s, `s1_${room}`); this.g.look(); }
  // Whoever is there is spoken to, and what they say of it; and left.
  talks(who: string): Promise<string> { return this.does(`talk_to(region__s1_${who})`); }
  async leaves(): Promise<void> { await this.g.perform(this.id('take_leave(')); }
  holds(name: string, ...args: string[]): boolean {
    return this.s.campaign.world.test(ModuleWriter.call(name, ...args));
  }
}
