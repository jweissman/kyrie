import { Journey } from '../../src/session/journey';
import type { PlaySession } from '../../src/session/play-session';
import { QuantityDescents, type Delver } from './descending';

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
  static async walk(s: PlaySession, to: string, d: Delver, held = new Set<string>()): Promise<void> {
    for (const [passage, room] of this.round(s, to, held)) {
      if (!s.campaign.running || !d.standing(s)) { return; }
      const out = QuantityDescents.out(s);
      if (out && await QuantityDescents.journey(s, out, d)) { return this.walk(s, to, d, held); }
      const from = d.here(s), known = this.known(s, to, held);
      if (known && await QuantityDescents.journey(s, known, d) && d.here(s) !== from) {
        return this.walk(s, to, d, held);
      }
      if (!await d.act(s, `go(${passage},${room})`)) { return; }
      if (d.here(s) !== room) { return this.kept(s, to, d, { held, passage }); }
    }
  }
  // The walk to the furthest place along the way that the page has one to, further than a step (Screen.around).
  private static known(s: PlaySession, to: string, held: Set<string>): string | undefined {
    if (this.cornered) { return undefined; }
    const walks = new Set((Journey.of(s).screen().around ?? []).map(x => x.id));
    const furthest = this.round(s, to, held).slice(1).findLast(([, room]) => walks.has(room));
    return furthest && `travel:${furthest[1]}`;
  }
  private static async kept(s: PlaySession, to: string, d: Delver, at: { held: Set<string>; passage: string }) {
    if (this.cornered || at.held.size > 3) { return; }
    if (!at.held.has(at.passage)) { return this.walk(s, to, d, at.held.add(at.passage)); }
    await d.act(s, d.ids(s).find(id => /^(camp|rest)/.test(id)));
    this.cornered = true;
    try { await this.walk(s, to, d, at.held); } finally { this.cornered = false; }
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
