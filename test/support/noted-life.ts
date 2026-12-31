import { expect } from 'bun:test';
import type { Frame, Message, Request } from '../../src/creation/protocol';
import { Digest } from '../../src/session/digest';
import { EngineHost } from '../../web/engine/engine-host';
import { EngineTakeUp } from '../../web/engine/engine-take-up';

type Noted = Extract<Message, { kind: 'noted' }>;
type Saved = Extract<Message, { kind: 'saved' }>;
// Whoever closes the page a moment after a press finds their life where they left it (OR-13909). A life begun was kept
// only once all the rest had been taken up again and its world written out, five to eight seconds after a press that
// went before them: a page loaded again within four had no Continue (test/kept-browser). What was done is noted with
// the frame (LifeNotes), and done again from there. Asked of a world in a file of its own (test/placements-a1,
// test/at-once-kite), for each takes some half a minute.
export class NotedLife {
  readonly noted: Noted[] = [];
  readonly saved: Saved[] = [];
  readonly host = new EngineHost(m => {
    if (m.kind === 'noted') { this.noted.push(m); }
    if (m.kind === 'saved') { this.saved.push(m); }
  });
  // What is taken up a while after a frame, a part at a time, is put off: both lives are compared with the same done.
  private static readonly grace = EngineTakeUp.grace;
  static begin(this: void): void { EngineHost.keeps = true; EngineTakeUp.grace = 1e9; }
  static end(this: void): void { EngineHost.keeps = false; EngineTakeUp.grace = NotedLife.grace; }
  static async keeps(seed: string, origin: string): Promise<void> {
    const one = new NotedLife(), again = new NotedLife();
    await one.ask({ kind: 'world', seed, opening: 'none' });
    await one.ask({ kind: 'creation' });
    const frame = await one.ask(this.press(await one.ask({ kind: 'set-out', rolled: true, origin, opening: 'none' })));
    const { note } = one.noted.at(-1)!;
    // Closed here: no game of it kept yet, some of the world still held back, and the note all there is.
    expect([one.saved.length, one.holding, note.length < 60000]).toEqual([0, true, true]);
    expect(this.page(await again.ask({ kind: 'resume', saved: '', noted: note }))).toBe(this.page(frame));
    expect(again.holding).toBe(true);
    // The rest taken up after in both, it is one life.
    for (const h of [one, again]) { await this.until(() => h.saved.length > 0 && !h.holding); await h.host.handle({ kind: 'idle' }); }
    expect(again.digest).toBe(one.digest);
    await one.goesOn();
    for (const h of [one, again]) { await h.host.letGo(); }
  }
  // What is done after a game was kept is noted beside it, and done again after it; and a note that comes out
  // otherwise, or is another build's, is let go, and the game opens as it was kept.
  private async goesOn(): Promise<void> {
    const third = new NotedLife(), last = new NotedLife(), { digest } = this;
    const world = this.saved.findLast(m => m.world)!.world!.text;
    const kept = { kind: 'resume', saved: this.saved.at(-1)!.save, world } as const;
    const next = await this.ask({ kind: 'perform', command: 'wait' }), after = this.noted.at(-1)!.note;
    expect(NotedLife.page(await third.ask({ ...kept, noted: after }))).toBe(NotedLife.page(next));
    expect(third.digest).toBe(this.digest);
    const other = JSON.parse(after) as { steps: { digest?: string }[]; build?: string };
    for (const noted of [{ ...other, steps: other.steps.map(x => ({ ...x, digest: 'other' })) }, { ...other, build: 'another' }]) {
      await last.ask({ ...kept, noted: JSON.stringify(noted) });
      expect(last.digest).toBe(digest);
    }
    for (const h of [third, last]) { await h.host.letGo(); }
  }
  private async ask(r: Request): Promise<Frame> { return await this.host.handle(r) as Frame; }
  private get holding(): boolean { return this.host.played!.holding(); }
  private get digest(): string { return Digest.of(this.host.played!.campaign); }
  private static press(f: Frame): Request {
    const way = f.screen.exits.flatMap(e => e.acts).find(a => a.command?.startsWith('go('));
    return { kind: 'perform', command: way!.command! };
  }
  // The page as a reader has it: where they are, what is offered there, and the story so far.
  private static page({ screen, entries }: Frame): string {
    return JSON.stringify([screen.place, screen.exits, screen.people, entries]);
  }
  private static async until(is: () => boolean): Promise<void> {
    for (let i = 0; i < 800 && !is(); i++) { await Bun.sleep(25); }
    expect(is()).toBe(true);
  }
}
