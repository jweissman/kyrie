import { DiveRun, type Found, type Going } from './dive-run';
import { DiveTwice } from './dive-twice';
import type { Ended, Row, Said } from './dive-told';

type After = NonNullable<Going['after']>;
// Two dives that are told together, and what other dice have come to for each of them so far.
interface Tries { two: DiveTwice; down: boolean; after: readonly [After, After]; came: [number, number]; n: number }

// A dive from its key to its end, and then over again with one of its stones borne by another or left lying (DR-711):
// what the page is told of both, and everything that it may answer.
export class DiveTale {
  // How many other throws of the dice each of two dives is tried with.
  private static readonly dice = 16;
  private readonly run: DiveRun;
  private asking?: DiveRun;
  // What an answer does, once the dive is over.
  private answers = new Map<string, () => void>();
  private seen: readonly Said[] = [];
  private tries?: Tries;
  constructor(private readonly key: string, private readonly say: (said: Said) => void,
    private readonly asks = true) {
    this.run = this.asking = new DiveRun(key, this.hears.bind(this), { asks });
  }
  begins(): void { this.run.begins(); }
  takes(id: string): void {
    if (this.asking) { this.asking.takes(id); return; }
    const does = this.answers.get(id);
    if (!does) { return; }
    // Nothing is tried any further for two dives that are left behind.
    if (id !== 'see') { this.tries = undefined; }
    this.answers.clear();
    does();
  }
  // What the dive itself tells; and at its end what may be asked of it.
  private hears(said: Said): void {
    if (!('ended' in said)) { this.say(said); return; }
    this.asking = undefined;
    this.ends(said.ended);
  }
  private ends(ended: Ended): void {
    const rows: Row[] = this.run.found.some(f => f.to) ? [{ id: 'otherwise', label: 'The same dive, one stone otherwise',
      aside: 'the same rooms and the same dice' }] : [];
    this.answers.set('otherwise', this.stones.bind(this));
    this.say({ ended: { ...ended, rows } });
  }
  private name(id: string): string { return this.run.all.find(c => c.id === id)!.name; }
  // Which stone: of those that somebody took.
  private stones(): void {
    const all = [...this.run.found.entries()].filter(([, { to }]) => to);
    if (all.length === 1) { this.bearers(all[0]!); return; }
    for (const [n, found] of all) { this.answers.set(`stone-${n}`, this.bearers.bind(this, [n, found])); }
    this.say({ asked: { of: 'again', title: 'Which stone?', says: ['All else will be as it was: the rooms, the dice, and what you had them do.'],
      rows: all.map(([n, { find, to }]) => ({ id: `stone-${n}`, label: find.name, aside: `borne by ${this.name(to!)}` })) } });
  }
  // And whose it is now: of those who were up as it was found, and bore nothing then or after.
  private bearers([find, { find: { name }, people, stands, bears, to }]: readonly [number, Found]): void {
    const later = this.run.found.slice(find).map(f => f.to);
    const free = people.filter(c => c.state.hp > 0 && !bears.has(c.id) && !later.includes(c.id));
    for (const c of free) { this.answers.set(c.id, this.again.bind(this, find, c.id)); }
    this.answers.set('nobody', this.again.bind(this, find, undefined));
    this.say({ asked: { of: 'again', title: name, says: [`${this.name(to!)} bore it. Who bears it now?`], stands,
      rows: [...free.map(c => ({ id: c.id, label: c.name, aside: c.id })),
        { id: 'nobody', label: 'Nobody', aside: 'it is left lying' }] } });
  }
  private again(find: number, to?: string): void {
    this.say({ asked: { of: 'again', title: this.run.found[find]!.find.name,
      says: [`${to ? `${this.name(to)} bears it` : 'It is left lying'}, and they go down again ...`], rows: [] } });
    const seen: Said[] = [], { run } = this, now = this.other({ run, find, to }, said => { seen.push(said); });
    this.seen = seen.filter(s => !('ended' in s));
    this.tries = { two: new DiveTwice(run, now, find), down: !!now.down, came: [0, 0], n: 0,
      after: [{ run, find, to: run.found[find]!.to }, { run, find, to }] };
    this.twice();
  }
  private other(after: After, say: (said: Said) => void, dice?: Going['dice']): DiveRun {
    const run = new DiveRun(this.key, say, { asks: false, after, ...dice && { dice } });
    run.begins();
    return run;
  }
  // One more throw of other dice for the two dives that are told together, where there is one to be tried. It is asked
  // for between two answers, so that no answer waits for all of them.
  tried(): boolean {
    const { tries } = this;
    if (!tries || tries.n >= DiveTale.dice) { return false; }
    for (const [i, after] of tries.after.entries()) {
      tries.came[i]! += Number(this.other(after, () => undefined, () => `other-${tries.n}`).down);
    }
    if (++tries.n === DiveTale.dice) { this.twice(); }
    return tries.n < DiveTale.dice;
  }
  private twice(): void {
    const { two, came, n, down } = this.tries!;
    this.answers.set('otherwise', this.stones.bind(this));
    this.answers.set('see', this.shows.bind(this));
    this.say({ ended: { down, title: two.title, says: [],
      twice: two.told(n < DiveTale.dice ? 'trying' : { all: n, came }), rows: [
        { id: 'see', label: 'See it go so', aside: '' },
        { id: 'otherwise', label: 'Another bearer, or another stone', aside: '' }] } });
  }
  // The second dive, from where it goes otherwise.
  private shows(): void {
    for (const said of this.seen) { this.say(said); }
    this.twice();
  }
}
