import { World } from 'kyr-lang';
import { Battle } from '../../src/battle';
import { PlaySession } from '../../src/session/play-session';

type Work = 'acts' | 'fight steps' | 'facts asked';
// The gate's lives as they are played, said to its log (OR-14283): on 1 January the expeditions wrote no line from
// their beginning to the job's end, forty-one minutes on, and a walk going round for ever could not be told from a slow
// one. A line as each life and each trip of it begins and ends, at each fifty acts, and at each hundred thousand steps
// of fights between acts (one act that never comes back says so too), with the seconds and with the work done since
// the line before: acts, fights' steps (rehearsed ones too) and facts asked of the world. The work is the same on
// every machine; only the seconds are the machine's. Heard only where something has set it on (the gate's own run).
export class QuantityPace {
  static readonly acts = 50;
  static readonly steps = 100_000;
  static say: (line: string) => void = line => { console.error(line); };
  private static on = false;
  private static life = ''; private static trip = 0;
  private static began = 0; private static last = 0;
  private static all: Record<Work, number> = this.none();
  private static since: Record<Work, number> = this.none();
  static set(): void {
    if (this.on) { return; }
    this.on = true;
    this.count(PlaySession.prototype, 'command', 'acts');
    this.count(Battle.prototype, 'step', 'fight steps');
    this.count(World.prototype, 'facts', 'facts asked');
  }
  private static count(owner: object, name: string, work: Work): void {
    const o = owner as Record<string, (...a: unknown[]) => unknown>;
    o[name] = new Proxy(o[name]!, { apply: QuantityPace.called.bind(QuantityPace, work) });
  }
  private static called(work: Work, f: (...a: unknown[]) => unknown, self: unknown, a: unknown[]): unknown {
    if (work === 'facts asked') { this.since[work]++; } else if (work === 'fight steps') { this.stepped(); }
    const out = Reflect.apply(f, self, a);
    // An act is counted once it is over, come off or refused.
    return work === 'acts' ? (out as Promise<unknown>).finally(() => { this.acted(self as PlaySession); }) : out;
  }
  static begin(life: string): void {
    if (!this.on) { return; }
    this.life = life; this.trip = 0; this.all = this.none(); this.since = this.none();
    this.began = this.last = performance.now();
    this.say(`${life}: begun`);
  }
  static trips(n: number): void { if (this.on) { this.line('home again'); this.trip = n; } }
  static end(how: string): void {
    if (!this.on) { return; }
    this.line(how);
    this.say(`${this.life}: ended, ${Math.round((performance.now() - this.began) / 1000)} s, ${this.said(this.all)}`);
  }
  private static acted(s: PlaySession): void {
    this.since.acts++;
    if (this.since.acts % this.acts === 0) { this.line(s.campaign.world.one('at', 'party') ?? ''); }
  }
  private static stepped(): void {
    this.since['fight steps']++;
    if (this.since['fight steps'] % this.steps === 0) { this.line('in one act still'); }
  }
  private static line(at: string): void {
    const now = performance.now(), { since } = this;
    if (since.acts + since['fight steps'] === 0) { return; }
    for (const k of Object.keys(since) as Work[]) { this.all[k] += since[k]; }
    this.say(`${this.life}: trip ${this.trip}, ${at}: ${this.all.acts} acts, ${Math.round((now - this.began) / 1000)} s; `
      + `the last ${((now - this.last) / 1000).toFixed(1)} s, ${this.said(since)}`);
    this.last = now; this.since = this.none();
  }
  private static said(w: Record<Work, number>): string {
    return Object.entries(w).map(([k, n]) => `${n} ${k}`).join(', ');
  }
  private static none(): Record<Work, number> { return { acts: 0, 'fight steps': 0, 'facts asked': 0 }; }
}
