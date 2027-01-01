import type { Point } from 'kyr-cartographer';
import { HallNames } from '../../../src/survival/hall-names';
import type { Happening, Receipt } from '../../../src/survival/hall-types';
import { ArenaFigure } from '../arena-figure';
import { ArenaGround } from '../arena-ground';
import { HallBolts, type End } from './hall-bolts';
import type { Asked, Hand } from './hall-hands';
import { HallRats } from './hall-rats';
import { HallRoom } from './hall-room';
import type { HallRules, Heard } from './hall-rules';
import { HandWalk } from './hand-walk';

const { you, straw: figure } = HallNames;

// What goes on in the plain hall, with nothing drawn and nothing known of who draws it (OR-13983): a mage whom the hand
// walks, the bolts that go off by themselves, a figure of straw that takes them, and the rats. The rules settle what is
// done (HallRules); this is how it is seen to be done, frame by frame.
export class HallPlay {
  readonly walk: HandWalk;
  readonly rats = new HallRats();
  readonly bolts = new HallBolts(this.where.bind(this));
  readonly ground: ArenaGround;
  // The straw: where it stands, how far it has been knocked over and which way, and how long since.
  readonly straw = { at: HallRoom.straw, round: 0.35, knocked: 0, toward: 0, since: Infinity };
  // How many bolts and blows have met anything, and the harm of all; how many rats have fallen, and how often they
  // have.
  done = { met: 0, harm: 0, fell: 0, downs: 0 };
  // What is left of whoever plays, of their hit points.
  left = 0;
  // How long they have been striking, in milliseconds; nothing, where they are not.
  private struck = 0;
  // Their arm held out at what a spell goes to: which way, and how long since; and how long the signature has yet to
  // rest.
  private readonly cast = { aim: 0, since: Infinity };
  private readonly rest = { of: 1, left: 0 };
  private sees: Point = [0, 0];
  private static readonly blow = { long: 270, rests: 1000, reach: 1.3 } as const;
  // How long the arm is going up, is held out, and is let down.
  private static readonly arm = { up: 50, out: 170, down: 160 } as const;
  private rested = Infinity;
  // Whether they go to the straw to strike it.
  private after = false;
  constructor(private readonly rules: HallRules) {
    this.ground = new ArenaGround(HallRoom.arena());
    this.ground.else = this.off.bind(this);
    this.walk = new HandWalk(this.ground, HallRoom.start);
  }
  // Begun again, with so many rats.
  opens(rats: number): void {
    this.rules.opens(rats);
    this.rats.clear();
    this.bolts.all = [];
    this.done = { met: 0, harm: 0, fell: 0, downs: 0 };
    this.sees = [0, 0];
    this.rest.left = 0;
  }
  // The straw is not walked through.
  private off([x, y]: [number, number], wide: number): [number, number] {
    const { at, round } = this.straw, [dx, dy] = [x - at[0], y - at[1]], off = Math.hypot(dx, dy) || 1,
      least = round + wide;
    return off >= least ? [x, y] : [at[0] + dx / off * least, at[1] + dy / off * least];
  }
  private where(id: string): Point | undefined { return HallRats.is(id) ? this.rats.where(id) : this.straw.at; }
  // How far is seen each way from whoever plays, in squares, so that no spell goes off at what is not.
  shows([wide, tall]: Point): void {
    if (wide === this.sees[0] && tall === this.sees[1]) { return; }
    this.sees = [wide, tall];
    this.rules.does({ sees: this.sees });
  }
  // The next frame: the hand first, then all else.
  on(ms: number, { asked, heading }: Hand): void {
    const { walk, rules, straw, bolts, rats, cast, rest } = this;
    if (heading) { this.after = false; }
    for (const one of asked) { this.does(one); }
    const went = walk.on(ms, heading);
    if (this.after && this.near) { this.after = false; walk.stop(); this.strike(); }
    this.struck = this.struck && this.struck + ms < HallPlay.blow.long ? this.struck + ms : 0;
    this.rested += ms;
    straw.since += ms;
    cast.since += ms;
    rest.left = Math.max(0, rest.left - ms);
    rules.on(ms, walk.at);
    for (const heard of rules.taken()) { this.hear(heard); }
    rats.on(ms);
    for (const { ends, way } of bolts.on(ms)) { this.came(ends, way); }
    // Standing, they turn to what they shoot at.
    if (!went && this.arm > 0) { walk.turn(cast.aim, ms); }
  }
  // How far their arm is up, from 0 to 1; and how ready the signature is.
  get arm(): number {
    const { cast: { since } } = this, { up, out, down } = HallPlay.arm;
    return Math.max(0, Math.min(1, since / up, (up + out + down - since) / down));
  }
  // How far they are through a blow.
  get swing(): number { return this.struck / HallPlay.blow.long; }
  get aim(): number { return this.cast.aim; }
  get ready(): number { return 1 - this.rest.left / this.rest.of; }
  private get toward(): number { return Math.atan2(this.straw.at[1] - this.walk.at[1],
    this.straw.at[0] - this.walk.at[0]); }
  get far(): number { return Math.hypot(this.straw.at[0] - this.walk.at[0], this.straw.at[1] - this.walk.at[1]); }
  private get near(): boolean { return this.far < HallPlay.blow.reach; }
  // Whether something at a place can be used: here the straw alone, where it is drawn.
  uses([x, y]: Point): boolean {
    const { at } = this.straw;
    return Math.abs(x - at[0]) < 0.6 && y > at[1] - 1.5 && y < at[1] + 0.4;
  }
  private does(one: Asked): void {
    const { walk } = this;
    if (one.does === 'strike') { this.strike(); }
    if (one.does === 'go') { this.after = false; walk.to(one.at); }
    if (one.does === 'use' && (one.at ? this.uses(one.at) : this.near)) { this.after = true; walk.to(this.straw.at); }
    if (one.does === 'signature' && !this.rest.left) {
      this.rules.does({ signs: one.at ?? [walk.at[0] + Math.cos(walk.facing), walk.at[1] + Math.sin(walk.facing)] });
    }
  }
  // A blow, seen at once, no more than one in a round. The rules are told, and say whether it met anything.
  private strike(): void {
    if (this.rested < HallPlay.blow.rests) { return; }
    this.rested = 0;
    this.struck = 1;
    if (this.near) { this.walk.facing = this.toward; }
    this.rules.does({ strikes: true });
  }
  // What the rules have told of. A bolt's harm is kept until it is seen to come; a blow's is shown at once.
  private hear({ receipts, rats }: Heard): void {
    const blows: End[] = [];
    let last: End | undefined, tick = 0;
    for (const r of receipts) {
      if (r.tick !== tick) { [last, tick] = [undefined, r.tick]; }
      if (r.kind === 'lands') { last = this.bolts.ends(r.bolt, { at: r.at, on: r.on, harm: 0, fell: [] }); }
      if (r.kind === 'stopped') { this.bolts.ends(r.bolt, { at: r.at, harm: 0, fell: [] }); }
      if (r.kind === 'swings') {
        last = { at: this.straw.at, harm: 0, fell: [], ...r.who === you && { on: figure } };
        if (r.who === you) { blows.push(last); }
      }
      if (r.kind === 'falls' && last) { last.fell.push(r.who); } else { this.told(r, last); }
    }
    this.rats.told(rats);
    for (const blow of blows) { if (blow.harm) { this.came(blow, [Math.cos(this.toward), Math.sin(this.toward)]); } }
  }
  private told(r: Receipt, last?: End): void {
    if (r.kind === 'looses') { this.looses(r); }
    if (r.kind === 'signs') { [this.rest.of, this.rest.left] = [r.rests * 1000, r.rests * 1000]; }
    if (r.kind === 'falls') { this.rats.falls(r.who); this.done.fell++; }
    if (r.kind === 'mends' && r.who === you) { this.done.downs++; this.left = this.rules.hp!; }
    if (r.kind !== 'rules' || (r.event.type !== 'damage' && r.event.type !== 'heal')) { return; }
    if (r.event.target === you) { this.left = r.event.hp; } else if (last) { last.harm += r.event.amount; }
  }
  // From their hand, held out as it goes.
  private looses(bolt: Extract<Happening, { kind: 'looses' }>): void {
    const { walk: { at, facing }, cast } = this, to = bolt.to === undefined ? undefined : this.where(bolt.to);
    const [dx, dy] = bolt.toward ?? (to ? [to[0] - at[0], to[1] - at[1]] : [Math.cos(facing), Math.sin(facing)]);
    Object.assign(cast, { aim: Math.atan2(dy, dx), since: 0 });
    const [x, y] = ArenaFigure.hand(facing, cast.aim), up = 0.95;
    this.bolts.looses(bolt, { at: [at[0] + x, at[1] + y + up], up });
  }
  private came({ on, harm, fell }: End, [x, y]: Point): void {
    const { straw, done } = this;
    for (const id of fell) { this.rats.falls(id); done.fell++; }
    if (on === undefined) { return; }
    done.met++;
    done.harm += harm;
    if (on === figure) {
      Object.assign(straw, { toward: Math.atan2(y, x), since: 0, knocked: Math.min(0.6, 0.3 + harm * 0.04) });
    }
  }
}
