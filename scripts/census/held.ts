import '../../src/boot/preload';
import { AimWaits } from '../../src/presentation/aim-waits';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { PlayerView } from '../../src/presentation/player-view';
import { Undertakings } from '../../src/presentation/undertakings';
import { ProcessAsks } from '../../src/process/process-asks';
import { FirstHour } from '../../test/support/first-hour';
import { GoldOnPage, type GoldTold } from '../../test/support/gold-told';
import { HeldWalk, type Press } from '../../test/support/held-walk';
import { HonestPlayer } from '../../test/support/honest-player';
import { Undertaken, type Kept } from '../../test/support/undertaken';
import { Met } from './met';

// What becomes of an undertaking one holds to (OR-11282): the lives of the met census, led by the page alone until it
// offers a favour, a job or an aim, or follows a new one of itself (what the last led on to); that taken up, followed
// from its note where the page follows another, and held to until it is over (HeldWalk), each once. Of each:
//   at        the press it was taken up at; noted, where it had to be followed from the Notes;
//   kept      the presses that gave a step, a wait, a bar, or nothing;
//   lost      the first press that gave nothing toward it: where, why, the rows shown and what stood said (never a
//             favour's, whose answer is all that was asked);
//   untrue    the first that said it waits, or is beyond them, over an act there that would have moved it on;
//   ended     over (an aim said to be met, the page gone on to its next part, which is taken up in its turn, among
//             them), waits (all that is left of it only waits, on no day), stopped (the page led nowhere, or round:
//             why), left where it was after so many presses, or fell;
//   told      as it was over, what the page told: its end acknowledged, or what was to come of a favour come;
//   after     and what the page led on to.
// And of the whole life, its pages with an aim followed: those a row bore the gold on (gold), those that said why none
// did (said), and those that did neither (silent), each such by where it was and the rows it had (OR-13051).
//   bun scripts/census/held.ts [--moves=160] [--most=60] [--callings=warrior,mage] [s0 s1 …]   (a life to a line, JSON)
export type Ended = 'over' | 'waits' | 'stopped' | 'left' | 'fell';
export interface HeldTo {
  id: string; kind: Undertaken['kind']; of: string; promised: string; at: number; noted?: true; presses: number;
  kept: Partial<Record<Kept, number>>; lost?: string; untrue?: string; ended: Ended; why?: string; told?: string;
  after?: string;
}
export interface HeldLife { life: string; moves: number; undertaken: HeldTo[]; stopped?: string; fell?: true;
  gold?: Partial<Record<GoldTold, number>>; silent?: string[] }
export class Held {
  private readonly h: HonestPlayer;
  private readonly tried = new Set<string>();
  private readonly gold: Partial<Record<GoldTold, number>> = {};
  private readonly silent: string[] = [];
  readonly undertaken: HeldTo[] = [];
  moves = 0;
  stopped: string | undefined;
  private constructor(s: ConstructorParameters<typeof HonestPlayer>[0]) {
    this.h = new HonestPlayer(s);
    this.h.perks = true;
    this.h.pages = this.page.bind(this);
  }
  // Each page before it is answered, as it is drawn.
  private page(): void {
    const frame = this.h.glanced.frame(), told = GoldOnPage.read(frame);
    if (!told) { return; }
    this.gold[told] = (this.gold[told] ?? 0) + 1;
    if (told === 'silent') {
      this.silent.push(`${frame.screen.place.id}: ${frame.question?.place?.rows.map(r => r.label).join(' / ') ?? ''}`);
    }
  }
  static async life(seed: string, calling: string, moves: number, most: number): Promise<HeldLife> {
    const { s } = await FirstHour.made(calling, undefined, seed), held = new Held(s);
    while (held.moves < moves && s.campaign.running && !held.stopped) {
      const taken = await held.take();
      if (taken) { await held.hold(taken, Math.min(most, moves - held.moves)); } else { await held.step(); }
    }
    return { life: `${seed} ${calling}`, moves: held.moves, undertaken: held.undertaken,
      gold: held.gold, ...held.silent.length ? { silent: held.silent } : {},
      ...held.stopped ? { stopped: held.stopped } : {}, ...s.campaign.running ? {} : { fell: true as const } };
  }
  private async step(): Promise<void> {
    this.moves++;
    try { if (!await this.h.step()) { this.stopped = 'nothing led'; } } catch (e) { this.stopped = String(e).slice(0, 160); }
  }
  // What is taken up here: one offered, by its row; else the aim the page has come to follow of itself.
  private async take(): Promise<Undertaken | undefined> {
    const offer = this.offered();
    if (offer) {
      this.tried.add(Held.stem(offer));
      this.moves++;
      const taken = await Undertaken.by(this.h.glanced, offer);
      if (taken) { this.tried.add(`follow:${taken.id}`); return taken; }
    }
    const now = Undertaken.now(this.h.glanced);
    if (!now || this.tried.has(`follow:${now.id}`)) { return undefined; }
    this.tried.add(`follow:${now.id}`);
    return this.waits(now.id) ? undefined : now;
  }
  // Whether an aim only waits, on no day that is to be reckoned (AimWaits.idle): there is nothing to hold to.
  // Eight lives of sixteen had held to a dead carter's burial, which wants the tenth level, for a third of all they
  // walked (OR-12499). One that waits for a day or an hour is held to, since the page has the time to pass for it.
  private waits(id: string): boolean {
    const c = this.h.s.campaign, def = Undertakings.held(c).find(o => o.id === id);
    return !!def && AimWaits.idle(c, def);
  }
  // Whether all that is left of one taken up only waits, at whatever part of it that began: seven lives of sixteen,
  // sent by a daughter to her dead father's cart, had stood there sixty presses each for want of the tenth level
  // (OR-12499's rule, which was asked before the first part alone).
  private idle(taken: Undertaken): boolean {
    const own = Undertakings.held(this.h.s.campaign).filter(o => taken.own(o.id));
    return own.length > 0 && own.every(o => this.waits(o.id));
  }
  // Whether one taken up has come to its end: over, or gone on from its own end to a next part that does not only wait.
  private over(taken: Undertaken): boolean {
    return taken.over || taken.wentOn(this.h.glanced) && !this.idle(taken);
  }
  // What stands offered here to take up, of those not yet tried: a favour's answer, a question that gives work, an aim.
  // A question alone gives work: of one name with the aim for a jar of noonlight, "Set down a jar of noonlight" had
  // been taken for one, and the mage told to wait for what lay at her feet (the night of 31 December).
  private offered(): string | undefined {
    const c = this.h.s.campaign, held = new Set(Undertakings.held(c).map(o => o.id));
    const open = (c.module.objectives ?? []).filter(o => !held.has(o.id)).map(o => o.id);
    const rows = PlayerFrame.of(c).rows.filter(r => !this.tried.has(Held.stem(r.choice.id)));
    const row = rows.find(r => ProcessAsks.answers(c, r.action))
      ?? rows.find(r => r.action.topic && open.some(o => Undertaken.part(o, /^\w+\((\w+)/.exec(r.choice.id)?.[1] ?? '')));
    return row?.choice.id ?? this.h.glanced.glance.acts.flatMap(a => a.why === 'held' && a.aim ? [`follow:${a.aim}`] : [])
      .find(x => !this.tried.has(x));
  }
  // An undertaking by its act, whichever way it is put.
  private static stem(command: string): string { return command.replace(/^(\w+\()(\w+).*$/, '$1$2'); }
  private async hold(taken: Undertaken, most: number): Promise<void> {
    const at = this.moves, noted = await this.follow(taken);
    const walk = await HeldWalk.of(this.h, taken, most, () => this.over(taken) || this.idle(taken));
    const { presses, stopped, untrue } = walk, kept: HeldTo['kept'] = {}, { running } = this.h.s.campaign;
    const lost = taken.kind === 'favour' ? undefined : walk.lost, { id, kind, of, promised } = taken;
    for (const p of presses) { kept[p.kept] = (kept[p.kept] ?? 0) + 1; }
    this.moves += presses.length;
    const ended: Ended = this.over(taken) ? 'over' : !running ? 'fell' : stopped ? 'stopped' : this.idle(taken) ? 'waits' : 'left';
    this.undertaken.push({ id, kind, of, promised, at, ...noted ? { noted } : {}, presses: presses.length, kept,
      ...lost ? { lost: Held.press(lost, lost.rows.join(' / '), lost.said) } : {},
      ...untrue ? { untrue: Held.press(untrue, untrue.passed ?? '') } : {},
      ended, ...stopped ? { why: stopped } : {}, ...ended === 'over' && running ? this.end() : {} });
  }
  private static press(p: Press, ...more: string[]): string { return [`${p.n} ${p.place}: ${p.by}`, ...more].join(' | '); }
  // As it is over: what the page tells, and what it leads on to.
  private end(): Pick<HeldTo, 'told' | 'after'> {
    const { leaf, glance } = this.h.glanced, { exchange } = leaf;
    return { told: [...exchange?.lines.map(l => l.text) ?? [], ...exchange?.notes ?? []].join(' ').slice(0, 400),
      after: glance.acts[0]?.label ?? 'nothing led' };
  }
  // One of its aims followed from the Notes, where the page follows another: as the note's own row does it.
  private async follow(taken: Undertaken): Promise<true | undefined> {
    const aims = this.h.glanced.screen.aims ?? [];
    if (taken.kind === 'favour' || aims.some(a => a.followed && taken.own(a.id))) { return undefined; }
    const row = PlayerView.observe(this.h.s.campaign).objectives?.find(o => taken.own(o.id));
    if (!row) { return undefined; }
    await this.h.glanced.perform(`follow:${row.id}`);
    return true;
  }
  static async main(args: string[]): Promise<void> {
    const seeds = args.filter(a => !a.startsWith('--')), moves = Number(Met.asked(args, 'moves') ?? 160);
    for (const seed of seeds.length ? seeds : ['s0']) {
      for (const calling of Met.asked(args, 'callings')?.split(',') ?? Met.callings) {
        console.log(JSON.stringify(await this.life(seed, calling, moves, Number(Met.asked(args, 'most') ?? 60))));
      }
    }
  }
}
if (import.meta.main) { await Held.main(process.argv.slice(2)); process.exit(0); }
