import type { Message } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import type { Screen } from '../../src/presentation/screen-types';
import { EngineBetween, type Hosted, type Standing } from './engine-between';

interface Nearing {
  post: (message: Message) => void; heard: () => Promise<void>;
  near: (session: PlaySession, screen: Screen) => Iterator<void>; then: () => void;
}
// The way on that the page leads with, its page read as soon as the frame has gone (EngineTakeUp.near), a step at a
// time with a press heard between them; and then what is laid after it (then: the map's chart). It had been read with
// the rest after 400 ms, and whoever pressed on sooner found none of it read: a new life's third way, into a taproom,
// spent 90 ms of its 280 on CI asking what may be done there and searching its ways (OR-13486).
export class EngineNear extends EngineBetween {
  protected readonly called = 'near';
  constructor(host: () => Hosted, private readonly by: Nearing) { super(host, by.post, by.heard); }
  protected wanted(): boolean { return true; }
  protected steps({ session, screen }: Standing): Iterator<void> { return this.by.near(session, screen); }
  protected laid(): void { this.by.then(); }
  protected override failed(): void { this.by.then(); }
}
