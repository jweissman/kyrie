#!/usr/bin/env bun
// What each screen of a first hour says at once (the owner, 29 November, after playing mono: "prose density is still
// a terrible problem … a screen shouldn't give you that much at once"; src/presentation/screen-economy.ts). A life
// made by the engine's own creation on the reference seed and followed by the page's leads (FirstHour, HonestPlayer),
// as WordsRead walks it; after each move, and as a journey ends (HonestPlayer.arrived: the walker's pause after it had
// been read in its place), the screen's flow: what the terminal's scene tells of it (TerminalScene, the one
// presentation) and, after something said to someone, what the talk's page adds under the answer (TalkLines: what is
// known now, an aim). Of each screen:
//   lines, words, clauses (ScreenEconomy.clauses): its most, and the screens past four lines or ten clauses;
//   doubled: an aim said in the flow that the menu offers already (held by the company: offered to follow, or
//     followed);
//   updates: an engine update in the flow (experience, a level, a thing or coin got: the engine log's);
//   unsensed, mixed: sentences of no sense, and of more than one. A sentence's senses are read from its words, a
//     speech heard to its end (ScreenEconomy.heard). One with none is counted where it is neither an act told (known
//     by what its line was made as) nor a place's own line, which reaches by the sense the language declares for it
//     (Senses), unless it tells what was (ScreenEconomy.history): what is left is what the owner asked to have out of
//     the flow, a thing known and a word of the engine's.
// The golden walk (a warrior) and three more first hours (a mage, a monk, a thief), each forty moves.
//   bun scripts/quality/screen-census.ts [--callings=warrior,mage,monk,thief] [--moves=40] [--show]
import '../../src/boot/preload';
import { FirstHour } from '../../test/support/first-hour';
import { HonestPlayer } from '../../test/support/honest-player';
import { TerminalScene, type Turned } from '../../src/cli/terminal-scene';
import { Typography } from '../../src/presentation/typography';
import { Sentences } from '../../src/presentation/sentences';
import { AimSaid } from '../../src/presentation/aim-said';
import { ScreenEconomy } from '../../src/presentation/screen-economy';
import { TalkLines } from '../../src/frame/talk-lines';
import { FictionalTime } from '../../src/time';
import type { Choice } from '../../src/presentation/choice-list';
import { CompanySenses } from '../../src/presentation/company-senses';
import type { ExchangeLine, Leaf } from '../../src/presentation/narrator';
import type { Screen } from '../../src/presentation/screen-types';
import { Senses, type Sense } from 'kyr-lang';
import type { Reading } from './walk-timings';

export interface Screened { at: string; lines: string[]; words: number; clauses: number; doubled: string[];
  updates: string[]; unsensed: string[]; mixed: string[] }
// What a line of the flow was made as: an act told, or a place's own line by the sense it reaches by.
type Made = 'done' | Sense;
export interface Census { screens: Screened[]; most: { lines: number; words: number; clauses: number };
  crowded: number; doubled: number; updates: number; unsensed: number; mixed: number; sentences: number }
export class ScreenCensus {
  static readonly callings = ['warrior', 'mage', 'monk', 'thief'];
  static readonly moves = 40;
  // An engine update read in a screen's words, as a player reads them: the census's own witness that none is in the
  // flow. The engine knows an update by what its line was made as (ScreenEconomy.updated, OR-5203) and reads none of
  // these; they are the readings it had, kept here as the instrument that checks it (and test/small/update-typed's
  // oracle).
  static readonly updates: readonly RegExp[] = [
    /\b(gains?|each gain) \d+ experience\b/, /\breaches level \d+\b/, /^[A-Z][\w’' -]* gains \d+ [^.]+\.$/,
    /[−-]\d+ coin\b/, /\+\d+ coin\b/, /\bcoin \(\d+ now\)/, /^You know this floor now\b/,
  ];
  static update(text: string): boolean { return this.updates.some(r => r.test(text)); }
  // A screen past these is crowded (the owner: "a screen shouldn't give you that much at once").
  static readonly bounds = { lines: 4, clauses: 10 };
  static async walk(calling: string, moves = this.moves): Promise<Screened[]> {
    const { s } = await FirstHour.made(calling), h = new HonestPlayer(s), scene = new TerminalScene();
    // The opening asked for once, as a client asks for it: the first place leaves out what it told.
    const first = scene.leaf(s.campaign, h.glanced.screen, h.glanced.told);
    const out = [...this.opening(first), this.screen(h, scene, { turned: 'arrive', at: 'the first screen',
      talked: false, page: { screen: h.glanced.screen, leaf: first } })];
    h.reads = true;
    for (let i = 0; i < moves && s.campaign.running; i++) {
      const from = h.log.length, ok = await h.step(), log = h.log.slice(from);
      const talked = log.some(l => l.startsWith('  says: '));
      out.push(this.screen(h, scene, { turned: h.arrived || h.glanced.leaf.moved ? 'arrive' : 'act',
        at: `${calling} ${i + 1}: ${log.join(' ')}`, talked, ...h.arrived ? { page: h.arrived } : {} }));
      if (!ok) { break; }
    }
    return out;
  }
  // An aim taken up, told by its words again: once "You set your mind to it: …"; and as a telling of the row that took
  // it up would say it, "You resolve to …" or "You take up the aim: …" (the rows say "Resolve to …", OR-8003). Its
  // words matched as such a telling says them, in any case: its title, its title cut short, or its act.
  private static taken(line: string, aims: { text: string }[] | undefined): boolean {
    if (!/^You (?:set your mind to it: |resolve to |take up the aim: )/.test(line)) { return false; }
    const said = line.toLowerCase();
    return (aims ?? []).map(a => Typography.plain(a.text)).some(text => [AimSaid.title(text), AimSaid.short(text),
      AimSaid.act(text)].some(t => !!t && said.includes(t.toLowerCase())));
  }
  // An opening is told a page at a time, each brought on by the player (PrologueStage, OpeningQuestion): each of its
  // beats is a screen, and whoever is met on the way in another. They had been added up as one.
  private static opening({ prologue: p }: Leaf): Screened[] {
    return p ? [...p.beats, ...p.meeting ? [p.meeting.text] : []].map((l, i) =>
      this.read(`the opening, page ${i + 1}`, [Typography.plain(l)])) : [];
  }
  private static screen(h: HonestPlayer, scene: TerminalScene, { turned, at, talked, page }: { turned: Turned;
    at: string; talked: boolean; page?: { screen: Screen; leaf: Leaf } }): Screened {
    const g = h.glanced, screen = page?.screen ?? g.screen;
    const leaf = page?.leaf ?? scene.leaf(h.s.campaign, screen, g.told);
    scene.lines(screen, leaf, turned);
    const told = scene.told.at(-1)!.lines;
    // What a talk's page draws under the answer besides it: what is known now, an aim.
    const noted = talked ? TalkLines.lines(g.frame(), { id: 'said' } as Choice, '')
      .filter(l => l.kind === 'learned' || l.kind === 'aim').map(l => l.text) : [];
    const lines = [...told, ...noted].map(l => Typography.plain(l)).filter(l => l.trim());
    const held = (screen.aims ?? []).map(a => AimSaid.title(Typography.plain(a.text)));
    const doubled = lines.filter(l => noted.includes(l) && held.some(t => l.includes(t))
      || this.taken(l, screen.aims));
    return this.read(at, lines, doubled, this.made(h, screen, leaf));
  }
  // What each line of a screen was made as, by its words: an act's telling (whoever did it), its fight or what the
  // engine tells of what it came to; or something seen here, by the sense its observation declares, a sentence at a
  // time (a place is recalled by one), the dark by sight. Any other (a rule's word, the time gone by, an aim's) is made
  // as neither.
  private static made(h: HonestPlayer, screen: Screen, leaf: Leaf): Map<string, Made> {
    const defs = CompanySenses.observations(h.s.campaign), out = new Map<string, Made>();
    for (const o of screen.observed) {
      const def = defs.get(o.id.split('@')[0]!), sense = def ? Senses.of(def) : o.id === 'darkness' ? 'sight' : undefined;
      for (const x of sense ? Sentences.split(Typography.plain(Typography.curl(FictionalTime.prose(o.text)))) : []) {
        out.set(x, sense!);
      }
    }
    // And a sentence at a time, where what tells one thing is told as one paragraph (ToldLines.paragraphs).
    for (const l of (leaf.exchange?.lines ?? []).filter(x => this.done(x))) {
      for (const x of [l.text, ...Sentences.split(l.text)]) { out.set(Typography.plain(x), 'done'); }
    }
    return out;
  }
  private static done(l: ExchangeLine): boolean {
    return !l.passageOfTime && (l.kind === 'fight' || !!l.consequences?.length || !!l.source?.startsWith('act:')
      || l.kind === 'telling' && !l.source?.startsWith('rule:') || this.taking.test(l.text));
  }
  // Coin taken, told by the rule that counts it (data/generation/deep/rooms.kyrt's coins): the act's own word.
  private static readonly taking = /^You take [\w-]+ coin\.$/;
  private static read(at: string, lines: string[], doubled: string[] = [], made = new Map<string, Made>()): Screened {
    const heard = lines.flatMap(l => ScreenEconomy.heard(l)
      .map(s => ({ ...s, made: made.get(s.text) ?? made.get(l) })));
    return { at, lines, words: lines.reduce((n, l) => n + l.split(/\s+/).filter(w => /\w/.test(w)).length, 0),
      clauses: ScreenEconomy.clausesOf(lines), doubled, updates: lines.filter(l => ScreenCensus.update(l)),
      unsensed: heard.filter(s => !s.senses.length && (!s.made || s.made !== 'done' && ScreenEconomy.history(s.text)))
        .map(s => s.text),
      mixed: heard.filter(s => s.senses.length > 1).map(s => s.text) };
  }
  static async census(callings = this.callings, moves = this.moves): Promise<Census> {
    const screens: Screened[] = [];
    for (const c of callings) { screens.push(...await this.walk(c, moves)); }
    return { screens, most: { lines: this.most(screens, s => s.lines.length), words: this.most(screens, s => s.words),
      clauses: this.most(screens, s => s.clauses) },
    crowded: screens.filter(s => s.lines.length > this.bounds.lines || s.clauses > this.bounds.clauses).length,
    doubled: this.sum(screens, s => s.doubled.length), updates: this.sum(screens, s => s.updates.length),
    unsensed: this.sum(screens, s => s.unsensed.length), mixed: this.sum(screens, s => s.mixed.length),
    sentences: this.sum(screens, s => s.lines.flatMap(l => Sentences.split(l)).length) };
  }
  static most(screens: readonly Screened[], f: (s: Screened) => number): number {
    return Math.max(0, ...screens.map(f));
  }
  static sum(screens: readonly Screened[], f: (s: Screened) => number): number {
    return screens.reduce((n, s) => n + f(s), 0);
  }
  static said(c: Census): string {
    return `screens ${c.screens.length} · most lines ${c.most.lines}, words ${c.most.words}, clauses ${c.most.clauses} · `
      + `crowded ${c.crowded} · doubled aims ${c.doubled} · updates in the flow ${c.updates} · of ${c.sentences} `
      + `sentences, unsensed ${c.unsensed}, mixed ${c.mixed}`;
  }
  // The experience gate's readings (scripts/quality), each a count that may only fall.
  static readonly measures = ['crowded', 'lines', 'clauses', 'doubled', 'updates', 'unsensed', 'mixed'] as const;
  static async played(): Promise<Record<typeof ScreenCensus.measures[number], Reading>> {
    const c = await this.census(), note = `over ${c.screens.length} screens of ${this.callings.join(', ')}`;
    const of = `of ${c.sentences} sentences`;
    return { crowded: { value: c.crowded, note }, lines: { value: c.most.lines, note },
      clauses: { value: c.most.clauses, note }, doubled: { value: c.doubled, note },
      updates: { value: c.updates, note },
      unsensed: { value: c.unsensed, note: of }, mixed: { value: c.mixed, note: of } };
  }
  static async main(args: string[]): Promise<number> {
    const callings = args.find(a => a.startsWith('--callings='))?.slice(11).split(',') ?? this.callings;
    const moves = Number(args.find(a => a.startsWith('--moves='))?.slice(8) ?? this.moves);
    const c = await this.census(callings, moves);
    if (args.includes('--show')) {
      for (const s of c.screens.filter(x => x.lines.length > this.bounds.lines || x.clauses > this.bounds.clauses
        || x.doubled.length || x.updates.length || x.unsensed.length)) {
        console.log(`[${s.lines.length} lines, ${s.clauses} clauses] ${s.at}\n  ${s.lines.join('\n  ')}`
          + `${s.doubled.length ? `\n  doubled: ${s.doubled.join(' | ')}` : ''}`
          + `${s.updates.length ? `\n  updates: ${s.updates.join(' | ')}` : ''}`
          + `${s.unsensed.length ? `\n  unsensed: ${s.unsensed.join(' | ')}` : ''}`);
      }
    }
    console.log(this.said(c));
    return 0;
  }
}
if (import.meta.main) { process.exit(await ScreenCensus.main(process.argv.slice(2))); }
