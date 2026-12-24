import { afterAll, describe, expect, it } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EngineGuard } from '../../../web/engine/engine-guard';
import { GameMark } from '../../../web/reader/game-mark';
import { OpeningPages, type EnginePage, type PageAct } from '../../../src/creation/opening-pages';
import { Oracle, type OracleReport } from '../../../src/presentation/oracle';
import { PlayerFrame } from '../../../src/presentation/player-frame';
import { PlaySession, type Transcript } from '../../../src/session/play-session';
import { NodeBundleSource } from '../../../src/campaign/node-bundle-source';
import { Traces } from '../../../src/cli/traces';
import { TerminalGame } from '../../../src/cli/terminal-game';
import type { Asking } from '../../../src/cli/terminal-input';
import type { ReaderApp } from '../../../web/reader/reader-app';

// The crystal ball (OR-1151, the oracle, widened by the owner, 30 November, night: "enable a crystal ball on every
// platform, and make sure you can always reach options (it can just be tucked away in a corner) but it could report
// useful repro information"). The engine's pages: Options holds it, among its saves and reports (OR-8546, 28 December:
// no page over four rows, so the way out of play turns to it there), and the game's page before play; the painted
// page and the Spectrum draw the same pages, the terminal types `game` or `ball`.
// It reports the build, the world and its seed, the life, the day and turn, the place, the last twenty acts, the
// census and the timings, and it saves the game's record, which replays to the same digests.
const page = (act: PageAct, playing: boolean): EnginePage | undefined => act.kind === 'options'
  ? OpeningPages.options({ size: 'usual', rolls: 'shown' }, { paused: playing, ...act.at ? { at: act.at } : {} })
  : act.kind === 'game' ? OpeningPages.game(playing, playing)
    : act.kind === 'ball' ? OpeningPages.ball([], playing) : undefined;
// The presses from a page to the crystal ball's row, through the rows the engine gives (a breadth-first walk).
const presses = (from: EnginePage, playing: boolean): number => {
  let at = [from];
  for (let n = 1; n <= 3; n++) {
    // A page's rail marks are pressed as its rows are (the title's Options and book: OpeningPages.rail).
    const acts = (p: EnginePage) => [...p.rows, ...p.rail ?? []];
    if (at.some(p => acts(p).some(r => r.act.kind === 'ball'))) { return n; }
    at = at.flatMap(p => acts(p).flatMap(r => page(r.act, playing) ?? []));
  }
  return Infinity;
};
const dir = mkdtempSync(join(tmpdir(), 'kyrie-ball-'));
afterAll(() => { rmSync(dir, { recursive: true, force: true }); });
describe('Interface › The crystal ball', () => {
  it('is within three presses of every page, by Options, the title, a life\'s making and play, in the page\'s two clients', () => {
    // The game's quiet mark (OpeningPages.mark) is a press to the game's page on every page but the title's (GameMark,
    // which the painted page draws in its corner and the Spectrum on its console line); the title holds Options.
    const shown = (phase: string, frame = false) => GameMark.shown(
      { state: { phase, frame: frame || undefined } } as unknown as ReaderApp);
    for (const phase of ['begin', 'company', 'loading', 'book', 'closed']) { expect(shown(phase)).toBe(true); }
    expect(shown('play', true)).toBe(true);
    expect(presses(OpeningPages.title(), false)).toBe(3);
    expect(presses(OpeningPages.game(true, true), true)).toBe(3);
    expect(presses(OpeningPages.game(false, false), false)).toBe(1);
    expect(presses(OpeningPages.options({ size: 'usual', rolls: 'shown' }), false)).toBe(2);
    // Options from every page too: the title's rail mark, and the game's page reached by the mark.
    expect([...OpeningPages.title().rows, ...OpeningPages.title().rail ?? []].some(r => r.act.kind === 'options')).toBe(true);
    for (const p of [OpeningPages.game(true, true), OpeningPages.game(false, false)]) {
      expect(p.rows.some(r => r.act.kind === 'options')).toBe(true);
    }
    // Its own page: the report copied as one block, the game's record saved where a game is in play, and back.
    expect(OpeningPages.ball(['x'], true).rows.map(r => r.act.kind)).toEqual(['copy', 'record', 'game']);
    expect(OpeningPages.ball(['x'], false).rows.map(r => r.act.kind)).toEqual(['copy', 'game']);
  });
  it('names the seed, the life, the place and the last acts, saves a record that replays to the same digests, '
    + 'in the page\'s host and the terminal', async () => {
    const session = await PlaySession.start('data/campaigns/hessel.campaign.json', 'ball', NodeBundleSource.shared);
    const host = new EngineGuard(() => undefined);
    (host as unknown as { session: PlaySession }).session = session;
    const acts: string[] = [];
    for (let i = 0; i < 3; i++) {
      const row = PlayerFrame.of(session.campaign).rows.find(r => !/^(wait|focus:|view:)/.test(r.choice.id)
        && !acts.includes(r.choice.id))!;
      acts.push(row.choice.id);
      await host.handle({ kind: 'perform', command: row.choice.id });
    }
    const report = await host.handle({ kind: 'about' }) as OracleReport, text = Oracle.text(report);
    expect(report.acts?.slice(-3)).toEqual(acts);
    expect(text).toContain(`seed ${session.seed}`);
    expect(text).toContain(`last 3 acts: ${acts.join(' | ')}`);
    expect(text).toContain('census collided 0');
    expect(text).toMatch(/timings start - · 3 decisions, median \d+ ms/);
    // The record: the transcript the replay tools read, played again to the same digests (Traces, as test/traces).
    const file = join(dir, 'record.transcript.json');
    writeFileSync(file, await host.handle({ kind: 'record' }) as string);
    const kept = JSON.parse(readFileSync(file, 'utf8')) as Transcript;
    expect(kept.steps.map(s => s.command)).toEqual(acts);
    expect(kept.steps.every(s => !!s.digest)).toBe(true);
    const came = await Traces.transcript(file);
    expect(came.at).toBe(session.campaign.world.one('at', session.campaign.playerActor ?? 'party')!);
    // The terminal's: `ball`, then its record saved, then back to play.
    const said: string[] = [], log = console.log, answers = ['2', '3', '1'], cwd = process.cwd();
    console.log = (line: string) => { said.push(line); };
    process.chdir(dir);
    try {
      const input: Asking = { ask: () => Promise.resolve(answers.shift() ?? null), close: () => undefined };
      await TerminalGame.asked(session, 'ball', input);
    } finally { console.log = log; process.chdir(cwd); }
    expect(said.join('\n')).toContain(`seed ${session.seed}`);
    expect(said.join('\n')).toMatch(/Saved the game's record: kyrie-ball-3\.transcript\.json/);
  }, 60000);
});
