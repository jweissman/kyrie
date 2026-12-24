#!/usr/bin/env bun
// What each screen of a first hour says at once (the owner, 29 November, after playing mono: "prose density is still
// a terrible problem … a screen shouldn't give you that much at once"; src/presentation/screen-economy.ts). A life
// made by the engine's own creation on the reference seed and followed by the page's leads (FirstHour, HonestPlayer),
// as WordsRead walks it; after each move, the screen's flow: what the terminal's scene tells of it (TerminalScene,
// the one presentation) and, after something said to someone, what the talk's page adds under the answer (TalkLines:
// what is known now, an aim). Of each screen:
//   lines, words, clauses (ScreenEconomy.clauses): its most, and the screens past four lines or ten clauses;
//   doubled: an aim said in the flow that the menu offers already (held by the company: offered to follow, or
//     followed);
//   updates: an engine update in the flow (experience, a level, a thing or coin got: the engine log's);
//   unsensed, mixed: sentences of no sense, and of more than one (ScreenEconomy.senses).
// The golden walk (a warrior) and three more first hours (a mage, a monk, a thief), each forty moves.
//   bun scripts/quality/screen-census.ts [--callings=warrior,mage,monk,thief] [--moves=40] [--show]
import { FirstHour } from '../../test/support/first-hour';
import { HonestPlayer } from '../../test/support/honest-player';
import { TerminalScene, type Turned } from '../../src/cli/terminal-scene';
import { Typography } from '../../src/presentation/typography';
import { Sentences } from '../../src/presentation/sentences';
import { AimSaid } from '../../src/presentation/aim-said';
import { ScreenEconomy } from '../../src/presentation/screen-economy';
import { TalkLines } from '../../src/frame/talk-lines';
import type { Choice } from '../../src/presentation/choice-list';
import type { Reading } from './walk-timings';

export interface Screened { at: string; lines: string[]; words: number; clauses: number; doubled: string[];
  updates: string[]; unsensed: string[]; mixed: string[] }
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
    /[−-]\d+ coin\b/, /\+\d+ coin\b/, /\bcoin \(\d+ now\)/, /^You know this level now\b/,
  ];
  static update(text: string): boolean { return this.updates.some(r => r.test(text)); }
  // A screen past these is crowded (the owner: "a screen shouldn't give you that much at once").
  static readonly bounds = { lines: 4, clauses: 10 };
  static async walk(calling: string, moves = this.moves): Promise<Screened[]> {
    const { s } = await FirstHour.made(calling), h = new HonestPlayer(s), scene = new TerminalScene();
    const out = [...this.opening(h, scene),
      this.screen(h, scene, { turned: 'arrive', at: 'the first screen', talked: false })];
    for (let i = 0; i < moves && s.campaign.running; i++) {
      const from = h.log.length, ok = await h.step(), log = h.log.slice(from);
      const talked = log.some(l => l.startsWith('  says: '));
      out.push(this.screen(h, scene, { turned: h.glanced.leaf.moved ? 'arrive' : 'act',
        at: `${calling} ${i + 1}: ${log.join(' ')}`, talked }));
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
  private static opening(h: HonestPlayer, scene: TerminalScene): Screened[] {
    const p = scene.leaf(h.s.campaign, h.glanced.screen, h.glanced.told).prologue;
    return p ? [...p.beats, ...p.meeting ? [p.meeting.text] : []].map((l, i) =>
      this.read(`the opening, page ${i + 1}`, [Typography.plain(l)])) : [];
  }
  private static screen(h: HonestPlayer, scene: TerminalScene,
    { turned, at, talked }: { turned: Turned; at: string; talked: boolean }): Screened {
    const g = h.glanced, leaf = scene.leaf(h.s.campaign, g.screen, g.told);
    scene.lines(g.screen, leaf, turned);
    const told = scene.told.at(-1)!.lines;
    // What a talk's page draws under the answer besides it: what is known now, an aim.
    const noted = talked ? TalkLines.lines(g.frame(), { id: 'said' } as Choice, '')
      .filter(l => l.kind === 'learned' || l.kind === 'aim').map(l => l.text) : [];
    const lines = [...told, ...noted].map(l => Typography.plain(l)).filter(l => l.trim());
    const held = (g.screen.aims ?? []).map(a => AimSaid.title(Typography.plain(a.text)));
    const doubled = lines.filter(l => noted.includes(l) && held.some(t => l.includes(t))
      || this.taken(l, g.screen.aims));
    return this.read(at, lines, doubled);
  }
  private static read(at: string, lines: string[], doubled: string[] = []): Screened {
    const sentences = lines.flatMap(l => Sentences.split(l));
    return { at, lines, words: lines.reduce((n, l) => n + l.split(/\s+/).filter(w => /\w/.test(w)).length, 0),
      clauses: ScreenEconomy.clausesOf(lines), doubled, updates: lines.filter(l => ScreenCensus.update(l)),
      unsensed: sentences.filter(x => !ScreenEconomy.senses(x).length),
      mixed: sentences.filter(x => ScreenEconomy.senses(x).length > 1) };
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
        || x.doubled.length || x.updates.length)) {
        console.log(`[${s.lines.length} lines, ${s.clauses} clauses] ${s.at}\n  ${s.lines.join('\n  ')}`
          + `${s.doubled.length ? `\n  doubled: ${s.doubled.join(' | ')}` : ''}`
          + `${s.updates.length ? `\n  updates: ${s.updates.join(' | ')}` : ''}`);
      }
    }
    console.log(this.said(c));
    return 0;
  }
}
if (import.meta.main) { process.exit(await ScreenCensus.main(process.argv.slice(2))); }
