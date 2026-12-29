import type { PlaySession } from '../src/session/play-session';
import { Knowing } from '../src/presentation/knowing';
import { Undertakings } from '../src/presentation/undertakings';

// What a turn of a walk has brought the company that it had not (the repetition census's "empty", OR-11250), each told
// of once: a fact it knows, a thing it has, somebody who goes with it, a thing of the world it has changed; and an aim
// that it holds no more, for that one was met or lost in the turn.
interface Reads { known(s: PlaySession): string[]; things(s: PlaySession): string[] }
export class TurnNews {
  readonly held: Set<string>;
  private readonly had: Set<string>;
  private aims: string[];
  constructor(private readonly s: PlaySession, private readonly reads: Reads) {
    this.held = new Set(reads.things(s)); this.had = new Set(this.all()); this.aims = this.now();
  }
  // Asked once a turn, at its end.
  any(): boolean {
    const things = this.reads.things(this.s).filter(t => !this.held.has(t));
    const came = this.all().filter(k => !this.had.has(k));
    const on = new Set(this.now()), over = this.aims.some(id => !on.has(id));
    for (const t of things) { this.held.add(t); }
    for (const k of came) { this.had.add(k); }
    this.aims = [...on];
    return things.length + came.length > 0 || over;
  }
  private all(): string[] {
    const { campaign } = this.s;
    return [...this.reads.known(this.s), ...campaign.readout.partyIds.map(id => `with:${id}`),
      ...[...Knowing.changed(campaign)].map(id => `did:${id}`)];
  }
  private now(): string[] { return Undertakings.held(this.s.campaign).map(o => o.id); }
}
