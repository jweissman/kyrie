import type { Arena } from '../arenas/arena-types';
import { effect, light } from './effect-shader';
import type { FigureSheet } from './figure-sheet';
import type { GlCard, Shaders } from './gl-card';
import { figure, mark, mirror, opened, outline, picture, pictures, shade, shine, standing,
  storeyed } from './hall-shader';
import { type Beyond, PoolPainter } from './pool-painter';
import { flame } from './spells/flame-body';
import { PiecePainter } from './spells/piece-painter';
import { thrown } from './thrown-shader';
import { WardPainter } from './ward-painter';

// What a hall has ready of all that it can be drawn without.
export interface Ready { flames: boolean; water: boolean; net: boolean; thrown: boolean; mirror: boolean }
// All of that which an arena wants: by what it is for, and in the order it is made in. ready: once there is all of it.
export interface Wants {
  of: Readonly<Record<keyof Ready, readonly Shaders[]>>; rest: readonly Shaders[]; ready?: Ready | undefined;
  // What nothing of it can be drawn without.
  first: readonly Shaders[];
  // The spells, which are wanted where there is a fight, and there alone.
  spells: readonly Shaders[]; fought?: boolean; asked?: boolean;
  // Nobody fights in it unless it is told otherwise, so that not even idle time goes to them.
  calm?: boolean;
}
// Who it is made for: a fight; or somebody who waits at a picture that stands until it is there.
export interface MadeFor { fought?: boolean; waited?: boolean }
type Wait = () => Promise<unknown>;

// All that the card must make before it can draw a hall, in the order it is missed in (OR-14214). The floor, its light
// and whoever stands there are first, and nothing is drawn until the card has those. Each of the rest is drawn once it
// is there: where nobody waits it is made ahead, and else one of them in every few frames of the hall itself. Whoever
// plays is made while the card is at the first of it, or they would be seen to turn from the figure drawn by hand into
// the one in the round (OR-14311).
export class HallMaking {
  // Those that are told by boxes (Quads).
  private static boxed(this: void, sources: readonly string[]): Shaders[] {
    return sources.map(source => ({ source, boxed: true }));
  }
  private static readonly first: readonly Shaders[] = [{ source: shine, corners: standing },
    ...[pictures, shine, picture, opened, light].map(source => ({ source })),
    ...HallMaking.boxed([figure, shade, mark])];
  // The lights of whatever burns or flies, which every bolt has.
  private static readonly lit: readonly Shaders[] = [{ source: effect, over: true }, { source: flame, over: true }];
  // What a place of solids is drawn by besides its own: whoever is there, and their marks. Anything else is made when
  // something first needs it, as the line about somebody, or a spell.
  private static readonly few: readonly Shaders[] = [{ source: shine, corners: standing },
    ...[light, shine].map(source => ({ source })), ...HallMaking.boxed([figure, shade, mark])];
  // How many frames go by from one to the next, so that the hand is not held for all of them together.
  private static readonly breath = 4;
  // For how long at the most a fight is held back for its spells, the large ones first, in milliseconds; and how long
  // goes by from one that is left to the next while a page is read.
  private static readonly dark = 950;
  private static readonly apart = 40;
  private last = -Infinity;
  private frames = 0;
  private begun = false;
  constructor(private readonly card: GlCard, private readonly sheet: FigureSheet) {}
  static wants({ overhead, storeyed: town }: Arena, beyond: readonly Beyond[]): Wants {
    const wet = beyond.length > 0, of = { flames: HallMaking.lit,
      water: PoolPainter.surfaces(beyond),
      net: wet ? [PoolPainter.bed] : [], mirror: wet ? [{ source: mirror }] : [],
      thrown: wet || overhead?.length ? [{ source: thrown, corners: standing }] : [] };
    const all = Object.values(of).flat(), spells = PiecePainter.wants;
    if (town?.solids) { return { of, first: this.few, rest: [...all, ...this.boxed([outline])], spells, calm: true }; }
    return { of, first: [...this.first, ...town ? [{ source: storeyed }, WardPainter.shaders] : []],
      rest: [...all, { source: outline }], spells };
  }
  // idle: whether there is still time that nobody waits for. The spells are last of all: a burst's own program takes
  // longer than a frame may, and is wanted all at once; where somebody waits for all else, they are left.
  async ahead(wants: Wants, wait: Wait, idle: () => boolean, { fought, waited }: MadeFor = {}): Promise<void> {
    const { first, rest, spells, calm } = wants;
    if (fought && !wants.fought) { [wants.fought, wants.ready] = [true, undefined]; }
    const more = waited || calm && !fought ? rest : [...rest, ...spells];
    // Where there is a fight, those that a run begins with are there before anything is seen.
    const soon = fought ? [...HallMaking.lit, ...HallMaking.boxed([outline, pictures]), ...PiecePainter.soon] : [];
    if (idle()) { this.card.asked([...first, ...more]); } else { this.card.asked(soon); }
    const { large } = PiecePainter;
    if (fought) { this.card.asked([...large, ...spells]); }
    await Promise.all([this.all([...first, ...soon], wait, () => true), this.begun ? undefined : this.crowd(wait)]);
    const until = performance.now() + HallMaking.dark;
    if (fought) { await this.all([...large, ...spells], wait, () => performance.now() < until); }
    await this.all(more, wait, idle);
  }
  private async all(all: readonly Shaders[], wait: Wait, go: () => boolean): Promise<void> {
    for (const one of all) { while (go() && !this.card.made(one)) { await wait(); } }
  }
  // Until they have a body in the round, they are drawn as by hand.
  private async crowd(wait: Wait): Promise<void> {
    this.begun = true;
    try { await this.sheet.ahead(wait); } catch (e) { console.error('Nobody is drawn in the round', e); }
  }
  // What there is of it, and one more thing made as the hall is drawn. rests: whether the play stands still, as while a
  // level is chosen. A spell is made then, and not as the fight goes on, which each would hold up for a tenth of a
  // second and more: none that is not chosen there is needed before that.
  ready(wants: Wants, rests = false): Ready {
    if (wants.ready) { return wants.ready; }
    const { card } = this, { of, rest, fought, spells } = wants;
    const all = fought ? [...rest, ...PiecePainter.soon, ...spells] : rest, left = all.find(s => !card.has(s));
    // The card is at all of them from the first frame there is, by threads of its own; the last of each is done here.
    if (fought && !wants.asked) { wants.asked = true; card.asked(all); }
    const spell = left && !rest.includes(left) && !PiecePainter.soon.includes(left);
    const at = performance.now(), due = rests ? at - this.last > HallMaking.apart : !spell
      && ++this.frames % HallMaking.breath === 0;
    if (left && due && card.made(left)) { this.last = at; }
    const [flames, water, net, mirrors, throws] = [of.flames, of.water, of.net, of.mirror, of.thrown]
      .map(all => all.every(s => card.has(s))) as [boolean, boolean, boolean, boolean, boolean];
    const now = { flames, water, net, mirror: mirrors, thrown: throws };
    if (left) { return now; }
    if (!this.begun) { void this.crowd(HallMaking.soon); }
    return wants.ready = now;
  }
  private static async soon(this: void): Promise<void> { await new Promise(done => { setTimeout(done, 30); }); }
}
