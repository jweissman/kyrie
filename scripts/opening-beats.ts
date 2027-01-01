#!/usr/bin/env bun
// The first minutes of a life measured by their beats
// (doc/design/direction-2026-11-28-openings.md (archived: docs-prune-2026-12-28); OR-2312's
// measures, read here first for the undercroft, OR-2320): a life begun in an opening and played as a cold player
// following the page would, on the cold-play runner's own offer (src/cli/runner.ts), each turn the row in the aim's
// gold, else the aim offered to take up, else the first row led with, every fight pressed through. Each beat is said by
// the world, never by an opening's ids: the dark (the first frame, unlit: how many acts, which senses, what is said);
// the light; each of the five Atlas colours first drawn on a row; a companion travelling with the company; the
// release (the company out of the room it began in); the first fight; and the chain's first close (a skill the
// company did not have, kept). Each in acts and in the engine's milliseconds and game minutes to it.
//   bun scripts/opening-beats.ts [--world s0] [--opening undercroft] [--as human/warrior/Wenna] [--origin order]
//     [--most 40] [--strict] [--json]
// --across: each of the dial-back's callings (warrior, mage, monk, thief, human) under each origin the world places,
// a line of the beats' acts each; an origin the world does not place is passed over.
//   bun scripts/opening-beats.ts --world s0 --opening hole --strict --across
import '../src/boot/preload';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { RunnerFight } from '../src/cli/runner-fight';
import type { Offered } from '../src/cli/runner';
import type { Journey } from '../src/session/journey';
import { Narrator } from '../src/presentation/narrator';
import { ScreenModel } from '../src/ui/screen-model';
import origins from '../data/origins/library.json';

export type Beat = 'light' | 'undertaking' | 'danger' | 'payoff' | 'knowledge' | 'wonder' | 'companion' | 'release'
  | 'fight' | 'chain';
export interface BeatAt { acts: number; ms: number; minutes: number; said?: string }
export interface Beats {
  opening: string; world: string; dark: { acts: number; labels: string[]; lines: string[] };
  lit?: { aspects: string[]; rows: number };
  beats: Partial<Record<Beat, BeatAt>>; log: string[]; stopped?: string;
}
// One walk's beats as they are first met: by act, the engine's milliseconds and the game minutes since the start.
interface Marks { j: Journey; start: number; from: number; beats: Beats['beats'] }
export class OpeningBeats {
  static readonly colours = ['undertaking', 'danger', 'payoff', 'knowledge', 'wonder'] as const;
  static async walk(o: { world?: string; opening?: string; as?: string; origin?: string; most?: number;
    strict?: boolean }): Promise<Beats> {
    const world = o.world ?? 's0', opening = o.opening ?? 'undercroft';
    const args = ['--world', world, '--as', o.as ?? 'human/warrior/Wenna', '--opening', opening,
      ...o.origin ? ['--origin', o.origin] : [], ...o.strict ? ['--strict-atlas'] : []];
    const { journey: j } = await PlayTool.start(PlayTool.parse(args));
    const r = new Runner(j.session), m: Marks = { j, start: performance.now(), from: j.watch(), beats: {} };
    const log: string[] = [];
    // The confinement is the room the life begins in: the hole's farm and road are the opening's rooms too, and the
    // country it is released onto.
    const rooms = new Set([j.at('party') ?? '']);
    const skills = this.skills(j);
    let s: Said = r.said('look');
    const dark = { acts: s.offer.primary.length, labels: s.offer.primary.map(x => x.label), lines: s.scene.prose };
    const out: Beats = { opening, world, dark, beats: m.beats, log };
    for (let acts = 0; ; acts++) {
      this.read(j, s, { acts, rooms, skills, m, out });
      if (m.beats.chain || acts >= (o.most ?? 40)) { break; }
      const pick = this.pick(s, j);
      if (!pick) { out.stopped = `nothing to take at ${j.at('party')}`; break; }
      log.push(`${acts + 1}. ${pick.label}`);
      if (/^attack\(/.test(pick.does ?? '')) { this.mark(m, 'fight', acts + 1); }
      const next = await r.ask(JSON.stringify({ act: pick.id }));
      if ('error' in next) { out.stopped = `${pick.label}: ${next.error}`; break; }
      s = next.moment === 'fight' ? await this.through(r, next) : next;
    }
    return out;
  }
  private static mark(m: Marks, beat: Beat, acts: number, said?: string) {
    m.beats[beat] ??= { acts, ms: Math.round(performance.now() - m.start), minutes: (m.j.watch() - m.from) * 10,
      ...said ? { said } : {} };
  }
  // What this turn's page shows of the beats, and where the company now stands.
  private static read(j: Journey, s: Said, at: { acts: number; rooms: Set<string>; skills: Set<string>; m: Marks;
    out: Beats }) {
    const c = j.session.campaign, rows = [...s.offer.primary, ...s.offer.rest];
    if (!s.need?.some(n => /dark|light/i.test(n))) {
      this.mark(at.m, 'light', at.acts);
      at.out.lit ??= { aspects: [...new Set(rows.flatMap(x => x.aspects))], rows: rows.length };
    }
    for (const a of this.colours) {
      const row = rows.find(x => x.aspects.includes(a));
      if (row) { this.mark(at.m, a, at.acts, row.label); }
    }
    const company = c.world.related('travelsWith').filter(x => x.args[1] === 'party');
    if (company.length) { this.mark(at.m, 'companion', at.acts, company[0]!.args[0]); }
    const here = j.at('party') ?? '';
    if (at.acts > 0 && !at.rooms.has(here)) { this.mark(at.m, 'release', at.acts, here); }
    const gained = [...this.skills(j)].filter(k => !at.skills.has(k));
    if (gained.length) { this.mark(at.m, 'chain', at.acts, gained.join(', ')); }
  }
  // The row a cold player following the page takes: the aim's gold, else the aim to take up, else the first led.
  // The aim offered is taken up by a row of its own, or by the act that is its step, done (HeldLead, OR-14233).
  private static pick(s: Said, { session: { campaign } }: Journey): Offered | undefined {
    const rows = [...s.offer.primary, ...s.offer.rest];
    const held = Narrator.shown(campaign, ScreenModel.build(campaign)).glance?.acts.find(a => a.why === 'held');
    const taking = held?.aim ? [held.command, ...held.inside?.map(i => i.command) ?? []] : [];
    return rows.find(x => x.aspects.includes('undertaking')) ?? rows.find(x => x.id.startsWith('follow:'))
      ?? rows.find(x => !!x.does && taking.includes(x.does))
      ?? s.offer.primary[0];
  }
  private static async through(r: Runner, s: Said): Promise<Said> {
    let at = s;
    for (let i = 0; i < 40 && at.moment === 'fight'; i++) {
      const next = await r.ask(JSON.stringify({ act: RunnerFight.through }));
      if ('error' in next) { throw new Error(next.error); }
      at = next;
    }
    return at;
  }
  // What the company has been granted to keep: a skill given it with no hour it ends (a torch's flame ends; the
  // orrery's astronomy does not).
  private static skills(j: Journey): Set<string> {
    const w = j.session.campaign.world;
    return new Set(w.related('granted').filter(x => x.args[0] === 'party'
      && !(w.number({ kind: 'call', name: 'grantedUntil', args: x.args }) >= 1)).map(x => x.args[1]!));
  }
  static table(b: Beats): string {
    const rows = (['light', ...this.colours, 'companion', 'release', 'fight', 'chain'] as Beat[])
      .map(k => this.row(k, b.beats[k]));
    return [`${b.opening} on ${b.world}: the dark's first frame, ${b.dark.acts} acts (${b.dark.labels.join('; ')})`,
      `the first lit frame: ${b.lit?.rows ?? 0} rows, colours ${b.lit?.aspects.join(', ') ?? ''}`,
      '| beat | acts | engine ms | game minutes | on |', '|---|---|---|---|---|', ...rows,
      ...b.stopped ? [`stopped: ${b.stopped}`] : []].join('\n');
  }
  private static row(k: Beat, x: BeatAt | undefined): string {
    return `| ${k} | ${x ? x.acts : '—'} | ${x ? x.ms : '—'} | ${x ? x.minutes : '—'} | ${x?.said ?? ''} |`;
  }
  private static flag(argv: string[], n: string): string | undefined {
    const i = argv.indexOf(`--${n}`);
    return i >= 0 ? argv[i + 1] : undefined;
  }
  static readonly callings = ['warrior', 'mage', 'monk', 'thief'] as const;
  // The beats across callings and origins (see --across): a row each, the acts to each beat, or what stopped it.
  static async across(o: { world: string; opening?: string; strict?: boolean; most?: number }): Promise<string[]> {
    const ids = origins.origins.map(f => f.split('/')[0]!), beats = ['light', ...this.colours, 'companion', 'release',
      'fight', 'chain'] as Beat[], rows = [`| calling | origin | ${beats.join(' | ')} | stopped |`,
      `|---|---|${beats.map(() => '---|').join('')}---|`];
    for (const calling of this.callings) {
      for (const origin of ids) {
        const b = await this.walk({ ...o, origin, as: `human/${calling}/Wenna` }).catch((e: Error) => e);
        if (b instanceof Error) {
          if (!/no \w+ origin in/.test(b.message)) { rows.push(`| ${calling} | ${origin} | failed: ${b.message.split("\n").join(" ")} |`); }
          continue;
        }
        rows.push(`| ${calling} | ${origin} | ${beats.map(k => b.beats[k]?.acts ?? '—').join(' | ')} | ${b.stopped ?? ''} |`);
      }
    }
    return rows;
  }
  static async main(argv: string[]): Promise<number> {
    if (argv.includes('--across')) {
      const rows = await this.across({ world: this.flag(argv, 'world') ?? 's0', opening: this.flag(argv, 'opening'),
        strict: argv.includes('--strict'), most: Number(this.flag(argv, 'most') ?? 40) });
      console.log(rows.join('\n'));
      return 0;
    }
    const b = await this.walk({ world: this.flag(argv, 'world'), opening: this.flag(argv, 'opening'),
      as: this.flag(argv, 'as'), origin: this.flag(argv, 'origin'), most: Number(this.flag(argv, 'most') ?? 40),
      strict: argv.includes('--strict') });
    console.log(argv.includes('--json') ? JSON.stringify(b, null, 1) : `${this.table(b)}\n\n${b.log.join('\n')}`);
    return b.beats.chain ? 0 : 1;
  }
}
if (import.meta.main) { process.exit(await OpeningBeats.main(process.argv.slice(2))); }
