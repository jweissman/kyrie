import type { Entry, Message, SaveSummary } from '../../src/creation/protocol';
import type { World } from 'kyr-lang';
import { BuildStamp } from '../../src/session/build-stamp';
import { PlaySession, type SessionCheckpoint } from '../../src/session/play-session';
import { Frontier } from '../../src/world/frontier';
import { Scenarios } from '../scenarios';
import { KeptGame, type KeptState } from './kept-game';
import { SaveCodec } from './save-codec';
import { type HeldWorld, WorldKeying } from './world-keying';

// A kept game or a save file as opened: its session, the world the host holds it kept in, the frontier it goes on past
// its edges by, and the page's telling of it.
export interface Reopening { session: PlaySession; held: HeldWorld | undefined; frontier: Frontier | undefined;
  log: Entry[]; bound: string | undefined; state: KeptState | undefined }
// What a game is kept with beside its checkpoint: its telling, its life (LifeNotes) and where it was bound for.
interface Beside { log: Entry[]; life: string; bound?: string | undefined; summary: SaveSummary;
  live: World }
export class KeptLife {
  // The country a generated game goes on into past its edges.
  static beyond(seed: string, terrain?: string): Frontier {
    return new Frontier(seed, Scenarios.source(), terrain ? { region: { terrain } } : {});
  }
  // Parsed here for this alone, it is handed over; one this very build kept (state and world) is not checked again.
  // One kept by another build is checked as it is opened, and if it cannot be, the player is told why.
  static opened({ parsed, part }: Awaited<ReturnType<typeof KeptGame.opened>>): Reopening {
    const saved = KeptGame.join(parsed, part), state = KeptGame.state(parsed) ? parsed : undefined;
    const trusted = state?.build === BuildStamp.current && !!state;
    const session = this.resumed(parsed, saved.checkpoint, trusted);
    // The world it came with is kept already: known by the same key, and by the module the campaign now holds.
    // One another build kept is keyed and kept again, as this one writes it.
    const held = trusted && part
      ? { ...KeptGame.taken(state.world, part, session.checkpoint(true).save), kept: true } : undefined;
    const t = saved.checkpoint.transcript;
    return { session, held, state, bound: saved.bound,
      frontier: Frontier.generated(t.scenario) ? this.beyond(t.seed, t.drawn?.terrain) : undefined,
    log: (saved.log ?? []).map((e, i) => ({ ...e, id: e.id ?? i, notes: e.notes ?? [] })) };
  }
  // A save file, saying which build made it.
  static file(session: PlaySession, log: Entry[], bound?: string): string {
    return JSON.stringify({ build: BuildStamp.current, checkpoint: session.checkpoint(true), log,
      ...bound ? { bound } : {} });
  }
  // A game as it goes to the page to be kept: its state, and its world until the page says it has that (see
  // WorldKeying.acknowledged).
  static async sending(session: PlaySession, checkpoint: SessionCheckpoint, world: HeldWorld,
    { log, life, bound, summary, live }: Beside): Promise<Message & { kind: 'saved' }> {
    const save = session.spend('checkpoint', () => JSON.stringify({ ...KeptGame.split(checkpoint, world, log, live),
      life, ...bound ? { bound } : {} }));
    const fresh = world.kept || world.sent ? undefined : { key: world.key, text: await WorldKeying.packed(world) };
    return { kind: 'saved', save: await SaveCodec.pack(save), summary, key: world.key, ...fresh ? { world: fresh } : {} };
  }
  private static resumed(parsed: Parameters<typeof KeptGame.unopened>[0],
    checkpoint: Parameters<typeof PlaySession.resume>[0], trusted: boolean): PlaySession {
    try { return PlaySession.resume(checkpoint, { owned: true, trusted }); } catch (error) {
      throw trusted ? error : KeptGame.unopened(parsed, error);
    }
  }
}
