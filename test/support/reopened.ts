import { Tiny } from './tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { PlayerFrame } from '../../src/presentation/player-frame';
import type { Message } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';

// A small game played by a host that keeps it, and opened from what it kept, as the page opened again does.
export class Reopened {
  readonly posted: Extract<Message, { kind: 'saved' }>[] = [];
  readonly host = new EngineHost(m => { if (m.kind === 'saved') { this.posted.push(m); } });
  static async begun() {
    const t = await Tiny.start(`
      Place lane "the lane" is room at 0, 0 outdoors.
      Place hall "the hall" is room at 1, 0.
      Passage door "the door" is door between lane and hall taking 2 minutes.
      Company party "You" of 1 at lane.
      Action peg "Take a lantern from the peg" at hall {
        Time 1. On success { Give lantern to actor. } Result "Taken.". }`,
    { horizon: ['belongings'] }), r = new Reopened();
    (r.host as unknown as { session: PlaySession }).session = t.session;
    return r;
  }
  static async opened(saved: string, world: string) {
    const r = new Reopened();
    await r.host.handle({ kind: 'resume', saved, world });
    return r;
  }
  get session(): PlaySession { return this.host.played!; }
  // An act, and the game kept after it (EngineHost.saving: once its frame has gone).
  async act(name: RegExp) {
    const row = PlayerFrame.of(this.session.campaign).rows.find(r => name.test(r.choice.name))!;
    const kept = this.posted.length;
    await this.host.handle({ kind: 'perform', command: row.choice.id });
    for (let i = 0; i < 200 && this.posted.length === kept; i++) { await Bun.sleep(5); }
  }
}
