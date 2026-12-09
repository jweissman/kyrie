#!/usr/bin/env bun
// The Atlas's honesty census (OR-8299; the owner, 12 December: "I still feel like atlas indicators aren't trustworthy
// yet"): over the golden walk and the cold plays' routes, every Atlas mark a row the glance leads with carries (an
// act and one of its aspects), with its witness (Attest: the trust contract "a pip has a witness", the aspect among
// what the company has grounds for), and whether pressing it keeps the mark's promise (RunnerFidelity: the act done in
// a copy of the world, what it changed read by relation: knowledge learnt, a way opened, a thing given, danger met).
// A breach is a mark unwitnessed or unkept, named by its colour and the place it was drawn; a check's promise not
// brought on the one roll a copy replays is its success's, told apart and not counted. The census measures; its
// breaches are filed as defects (doc/architecture/bugs.md), and its count held by a ratchet that only falls.
//   bun scripts/atlas-honesty.ts [routes=golden,cold-2,...] [--json out.json] [--update]
import { readFileSync, writeFileSync } from 'node:fs';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { RunnerFidelity } from '../src/cli/runner-fidelity';
import { PlaySession } from '../src/session/play-session';
import { ScreenModel } from '../src/ui/screen-model';
import { Narrator } from '../src/presentation/narrator';
import { Attest } from '../src/presentation/attest';
import { Emphasis } from '../src/presentation/emphasis';
import type { Aspect, Glance } from '../src/presentation/glance-types';
import type { Campaign } from '../src/campaign/campaign';
import { GoldenWalk } from '../test/support/golden-walk';
import { AsMeant } from '../test/support/as-meant';
import { PromiseCorpusReplay } from './promise-corpus-replay';
import { Ratchets } from './ratchet-ledger';

// A breach: the route and turn, where the company stood, the row's words, the mark's aspect and colour, and why.
export interface HonestyBreach { route: string; turn: number; at: string; row: string; aspect: Aspect; colour: string;
  why: 'unwitnessed' | 'unkept' }
// quiet: promises unkept by what a row bears with no colour (no Atlas mark), told apart and not counted.
export interface RouteReading { route: string; turns: number; marks: number; kept: number; chance: number;
  breaches: HonestyBreach[]; quiet: HonestyBreach[] }

export class AtlasHonesty {
  static readonly ratchet = 'atlas-honesty';
  // The routes: the warrior's golden walk, and each cold play as it was played (its own lines, its own player).
  static routes(): string[] { return ['golden', ...Object.keys(PromiseCorpusReplay.as)]; }
  static async start(route: string): Promise<{ runner: Runner; session: PlaySession; lines: string[] }> {
    if (route === 'golden') {
      const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
      return { runner: new Runner(journey.session), session: journey.session, lines: GoldenWalk.lines() };
    }
    const lines = readFileSync(`doc/architecture/mission-22/cold/${route}-lines.txt`, 'utf8').split('\n').filter(Boolean);
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', PromiseCorpusReplay.as[route]!]));
    return { runner: new Runner(journey.session), session: journey.session, lines };
  }
  static async walk(route: string): Promise<RouteReading> {
    const { runner, session, lines } = await this.start(route);
    const reading: RouteReading = { route, turns: 0, marks: 0, kept: 0, chance: 0, breaches: [], quiet: [] };
    let said: Said = runner.said();
    for (const line of lines) {
      if (said.end) { break; }
      const c = session.campaign;
      const glance = said.moment === 'fight' ? undefined : Narrator.leaf(c, ScreenModel.build(c)).glance;
      if (glance) { await this.read(reading, glance, c); }
      const after = await AsMeant.ask(runner, line);
      if ('error' in after) { continue; }
      said = after; reading.turns++;
    }
    return reading;
  }
  // One turn: every mark the glance's rows carry, its witness, and whether its act keeps it.
  private static async read(reading: RouteReading, glance: Glance, c: Campaign): Promise<void> {
    const save = c.save(), at = c.world.one('at', c.playerActor ?? 'party') ?? '?', witnesses = Attest.index(glance);
    const where = { route: reading.route, turn: reading.turns, at };
    for (const act of glance.acts.filter(a => a.command)) {
      const own = witnesses.get(act.choice)?.aspects ?? [];
      for (const aspect of act.aspects.filter(a => this.marked(a))) {
        reading.marks++;
        if (!own.includes(aspect)) { reading.breaches.push(this.breach(where, act.label, aspect, 'unwitnessed')); }
      }
    }
    const read = await RunnerFidelity.of(glance, () => PlaySession.fromSave(structuredClone(save)));
    reading.chance += read.chance.length;
    for (const b of read.broken) {
      const [, row, aspect] = /^(.*): drawn (\w+), brought none$/.exec(b) ?? [];
      if (row && aspect && this.marked(aspect as Aspect)) {
        reading.breaches.push(this.breach(where, row, aspect as Aspect, 'unkept'));
      } else if (row && aspect) { reading.quiet.push(this.breach(where, row, aspect as Aspect, 'unkept')); }
    }
    reading.kept = reading.marks - reading.breaches.filter(b => b.why === 'unkept').length;
  }
  // An Atlas mark: an aspect drawn in its colour (Emphasis.tones), or someone who might join (an icon); what a row
  // bears with no colour (exploration, a way leading on) is no mark of the Atlas, its promise read and told apart.
  static marked(aspect: Aspect): boolean {
    return !!RunnerFidelity.brings[aspect] && (!!Emphasis.tones[aspect] || aspect === 'companionship');
  }
  private static breach(where: { route: string; turn: number; at: string }, row: string, aspect: Aspect,
    why: HonestyBreach['why']): HonestyBreach {
    return { ...where, row, aspect, colour: Emphasis.tones[aspect] ?? aspect, why };
  }
  static async main(argv: string[]): Promise<number> {
    const named = argv.find(a => !a.startsWith('--') && !argv[argv.indexOf(a) - 1]?.startsWith('--json'));
    const routes = named ? named.split(',') : this.routes(), json = argv[argv.indexOf('--json') + 1];
    const readings: RouteReading[] = [];
    for (const route of routes) {
      const r = await this.walk(route);
      readings.push(r);
      console.log(`${route}: ${r.turns} turns, ${r.marks} marks, ${r.breaches.length} breaches, ${r.chance} on a roll, `
        + `${r.quiet.length} uncoloured promises unkept (not counted)`);
      for (const b of r.breaches) {
        console.log(`  turn ${b.turn} at ${b.at}: "${b.row}" ${b.colour} (${b.aspect}) ${b.why}`);
      }
    }
    const breaches = readings.reduce((n, r) => n + r.breaches.length, 0);
    if (argv.includes('--json') && json) { writeFileSync(json, `${JSON.stringify(readings, null, 1)}\n`); }
    return this.hold(routes.join(','), breaches, argv.includes('--update'), routes.length === this.routes().length);
  }
  static kept(): number | undefined { return Ratchets.group(this.ratchet).all; }
  // The count over every route held to only fall; a run of some routes holds nothing.
  static hold(routes: string, breaches: number, update: boolean, whole: boolean): number {
    if (!whole) { console.log(`atlas honesty: ${breaches} breaches over ${routes} (some routes only: no ratchet)`); return 0; }
    const was = this.kept();
    if (was !== undefined && breaches > was) {
      console.log(`atlas honesty: ${breaches} breaches, more than the ${was} kept (OR-8299: it may only fall)`);
      return 1;
    }
    if (was === undefined || (update && breaches < was)) {
      Ratchets.update({ [`${this.ratchet}.all`]: { direction: 'min', value: breaches } });
    }
    console.log(`atlas honesty: ${breaches} breaches${was === undefined ? ', kept' : `, ${was} kept`}`);
    return 0;
  }
}
if (import.meta.main) { process.exit(await AtlasHonesty.main(process.argv.slice(2))); }
