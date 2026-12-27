import type { PlaySession, SessionCheckpoint } from '../../src/session/play-session';
import type { World } from 'kyr-lang';
import { KeptGame, type Keyed, type WorldPart } from './kept-game';
import { SaveCodec } from './save-codec';

type Written = Keyed & { text: string };
// The world the host keeps the game in: kept in this browser, or sent and not yet said to be, and its text till then.
// packed: its text as it is sent, packed once (SaveCodec.pack) for every keep that sends it: keeps under way at once
// had each packed the same sixteen megabytes again, a second and more of the worker's for each (13 December).
export type HeldWorld = Keyed & { kept: boolean; sent?: boolean; text?: string; packed?: Promise<string> };
interface Writing { pieces: string[]; since: number; turn: () => Promise<void> }
// A world new to keep, keyed a part at a time (OR-5001): its text written and its key folded a slice at a time, a turn
// of the worker's loop between, so that an act pressed meanwhile is answered between two slices, not after the whole. A
// new life's world is some sixteen megabytes of text: written and keyed whole as the first frame went to the page
// (0.13–0.5 s), the first act pressed then had waited behind it (30–180 ms of a first way's settling in the browser,
// doc/architecture/perf/browser-settle-1201.md). The text is JSON.stringify's of
// the world's part, character for character, and the key KeptGame.key's of it: a world kept so opens as one kept whole
// did. One keying at a time: a keep asked while one is under way waits for it (see under). The host's world is held
// here.
export class WorldKeying {
  held?: HeldWorld;
  // The game as it stands, in a world keyed: one new to keep keyed first, a part at a time, and the game then taken as
  // it stands once it is; none where it is no longer the host's to keep (mine: another game, a fight waiting, an act
  // under way, which keeps it when it ends).
  // under: what is being taken up as it is keyed, if anything, waited for: nothing is kept of a world half made.
  // live: its facts as they are held, read once keyed.
  async standing(session: PlaySession, mine: () => boolean, under: () => Promise<unknown> | undefined,
    live: (session: PlaySession) => World): Promise<SessionCheckpoint | undefined> {
    const checkpoint = session.checkpoint(true);
    if (this.held && KeptGame.still(this.held, checkpoint)) { return checkpoint; }
    const keyed = await this.keyed(checkpoint);
    // How the game differs from it, worked out a relation at a time and kept with it (KeptGame.split), in a turn of
    // its own: with the checkpoint after it and the state's text, 100 to 140 ms that a press had waited (OR-12075).
    await WorldKeying.turn();
    KeptGame.differing(keyed, live(session));
    await WorldKeying.turn();
    for (let up = under(); up; up = under()) { await up; }
    if (!mine()) { return undefined; }
    if (this.held?.key !== keyed.key) { this.held = { ...keyed, kept: false }; }
    return session.checkpoint(true);
  }
  // The world a checkpoint is played in, keyed by its contents: the same until the country grows, or the module does
  // (grown while it was keyed, it is keyed again here, whole).
  of(checkpoint: SessionCheckpoint): HeldWorld {
    if (this.held && KeptGame.still(this.held, checkpoint)) { return this.held; }
    this.held = { ...KeptGame.keyed(checkpoint), kept: false };
    return this.held;
  }
  // What the page did with a world it was sent, or found missing beside a state it was sent: kept, it is not sent
  // again; not kept (the browser's storage full), it goes with the next state (the review's A3: a world posted was
  // taken for kept, and a state of it then kept beside the world before). Not kept, it is drawn up again from the game
  // as it is then (its text was let go once kept).
  acknowledged(key: string, ok: boolean): void {
    const world = this.held;
    if (world?.key !== key) { return; }
    world.sent = false;
    if (ok) { world.kept = true; world.text = undefined; world.packed = undefined; } else { this.held = undefined; }
  }
  // Its text as it is sent, packed once for every keep that sends it (see HeldWorld); a packing that fails is not
  // kept, so that the keep tried again packs it again (KeepFailure).
  static packed(world: HeldWorld): Promise<string> {
    if (world.packed) { return world.packed; }
    const packing = world.packed = SaveCodec.pack(world.text!);
    packing.catch(() => { if (world.packed === packing) { world.packed = undefined; } });
    return packing;
  }
  // How much text is written, or folded into the key, between two turns of the loop: a few milliseconds of either.
  static slice = 1 << 18;
  // A turn of the loop: a timer, so that a message waiting is heard (an await alone lets none in).
  static turn(this: void): Promise<void> { return new Promise(resolve => { setTimeout(resolve, 0); }); }
  private under?: Promise<Written>;
  // The world a checkpoint is played in, keyed: the one under way, if any, else begun now.
  keyed(checkpoint: SessionCheckpoint): Promise<Written> {
    this.under ??= WorldKeying.of(checkpoint).finally(() => { this.under = undefined; });
    return this.under;
  }
  // The shape is read as it begins: a module grown while it is written is not the module written (KeptGame.still).
  static async of(checkpoint: SessionCheckpoint, turn = WorldKeying.turn): Promise<Written> {
    const save = checkpoint.save, base = save.state.world.relations, shape = KeptGame.shape(save.module);
    const part: WorldPart = { module: save.module, ...save.definition ? { definition: save.definition } : {}, base };
    const text = await this.written(part, turn);
    const key = await this.key(text, turn);
    await turn();
    return { key, part, index: KeptGame.index(base), text, shape };
  }
  // KeptGame.key, folded a slice at a time.
  static async key(text: string, turn = WorldKeying.turn): Promise<string> {
    let folded = KeptGame.unfolded(text);
    for (let at = 0; at < text.length; at += this.slice * 4) {
      folded = KeptGame.fold(text, at, Math.min(text.length, at + this.slice * 4), folded);
      if (at + this.slice * 4 < text.length) { await turn(); }
    }
    return KeptGame.named(folded);
  }
  // JSON.stringify's text, written a part at a time: an object or array of the top four levels by its members (an
  // array a run of them at a time), anything below them whole. Its pieces joined once at the end.
  static async written(value: unknown, turn = WorldKeying.turn): Promise<string> {
    const writing: Writing = { pieces: [], since: 0, turn };
    await this.value(writing, value, 0);
    return writing.pieces.join('');
  }
  private static async value(writing: Writing, value: unknown, depth: number): Promise<void> {
    const open = depth < 4 && value !== null && typeof value === 'object'
      && typeof (value as { toJSON?: unknown }).toJSON !== 'function';
    if (!open) { await this.put(writing, JSON.stringify(value) ?? 'null'); return; }
    if (Array.isArray(value)) { await this.array(writing, value); return; }
    let first = true;
    await this.put(writing, '{');
    for (const [k, v] of Object.entries(value)) {
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') { continue; }
      await this.put(writing, `${first ? '' : ','}${JSON.stringify(k)}:`); first = false;
      await this.value(writing, v, depth + 1);
    }
    await this.put(writing, '}');
  }
  private static async array(writing: Writing, list: readonly unknown[]): Promise<void> {
    await this.put(writing, '[');
    for (let at = 0; at < list.length; at += this.run) {
      const run = list.slice(at, at + this.run).map(v => JSON.stringify(v) ?? 'null').join(',');
      await this.put(writing, `${at ? ',' : ''}${run}`);
    }
    await this.put(writing, ']');
  }
  private static readonly run = 128;
  private static async put(writing: Writing, text: string): Promise<void> {
    writing.pieces.push(text); writing.since += text.length;
    if (writing.since >= this.slice) { writing.since = 0; await writing.turn(); }
  }
}
