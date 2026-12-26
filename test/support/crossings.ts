import { CreatureDelta } from '../../src/record';
import type { PlaySession } from '../../src/session/play-session';
import { Undertakings } from '../../src/presentation/undertakings';
import { LedAgain } from '../../src/presentation/led-again';
import { Delta, type Changed } from 'kyr-lang';
import type { Glanced } from './glanced';

// A place come to again, by what the company has that it had not when it last left it (OR-11283: the met census counts
// every place crossed again as ground lost, so that a return with the bell in hand reads as wandering):
//   got       come back with something: carrying it, told it, or with an aim it had not (the band put down, and the
//             pay to be asked for);
//   changed   nothing of the company's, and the place is not as it was;
//   rest      neither, and the company is hurt or weary and the page leads it here for that;
//   way       none of these, by a way it had not come by before;
//   empty     nothing changed: ground lost.
// with: what was got, or what changed, as the world has it.
export type Crossed = 'got' | 'changed' | 'rest' | 'way' | 'empty';
export interface Crossing { place: string; left: number; back: number; as: Crossed; with: string[] }

// Read of what each command changed (the log's own deltas), from the company's last leaving of a place to its coming
// back: never of the page, which is what is being judged.
export class Crossings {
  readonly all: Crossing[] = [];
  // Of each place the company has left: at which press, and how long the log was then.
  private readonly left = new Map<string, { press: number; log: number; aims: ReadonlySet<string> }>();
  private readonly ways = new Map<string, Set<string>>();
  private here: string;
  private press = 0;
  private log: number;
  private aims: ReadonlySet<string>;
  constructor(private readonly session: PlaySession) {
    this.here = this.at();
    this.log = session.campaign.history.length;
    this.aims = this.held();
  }
  // Whether the page leads for a bed or a cure.
  static need({ glance, screen }: Pick<Glanced, 'glance' | 'screen'>): boolean {
    return ['night', 'hurt', 'exposed', 'hungry'].includes(glance.acts[0]?.why ?? '') || !!screen.expedition.weary;
  }
  // After a press: the places it left and came to, a journey's each in turn. need: the page led it for a bed or a cure.
  // Answers with the place it ended at, where that had been come to before.
  after(need: boolean): Crossing | undefined {
    const c = this.session.campaign, press = ++this.press, aims = this.held(), from = this.here;
    for (; this.log < c.history.length; this.log++) {
      const event = c.history[this.log]!, way = /^\w+\(([^,)]+)/.exec(event.action)?.[1] ?? event.action;
      const to = Delta.facts(c.changed(event), 'at').find(([who]) => who === (c.playerActor ?? 'party'))?.[1];
      if (!to || to === this.here) { continue; }
      this.left.set(this.here, { press, log: this.log, aims: this.aims });
      const was = this.left.get(to), known = this.by(to);
      if (was) { this.all.push({ place: to, left: was.press, back: press, ...this.read(to, was.log,
        { need, way: !known.has(way), aims: [...aims].filter(a => !was.aims.has(a)) }) }); }
      // A way gone out by is known for the way back.
      for (const end of [known, this.by(this.here)]) { end.add(way); }
      this.here = to;
    }
    this.aims = aims;
    const last = this.all.at(-1);
    return last?.back === press && last.place === this.here && this.here !== from ? last : undefined;
  }
  private by(place: string): Set<string> {
    return this.ways.get(place) ?? this.ways.set(place, new Set()).get(place)!;
  }
  private held(): ReadonlySet<string> { return new Set(Undertakings.held(this.session.campaign).map(o => o.id)); }
  // The places crossed again with nothing changed, one after another.
  get empty(): Crossing[] { return this.all.filter(x => x.as === 'empty'); }
  private read(place: string, since: number, by: { need: boolean; way: boolean; aims: string[] }): Pick<Crossing, 'as' | 'with'> {
    const c = this.session.campaign, company = c.playerActor ?? 'party';
    const net = new Map<string, Changed>();
    for (const event of c.history.slice(since, this.log + 1)) {
      for (const x of c.changed(event).changes) { this.net(net, x); }
    }
    const lines = (of: (x: Changed) => boolean) => [...net.values()].filter(x => !LedAgain.passing.has(x.name)
      && !Crossings.hours.has(x.name) && of(x)).map(x => Delta.line(x));
    const ours = new Set([company, ...c.world.relatedTo('memberOf', company).map(m => m.args[0]!)]);
    const got = [...lines(x => x.sign === '+' && Crossings.gains.has(x.name) && x.args.some(a => ours.has(a))), ...by.aims];
    if (got.length) { return { as: 'got', with: got }; }
    const changed = lines(x => x.args.includes(place));
    if (changed.length) { return { as: 'changed', with: changed }; }
    return { as: by.need ? 'rest' : by.way ? 'way' : 'empty', with: [] };
  }
  // What stands changed between the two, a thing taken up and laid down again no change.
  private net(net: Map<string, Changed>, x: Changed): void {
    const key = `${x.name}(${x.args.join(',')})`, was = net.get(key);
    if (was && x.value === undefined && was.sign !== x.sign) { net.delete(key); } else { net.set(key, x); }
  }
  private at(): string { const c = this.session.campaign; return c.world.one('at', c.playerActor ?? 'party') ?? ''; }
  // What the company comes to have: a thing one of them carries, a fact known, somebody along.
  private static readonly gains = new Set(['ownedItem', 'knows', 'travelsWith', 'memberOf']);
  // What the going itself writes of a place, or of the company, whatever it did there.
  private static readonly hours = new Set(['been', 'met', 'acquainted', ...CreatureDelta.names]);
}
