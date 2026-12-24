import type { Choice } from '../presentation/choice-list';
import type { CombatScreen, MemberRow, Screen } from '../presentation/screen-types';
import type { LikenessFrame } from '../presentation/likeness-frame';
import type { Leaf } from '../presentation/fold';
import type { RailLens } from '../presentation/glance-types';
import { AimSaid } from '../presentation/aim-said';
import { Words } from '../presentation/words';
import { FictionalTime } from '../time';
import { RailMarks, type Framed, type RailMark } from '../frame/rail-marks';
import { OpeningPages, type PageRow } from './opening-pages';

// The party's aside (DR-382; the owner, 28 December: "it should reflect HUD-style information about your party, it
// could bear the book link … it doesn't change or pause the game"): one page of the engine's that every client draws
// beside play and none leaves play for. Who is in the company and how each of them is, the first of them large; the
// light, the food and the coin; the hour; the aim followed; then the book and Yourself, which were the rail's misfits
// (OR-9217); and at its foot the game's own few rows (OpeningPages.foot). Made afresh of each frame, so that it follows
// play; in a fight, from the fight's own standing of each. Before play, its foot alone.
export interface AsideMember {
  id: string; name: string; line: string; likeness?: LikenessFrame;
  hp: number; maxHp: number;
  // How they are in a word or two: their hit points, or that they are down; and why, whole (Standing), where they are.
  said: string; down?: string;
  // What ails them, by name, each once.
  ails: string[];
  // The act that opens their page (HeroPage), where one can be opened now: not in a fight.
  opens?: Choice;
}
// A thing the company goes by: what it is, how much, and a word beside it. pressing: it wants seeing to.
export interface AsideFact { id: 'light' | 'food' | 'coin'; label: string; value: string; note?: string; pressing?: true }
// A row of the aside that is play's: the engine's act, and what its indicator is the fold of; on: its page is shown
// now; book: the book's or your character's page, on which a client marks what is unread.
export interface AsideRow { choice: Choice; leaves: Leaf[]; on?: true; book?: true }
export interface AsideShown {
  id: 'aside'; name: string; when?: { hour: string; day: string };
  members: AsideMember[]; facts: AsideFact[]; aim?: { label: string; text: string }; rows: AsideRow[];
  foot: PageRow[];
}
// What the aside is made of: a frame of play, and its fight where there is one.
export type Asided = Framed & { combat?: CombatScreen; ending?: unknown };

export class PartyAside {
  static readonly named = 'The party';
  static of(frame?: Asided, open?: RailLens): AsideShown {
    const foot = OpeningPages.foot(!!frame && !frame.ending, !!frame);
    if (!frame) { return { id: 'aside', name: this.named, members: [], facts: [], rows: [], foot }; }
    const screen = frame.screen, aim = AimSaid.roomy(screen), fighting = !!frame.combat;
    return { id: 'aside', name: this.named, when: this.when(screen),
      members: screen.party.map(m => this.member(m, frame.combat)), facts: this.facts(screen),
      ...aim ? { aim: { label: aim.parts ? `Your aim, ${aim.parts}` : 'Your aim', text: aim.text } } : {},
      rows: fighting || frame.ending ? [] : RailMarks.asided(frame, open).map(m => this.row(m)), foot };
  }
  // The hour as the clock has it, and what of the day it is: "Day 2, 8:40 a.m." and "Morning, fair, 24 Wolfmoon".
  private static when(s: Screen): NonNullable<AsideShown['when']> {
    const part = FictionalTime.part(s.elapsed);
    return { hour: s.clock, day: [Words.upper(part), s.weather, s.date?.short].filter(Boolean).join(', ') };
  }
  // One of the company as they stand: in a fight, as the fight has them.
  private static member(m: MemberRow, combat?: CombatScreen): AsideMember {
    const now = combat?.allies.find(a => a.id === m.id), maxHp = now?.maxHp ?? m.maxHp;
    const hp = Math.max(0, now?.hp ?? m.hp);
    const down = now ? now.down || hp <= 0 : !!m.fallen || hp <= 0;
    const ails = [...new Set((now ? now.statuses : m.conditions).map(c => c.toLowerCase()))];
    return { id: m.id, name: m.name, line: Words.upper(m.line), ...m.likeness ? { likeness: m.likeness } : {},
      hp, maxHp, said: down ? 'Down' : hp < maxHp ? `${hp} of ${maxHp}` : `${hp}, unhurt`,
      ...down ? { down: m.fallen ?? 'Down, and out of the fight.' } : {}, ails,
      ...combat || !m.sheet ? {} : { opens: { id: `aside:member:${m.id}`, label: m.name, tone: 'company',
        command: `view:hero:${m.id}` } } };
  }
  // The light only where it bears on anything (the engine says it there alone: Screen.expedition.light), or where there
  // is none; the food by the day and when it is next eaten; the coin where it is counted (OR-7451: a prince's is not).
  private static facts(s: Screen): AsideFact[] {
    const e = s.expedition, p = s.purse;
    const light: AsideFact[] = e.light || s.dark ? [{ id: 'light', label: 'Light', value: e.light ? Words.upper(e.light) : 'None',
      ...s.dark ? { pressing: true } : {} }] : [];
    const food: AsideFact = { id: 'food', label: 'Food', value: p.rations ? `${p.rations} ${p.rations === 1 ? 'ration' : 'rations'}`
      : 'None', ...e.hungry ? { note: 'hungry' } : e.nextMeal ? { note: `next at ${e.nextMeal}` } : {},
    ...e.hungry || !p.rations ? { pressing: true } : {} };
    return [...light, food, ...p.uncounted ? [] : [{ id: 'coin', label: 'Coin',
      value: `${p.coin} ${p.currency ?? 'coin'}` } as const]];
  }
  private static row(m: RailMark): AsideRow {
    const book = m.part === 'book' || m.part === 'keep';
    return { choice: m.act ? { ...m.act, label: m.label } : { id: `aside:${m.part}`, label: m.label, tone: 'company',
      command: `view:${m.view}` }, leaves: m.leaves ?? [], ...m.on ? { on: true } : {}, ...book ? { book: true } : {} };
  }
  // What the aside says, a line each, for a client that prints it (the terminal): the hour, each of the company, what
  // they go by, the aim.
  static lines(a: AsideShown): string[] {
    return [...a.when ? [`${a.when.hour} · ${a.when.day}`] : [],
      ...a.members.map(m => `${m.name}, ${m.line}: ${m.said}${m.ails.length ? `, ${m.ails.join(', ')}` : ''}`
        + `${m.down ? `. ${m.down}` : ''}`),
      ...a.facts.map(f => `${f.label}: ${f.value}${f.note ? `, ${f.note}` : ''}`),
      ...a.aim ? [`${a.aim.label}: ${a.aim.text}`] : []];
  }
}
