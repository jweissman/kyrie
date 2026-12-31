import type { Choice } from '../presentation/choice-list';
import type { Face } from '../ports/presentation-resources';
import type { CombatScreen, HexDrawn, MemberRow, Screen } from '../presentation/screen-types';
import { LikenessFrames, type LikenessFrame } from '../presentation/likeness-frame';
import { AimSaid } from '../presentation/aim-said';
import { Surfaces } from '../presentation/surfaces';
import { Words } from '../presentation/words'; import { Hurt } from '../presentation/hurt';
import { Floors, type FloorRow } from '../presentation/floors';
import { FictionalTime } from '../time';
import { Notebook } from '../frame/notebook';
import { WhereTold } from '../frame/where-told';
import { Depth } from '../topology/depth';
import type { Framed } from '../frame/rail-marks';
import { SheetMenu } from '../frame/sheet-menu';
import { SheetApart } from '../frame/sheet-apart';
import { OpeningPages, type PageRow } from './opening-pages';

// The party's aside (DR-382; the owner, 28 December: "it should reflect HUD-style information about your party, it
// could bear the book link … it doesn't change or pause the game"): one page of the engine's that every client draws
// beside play and none leaves play for. Who is in the company and how each of them is, together or one alone large;
// whoever follows it; the light, the food and the coin; the hour; the aim followed; the hex they are in, as they know
// it (HexView: an instrument to look at, no lens: nothing on it changes a row of the page, DR-409); and at its foot
// the game's own few rows (OpeningPages.foot). No act of play is a row of it (DR-389; the owner, 28 December: "there
// really shouldn't be _any_ in the aside"): each face opens the page of whom it shows, and the aim the page the aims
// are kept on. Made afresh of each frame, so that it follows play; in a fight, from the fight's own standing of each,
// and only read. A fight that is over is not a fight here, its report still up (OR-11070). Before play, its foot
// alone.
export interface AsideMember {
  // line: what they are, in one line: their level, their people and their calling ("Level 3 dwarf warrior"; OR-11376).
  // face: who they are painted as, by which the company is drawn standing together (DR-487).
  id: string; name: string; line: string; likeness?: LikenessFrame; face?: Face;
  hp: number; maxHp: number;
  // Whether they are hurt: their hit points are drawn on the hurt alone (DR-422), and one who is whole is known by the
  // want of a mark.
  hurt?: true;
  // How they are in a word or two: their hit points, drawn on the hurt as so much of a ring and written out where none
  // is; or that they are down, and why, whole (Standing).
  said: string; down?: string;
  // What ails them, by name, each once.
  ails: string[];
  // What opens their page (HeroPage), where one can be opened now: not in a fight.
  opens?: Choice;
}
// Someone who goes with the company and is not one of it (a delver led out on a broken leg, a child brought home): by
// name, with their likeness where they have one, and that they follow, whatever slows them said (OR-11201). And one of
// the company who waits for it somewhere, with where, and what opens their page, where the way back to them is
// (OR-13999: HeroPage).
export interface AsideFollower { id: string; name: string; said: string; likeness?: LikenessFrame; opens?: Choice }
// A thing the company goes by: what it is, how much, and a word beside it. pressing: it wants seeing to.
export interface AsideFact { id: 'light' | 'food' | 'coin'; label: string; value: string; note?: string; pressing?: true }
// The aim followed, in its own words, or that none is. linked: the same words with whom and where they name linked,
// each to its page of the encyclopedia (AimNamed, KnownEntry), for a client that draws links. opens: what opens the
// page the aims are kept on, by its own words beside the label, never the aim's (OR-11378), on which a client marks
// what is unread: the journal, once the company has one; until then the page of the character's sheet that has them
// (SheetMenu.aims), where any is held.
export interface AsideAim { label: string; text: string; linked?: string; opens?: Choice }
// The hex they are in: drawn, as the world map near (HexView); its name; all of it in a line, for a client that prints
// or cannot draw it, and for a reader of the page; and what opens the map of the land, once they have it.
export interface AsideHex { drawn: HexDrawn; name: string; said: string; opens?: Choice }
export interface AsideShown {
  // where: what the place they are in stands in, and how deep under the ground (OR-13798: under the name of every room
  // until then).
  id: 'aside'; name: string; when?: { hour: string; day: string }; where?: string;
  // floor: in a dungeon, the floor they stand on and what they know of it (OR-13788).
  members: AsideMember[]; followers: AsideFollower[]; facts: AsideFact[]; floor?: FloorRow; aim?: AsideAim;
  hex?: AsideHex;
  foot: PageRow[];
}
// What the aside is made of: a frame of play, and its fight where there is one.
export type Asided = Framed & { title?: string; combat?: CombatScreen; ending?: unknown };

export class PartyAside {
  static readonly named = 'The party';
  static of(frame?: Asided): AsideShown {
    const foot = OpeningPages.foot(!!frame && !frame.ending, !!frame);
    if (!frame) { return { id: 'aside', name: this.named, members: [], followers: [], facts: [], foot }; }
    const screen = frame.screen, fight = frame.combat?.outcome ? undefined : frame.combat;
    const shut = this.shut(frame), aim = this.aim(screen, shut), floor = Floors.here(screen);
    const where = this.where(frame);
    return { id: 'aside', name: this.named, when: this.when(screen), ...where ? { where } : {},
      members: screen.party.map(m => this.member(m, shut, fight)),
      followers: [...this.followers(screen), ...this.waiting(screen, shut)],
      facts: this.facts(screen), ...floor ? { floor } : {},
      ...aim ? { aim } : {}, ...screen.hex ? { hex: this.hex(screen, screen.hex, shut) } : {}, foot };
  }
  // The map of the land is opened from the hex it holds, and opening it changes no row of the page (DR-409).
  private static hex(screen: Screen, drawn: HexDrawn, shut: boolean): AsideHex {
    return { drawn, name: Words.upper(drawn.name), said: this.known(drawn),
      ...this.mapped(screen, shut) ? { opens: this.chart } : {} };
  }
  private static readonly chart: Choice = { id: 'aside:map', label: 'The map of the land', tone: 'company', command: 'view:map' };
  // What opens the map of the land, where it can be opened now, whether or not the hex has come.
  static land(frame: Asided): Choice | undefined { return this.awaits(frame) ? this.chart : undefined; }
  private static mapped(screen: Screen, shut: boolean): boolean {
    return !shut && !screen.dark && !!screen.region?.land && Surfaces.has(screen, 'the_map');
  }
  // Whether the map will be opened from the hex, before the hex has come: its room is kept a line taller for it.
  static awaits(frame: Asided): boolean { return this.mapped(frame.screen, this.shut(frame)); }
  // Nothing is opened from it in a fight, nor once the life is over and its end is told.
  private static shut(frame: Asided): boolean {
    const fight = !!frame.combat && !frame.combat.outcome;
    return fight || (!frame.combat && (!!frame.ending || !frame.screen.running));
  }
  // Whoever the page has as with the company and as no member of it (ScreenModel.along, Portraits.joined), alive.
  private static followers(screen: Screen): AsideFollower[] {
    return screen.people.filter(p => p.companion && !p.member && p.state !== 'dead').map(p => {
      const likeness = p.portrait && LikenessFrames.of({ portrait: p.portrait });
      return { id: p.id, name: Words.upper(p.name.split(', ')[0]!), said: p.lame ? 'with you, lame' : 'with you',
        ...likeness ? { likeness } : {} };
    });
  }
  private static waiting(screen: Screen, shut: boolean): AsideFollower[] {
    return (screen.waiting ?? []).map(w => {
      const likeness = w.portrait && LikenessFrames.of({ portrait: w.portrait });
      return { id: w.id, name: w.name, said: w.said, ...likeness ? { likeness } : {}, ...shut ? {}
        : { opens: { id: `aside:waiting:${w.id}`, label: w.name, tone: 'company' as const, command: `view:hero:${w.id}` } } };
    });
  }
  private static aim(screen: Screen, shut: boolean): AsideAim | undefined {
    const aim = AimSaid.roomy(screen), who = screen.party[0], notes = Surfaces.has(screen, 'the_journal');
    // No page is read in the pitch dark (OR-2321), and with no aim held and no journal there is none to read: "See your
    // aims" had opened the character's health and qualities (OR-11561).
    const seen = !shut && !screen.dark && !!who, held = Notebook.meaning(screen);
    const opens = seen && (notes || held) ? { opens: { id: 'aside:aim', label: notes ? 'View in journal' : 'See your aims',
      tone: 'company', command: notes ? 'view:journal'
        : `view:company:${who.id}#${SheetApart.page(SheetMenu.aims)}` } as const } : {};
    return aim ? { label: aim.parts ? `Your aim, ${aim.parts}` : 'Your aim', text: aim.text,
      ...'opens' in opens && aim.linked ? { linked: aim.linked } : {}, ...opens }
      : seen ? { label: 'Your aim', text: held ? 'None followed' : 'None yet', ...opens } : undefined;
  }
  private static where({ title, screen }: Asided): string {
    if (!title || !screen.place) { return ''; }
    const { name, depth } = screen.place, near = WhereTold.nearest({ title, screen }, name);
    return [...near.filter(n => n !== name), depth && !Floors.here(screen) ? Depth.where(screen.place) : ''].filter(Boolean).join(', ');
  }
  // The hour as the clock has it, and what of the day it is: "Day 2, 8:40 a.m." and "Morning, fair, 24 Wolfmoon".
  private static when(s: Screen): NonNullable<AsideShown['when']> {
    const part = FictionalTime.part(s.elapsed);
    return { hour: s.clock, day: [Words.upper(part), s.weather, s.date?.short].filter(Boolean).join(', ') };
  }
  // One of the company as they stand: in a fight, as the fight has them.
  private static member(m: MemberRow, shut: boolean, combat?: CombatScreen): AsideMember {
    const now = combat?.allies.find(a => a.id === m.id), maxHp = now?.maxHp ?? m.maxHp;
    const hp = Math.max(0, now?.hp ?? m.hp);
    const down = now ? now.down || hp <= 0 : !!m.fallen || hp <= 0;
    const under = now ? now.statuses.filter(s => !s.helps).map(s => s.name) : m.conditions;
    const ails = [...new Set(under.map(c => c.toLowerCase()))];
    return { id: m.id, name: m.name, line: `Level ${m.level} ${m.line}`, ...m.likeness ? { likeness: m.likeness } : {},
      ...m.face ? { face: m.face } : {}, hp, maxHp, ...hp < maxHp ? { hurt: true } : {}, said: down ? 'Down' : Hurt.word({ hp, maxHp })
        ?? `${hp} hit points, unhurt`,
      ...down ? { down: m.fallen ?? 'Down, and out of the fight.' } : {}, ails,
      ...shut || !m.sheet ? {} : { opens: { id: `aside:member:${m.id}`, label: m.name, tone: 'company',
        command: `view:hero:${m.id}` } } };
  }
  // The light only where it bears on anything (the engine says it there alone: Screen.expedition.light), or where there
  // is none; the food by the day and when it is next eaten; the coin where it is counted (OR-7451: a prince's is not).
  private static facts(s: Screen): AsideFact[] {
    const e = s.expedition, p = s.purse;
    const light: AsideFact[] = e.light || s.dark ? [{ id: 'light', label: 'Light', value: e.light ? Words.upper(e.light) : 'None',
      ...s.dark ? { pressing: true } : {} }] : [];
    const food: AsideFact = { id: 'food', label: 'Food', value: p.rations ? `${p.rations} ${p.rations === 1 ? 'ration' : 'rations'}`
      : 'None', ...e.hungry ? { note: 'hungry' }
      : e.nextMeal ? { note: `${e.hungryWork ? 'hungry work below, ' : ''}next at ${e.nextMeal}` } : {},
    ...e.hungry || !p.rations ? { pressing: true } : {} };
    return [...light, food, ...p.uncounted ? [] : [{ id: 'coin', label: 'Coin',
      value: `${p.coin} ${p.currency ?? 'coin'}` } as const]];
  }
  // What the aside says, a line each, for a client that prints it (the terminal): the hour, each of the company, what
  // they go by, the aim.
  static lines(a: AsideShown): string[] {
    return [...a.when ? [`${a.when.hour} · ${a.when.day}`] : [], ...a.where ? [a.where] : [],
      ...a.members.map(m => `${m.name}, ${m.line.toLowerCase()}: ${this.how(m)}`),
      ...a.followers.map(f => `${f.name}, ${f.said}`),
      ...a.facts.map(f => `${f.label}: ${f.value}${f.note ? `, ${f.note}` : ''}`),
      ...a.floor ? [Floors.line(a.floor)] : [],
      ...a.aim ? [`${a.aim.label}: ${a.aim.text}`] : [], ...a.hex?.said ? [a.hex.said] : []];
  }
  // How one of them is, and with what they are; and what they are and how, for their own row.
  static how(m: AsideMember): string {
    return `${[m.said, ...m.ails].join(', ')}${m.down ? `. ${m.down}` : ''}`;
  }
  static said(m: AsideMember): string { return `${m.line}: ${this.how(m)}`; }
  // The hex in a line: the places known in it, the nearest the middle first, and of each whether the company is there
  // or whether the aim goes there: never both, for a company in the town its next step is in had been told that the
  // town was its aim, over an aim to go up to the stones (OR-12072). The open country, which has the hex's own name,
  // only where one of them holds.
  private static known(hex: HexDrawn): string {
    const named = hex.places.filter(p => p.name !== hex.name || p.here || p.aim);
    const said = named.toSorted((a, b) => this.out(a) - this.out(b)).map(p => {
      const mark = p.here ? 'you are here' : p.aim ? 'your aim' : undefined;
      return mark ? `${p.name} (${mark})` : p.name;
    });
    return said.length ? `Known hereabouts: ${said.join('; ')}` : '';
  }
  private static out(p: HexDrawn['places'][number]): number { return Math.hypot(p.x - 0.5, p.y - 0.5); }
}
