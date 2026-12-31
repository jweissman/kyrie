import type { Choice } from '../presentation/choice-list';
import type { Frame } from '../creation/protocol';
import type { Offered } from '../presentation/offer';
import { Attending } from '../presentation/attending';
import { Doable } from '../presentation/doable';
import { Emphasis } from '../presentation/emphasis';
import { HeldActs } from '../presentation/held-acts';
import { Obligations } from '../presentation/obligations';
import { PerkAsked } from '../presentation/perk-asked';
import { Promotion } from '../presentation/promotion';
import type { Tier, Why } from '../presentation/glance-types';
import { DoableJourneys } from '../presentation/doable-journeys';
import type { MenuNode } from './menu-tree';
import { PlaceMarks } from './place-marks';
import { Pulled } from './pulled';
import { RowDepth } from './row-depth';
import { ThingAsked } from './thing-asked';
import type { ToldPart } from './scene-told';
import { WayBack } from './way-back';

// told: what the page tells, where it tells the place (SceneTold).
export type Seen = Pick<Frame, 'screen' | 'leaf'> & { told?: readonly ToldPart[] };

// The resting page in the making, as the passes that seat its four rows (FourSeats) and the rows past them (PlaceRest)
// read it: what the engine offers here, the way back, how many rows are left for acts, and which row is the aim's gold
// or a danger. Each worked out once, when first asked. Nothing here decides: which row gives its place to which is a
// pass's, and their list says in what order (DR-429).
export class RestingPage {
  // The most rows a page has, Back and More… counted (DR-267).
  static readonly most = 4;
  private readonly kept = new Map<string, unknown>();
  // reserved: how many of the four a row of the question's own has taken (SpeechOwed).
  constructor(readonly frame: Seen, readonly menu: MenuNode, readonly reserved = 0) {}
  // Every choice of the scene, whoever's or whatever's it is.
  get all(): Choice[] {
    return this.once('all', () => [...Attending.all(this.menu.choices),
      ...Attending.all(this.menu.scene.subjects.flatMap(x => x.choices))]);
  }
  // What the engine offers first, each as the row that does it; a thing of several acts leads with the act it is led
  // for, its others behind it (OR-11130).
  get led(): Choice[][] {
    return this.once('led', () => (this.frame.leaf.glance?.offer?.primary ?? [])
      .map(o => ThingAsked.rows(this.frame, this.menu, RestingPage.chosen(this.frame, this.all, o), o.command)));
  }
  // The way the company came, which takes the fourth place (OR-8724), once, whatever else leads that way (WayBack).
  // None while somebody dying waits on an answer: it is behind the one row of the ways then (FourSeats.dying).
  get came(): Choice | undefined {
    return this.once('came', () => (this.owed.length ? undefined : WayBack.of(this.frame, this.menu)));
  }
  // The answers to whoever is dying here and waits on one, a row each (Glance.owed); none where something here means
  // the company harm, which is met first.
  get owed(): Choice[] {
    return this.once('owed', () => {
      const { glance } = this.frame.leaf;
      if (glance?.acts.some(a => a.why === 'danger')) { return []; }
      return (glance?.owed ?? []).flatMap(o => this.all.find(c => c.command === o && !c.disabled) ?? [])
        .map(c => (c.alone ? { ...c, label: c.alone } : c));
    });
  }
  get room(): number { return RestingPage.most - this.reserved - (this.came ? 1 : 0); }
  // Whether every lens is out (OR-8629; the diamond stands where two or more are offered, OR-8296): then the four are
  // all the first page holds, no page turned on from it (doc/design/menu-items.md rule 4, "The default view has no
  // More…"), and the rest is a lens away.
  get lensed(): boolean { return Object.keys(this.frame.leaf.glance?.lenses ?? {}).length > 1; }
  // The way all the way out (Compass), by its command.
  get out(): string | undefined { return this.frame.leaf.glance?.compass?.out?.command; }
  // The rest's rows with a reason to be offered, but the way back's own.
  get reasoned(): Choice[] {
    return (this.frame.leaf.glance?.offer?.rest ?? []).filter(o => o.whys?.length)
      .map(o => RestingPage.chosen(this.frame, this.all, o)).filter(c => c.command !== this.came?.command);
  }
  // What of it is led for a reason of this tier or one before it (Promotion.tiers: what presses, what the company is
  // about, what it needs, what the place has), and not as a way on alone, whose place is worked out by itself
  // (OnwardRows).
  ledFor(tier: Tier): Choice[] {
    return this.once(`for:${tier}`, () => (this.frame.leaf.glance?.offer?.primary ?? []).flatMap((o, i) =>
      (o.whys?.some(w => Promotion.tiers[w][0] <= tier && w !== 'deeper' && !HeldActs.idle.has(w))
        ? this.led[i]!.slice(0, 1) : [])));
  }
  // Whether a row leaves the place: a way or a journey, as the engine offers it, or one that turns to the rows that do.
  leaves(c: Choice): boolean {
    const ways = this.once('ways', () => {
      const offer = this.frame.leaf.glance?.offer;
      return new Set([...offer?.primary ?? [], ...offer?.rest ?? []].filter(o => ['go', 'journey'].includes(o.type))
        .flatMap(o => [o.choice, o.command ?? o.choice]));
    });
    return !!c.command?.startsWith('focus:page:') || ways.has(c.id) || ways.has(c.command ?? '');
  }
  golden(c: Choice): boolean { return this.tone(c) === 'gold'; }
  private tone(c: Choice): string | undefined { return this.of('tone', c, () => PlaceMarks.tone(this.menu, c)); }
  // Whether it is the aim's: its gold, or the way that the page's own need says is its way, at a risk (HeldActs.risk).
  // The last of what the engine leads with, that one lay under More… wherever the way back had the fourth row, and the
  // page that named it had no row to go by (thorn's mage at the head of the stair, twice; OR-12531).
  aims(c: Choice): boolean { return this.golden(c) || this.risked(c); }
  risked(c: Choice): boolean { return !!this.risk && c.id === this.risk.id; }
  private get risk(): Choice | undefined {
    return this.once('risk', () => {
      const { glance } = this.frame.leaf, offer = glance?.offer, way = glance && HeldActs.risk(glance);
      const o = way && [...offer?.primary ?? [], ...offer?.rest ?? []].find(x => x.choice === way.choice);
      return o && RestingPage.chosen(this.frame, this.all, o);
    });
  }
  // What gives its place among the four to nothing: the aim's gold or its way at a risk, what it waits on done here,
  // a danger, what will not wait, whoever has something new to say, an act begun here, each answer to what one of the
  // company asks here, and what pulls next once an aim is seen through (Pulled).
  stays(c: Choice): boolean {
    return ['gold', 'red'].includes(this.tone(c) ?? '') || c === this.pressing || c === this.word
      || c === this.advance || this.risked(c) || this.begun(c) || this.answers.includes(c) || Pulled.is(this.frame, c);
  }
  // The answers to what one of the company asks here, led side by side, and what lies here to be taken, which is the
  // other answer where it is a dead man's silver: a stair had the place of each in turn (OR-14044).
  private get answers(): readonly Choice[] {
    return this.once('answers', () => {
      const own = this.whose('favour', 'ends');
      return own.length ? [...own, ...this.whose('spoils').slice(0, 1)] : [];
    });
  }
  private whose(...whys: Why[]): Choice[] {
    return (this.frame.leaf.glance?.offer?.primary ?? [])
      .flatMap((o, i) => (whys.every(w => o.whys?.includes(w)) ? this.led[i]!.slice(0, 1) : []));
  }
  // Whether the company stands in a room of a site.
  get within(): boolean { return this.frame.screen.path.some(p => p.kind === 'site'); }
  // Whether it is something here for the company to have: a wonder to take up, coins to gather.
  prize(c: Choice): boolean {
    return c.tone === 'thing' && (PlaceMarks.of(this.menu, [c])[c.id] ?? [])
      .some(l => l.witnesses.some(w => w.aspects.includes('payoff')));
  }
  // Whether it goes on with an act the company has begun here (LeadsOn.begun).
  begun(c: Choice): boolean { return !!c.command && !!this.frame.leaf.glance?.begun?.includes(c.command); }
  // Whether it is an act of the place's that opens a way from here (LeadsOn.begun's works).
  works(c: Choice): boolean {
    return !!c.command && !!this.frame.leaf.glance?.works?.includes(c.command);
  }
  // The first that does here what the aim waits on. The box the map had marked, dug up a moment before, had given its
  // place to the way to the town, and lay under "Time" (impatient-presser-v3-9, P12 and P94; OR-12677).
  private get advance(): Choice | undefined {
    return this.once('advance', () => {
      const n = (this.frame.leaf.glance?.offer?.primary ?? []).findIndex(o => o.whys?.includes('advance'));
      return n < 0 ? undefined : this.led[n]?.[0];
    });
  }
  // The first the engine leads to for something new to say to the company (Anew, OR-12411), owed a place among the four
  // until they are spoken to: led fourth, they had been put off the page by the way out of the room. None while a perk
  // is asked as the four (PerkAsked), which is had before anything else.
  get word(): Choice | undefined {
    return this.once('word', () => {
      const primary = this.frame.leaf.glance?.offer?.primary ?? [], n = primary.findIndex(o => o.whys?.includes('anew'));
      return n < 0 || PerkAsked.told(this.frame.screen, primary) ? undefined : this.led[n]?.[0];
    });
  }
  // Whether a row gives its place before the word does: never the word, nor, where no mark is drawn for the word, a row
  // one is drawn on (Obligations.yields).
  before(c: Choice): boolean {
    const { word } = this;
    return c !== word && !(word && !this.drawn(word) && this.drawn(c));
  }
  // Whether the page draws a mark on it, a colour or somebody who might join.
  private drawn(c: Choice): boolean {
    return (PlaceMarks.of(this.menu, [c])[c.id] ?? []).some(l => l.witnesses.some(w =>
      w.aspects.some(a => Emphasis.lights.includes(a))));
  }
  // The first of what the engine offers because it will not wait (Obligations.urgent: an answer owed, a favour with its
  // hours). An arm with eight hours to be saved had led the page in the dark, and once a torch was lit gave its row to
  // the ways on and lay under "People, things and time" (impatient-presser-v3-7, P40 and P41; OR-11891).
  private get pressing(): Choice | undefined {
    return this.once('pressing', () => {
      const n = (this.frame.leaf.glance?.offer?.primary ?? [])
        .findIndex(o => o.whys?.some(w => Obligations.urgent.includes(w)));
      return n < 0 ? undefined : this.led[n]?.[0];
    });
  }
  // The row one of the four is: the menu's own choice that does it, else the act as offered, done by its command, or by
  // the map where it is a journey beyond the hex (Doable's chart: from the middle of a road, OR-10553).
  static chosen(frame: Seen, all: Choice[], o: Offered): Choice {
    const held = all.find(c => c.id === o.choice) ?? all.find(c => !!o.command && c.command === o.command);
    if (held) { return held.id !== o.choice && o.choice.startsWith('mend:') ? this.tended(held, o) : held; }
    const row = frame.leaf.glance && Doable.one(frame.leaf.glance, frame.screen, o.choice, o.command);
    // Led with beyond the hex and not the aim's own: the map's one row, as the engine has it (DoableJourneys.charting).
    const map = !row?.chart && all.find(c => c.id === 'view:map');
    if (map && DoableJourneys.beyond(frame.screen, { command: o.command, exit: o.choice })) { return map; }
    return { id: o.choice, label: o.label, tone: 'way', command: row?.chart ? row.does! : o.command ?? o.choice };
  }
  // Somebody hurt, led with by the best of what several things would do for them: by whose hurt it is, and what is
  // done said under it. "Giles Hale: cast Cure Minor Wounds" had said nothing of Joyce, near death, and had not the
  // gold that was hers (OR-13638). Not said again where the row is called by it.
  private static tended(best: Choice, o: Offered): Choice {
    return { ...best, id: o.choice, drawnAs: best.id, label: o.label, titled: true, tone: 'company',
      note: RowDepth.repeats(o.label, best.label) ? '' : best.label };
  }
  once<T>(key: string, read: () => T): T {
    if (!this.kept.has(key)) { this.kept.set(key, read()); }
    return this.kept.get(key) as T;
  }
  // The same of one row, which is asked of it for each way that the place could be laid (Gathering).
  of<T>(key: string, c: Choice, read: () => T): T {
    const rows = this.once(`row:${key}`, () => new Map<Choice, T>());
    if (!rows.has(c)) { rows.set(c, read()); }
    return rows.get(c) as T;
  }
}
