import { Journey } from '../../src/session/journey';
import type { PlaySession } from '../../src/session/play-session';
import { QuantityDescents, type Delver } from './descending';

// What one walk has met with: the ways a band kept, and the rooms one of the page's own walks was taken from.
interface Round { held: Set<string>; taken: Set<string> }
// How the careful player goes from one place to another (QuantityExpeditions): the shortest way it can take; and where
// a band keeps that way, the company run back from it, round by another; else a night slept where it stands, if it may
// be, and the way fought through. s4's Wenna, at the foot of the chute with a band on the shaft bottom, had pressed the
// one way at them and run back unhurt three trips running, and come home with nothing.
export class QuantityWay {
  // Whether the company fights on, not run again: running back to where it is kept in costs nothing and comes to
  // nothing.
  static cornered = false;
  // By the furthest walk the page has along the way, as its player goes (known ground is one press, OR-13449), and way
  // by way where it has none; from a place below the company made sure, the way out in one act, and on from where it
  // comes.
  // A room a walk of the page's was taken from once is gone on from way by way if the company comes back to it
  // (taken): the page may go home by one way and the shortest way by another. In s6's haulage hall the page's walk
  // out led through the haulage way, where the bone hounds stopped it each time; the shortest way led back through the
  // hall; and the gate went round between the two until its job was cut off at forty-five minutes (OR-14309).
  static async walk(s: PlaySession, to: string, d: Delver, on: Round = { held: new Set(), taken: new Set() }):
    Promise<void> {
    for (const [passage, room] of this.round(s, to, on.held)) {
      if (!s.campaign.running || !d.standing(s)) { return; }
      const from = d.here(s), once = !on.taken.has(from), out = once && QuantityDescents.out(s);
      if (out && await QuantityDescents.journey(s, out, d)) { on.taken.add(from); return this.walk(s, to, d, on); }
      const known = once && this.known(s, to, on.held);
      if (known && await QuantityDescents.journey(s, known, d) && d.here(s) !== from) {
        on.taken.add(from); return this.walk(s, to, d, on);
      }
      if (!await d.act(s, `go(${passage},${room})`)) { return; }
      if (d.here(s) !== room) { return this.kept(s, to, d, { ...on, passage }); }
    }
  }
  // The walk to the furthest place along the way that the page has one to, further than a step (Screen.around).
  private static known(s: PlaySession, to: string, held: Set<string>): string | undefined {
    if (this.cornered) { return undefined; }
    const walks = new Set((Journey.of(s).screen().around ?? []).map(x => x.id));
    const furthest = this.round(s, to, held).slice(1).findLast(([, room]) => walks.has(room));
    return furthest && `travel:${furthest[1]}`;
  }
  private static async kept(s: PlaySession, to: string, d: Delver, at: Round & { passage: string }) {
    if (this.cornered || at.held.size > 3) { return; }
    if (!at.held.has(at.passage)) { at.held.add(at.passage); return this.walk(s, to, d, at); }
    await d.act(s, d.ids(s).find(id => /^(camp|rest)/.test(id)));
    this.cornered = true;
    try { await this.walk(s, to, d, at); } finally { this.cornered = false; }
  }
  // The shortest way, or, where it goes by one held against the company, the shortest that does not, if there is any.
  private static round(s: PlaySession, to: string, held: Set<string>): [string, string][] {
    const short = Journey.way(s.campaign.world, s.campaign.world.one('at', 'party')!, to);
    if (!short.some(([p]) => held.has(p))) { return short; }
    return this.others(s, to, held)[0] ?? short;
  }
  private static others(s: PlaySession, to: string, held: Set<string>): [string, string][][] {
    const out: [string, string][][] = [];
    for (const c of Journey.of(s).choices()) {
      const m = /^go\(([^,]+),([^,)]+)\)$/.exec(c.command);
      if (!m || held.has(m[1]!)) { continue; }
      try {
        out.push([[m[1]!, m[2]!], ...m[2] === to ? [] : Journey.way(s.campaign.world, m[2]!, to)]);
      } catch { continue; }
    }
    return out.filter(w => !w.some(([p]) => held.has(p))).sort((x, y) => x.length - y.length);
  }
}
