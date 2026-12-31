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
// useful repro information"). It is a row of Options' first page (OpeningPages.options, OR-11377), in play and before
// it, and of no other; the painted page and the Spectrum draw the same, the terminal types `party` or `ball`.
// It reports the build, the world and its seed, the life, the day and turn, the place, the last twenty acts, the
// census and the timings, and it saves the game's record, which replays to the same digests.
const settings = { size: 'usual', rolls: 'shown' } as const;
const page = (act: PageAct): Pick<EnginePage, 'rows' | 'rail'> | undefined => act.kind === 'new' ? { ...OpeningPages.begin(),
  rail: [OpeningPages.mark] } : act.kind === 'aside' ? { rows: OpeningPages.foot(false, false) }
  : act.kind === 'options' ? OpeningPages.options(settings, act) : undefined;
// The presses from a page to the crystal ball's row, through the rows the engine gives (a breadth-first walk).
const presses = (from: Pick<EnginePage, 'rows' | 'rail'>): number => {
  let at = [from];
  for (let n = 1; n <= 3; n++) {
    // A page's rail marks are pressed as its rows are (the title's Options and book: OpeningPages.rail).
    const acts = (p: Pick<EnginePage, 'rows' | 'rail'>) => [...p.rows, ...p.rail ?? []];
    if (at.some(p => acts(p).some(r => r.act.kind === 'ball'))) { return n; }
    at = at.flatMap(p => acts(p).flatMap(r => page(r.act) ?? []));
  }
  return Infinity;
};
const dir = mkdtempSync(join(tmpdir(), 'kyrie-ball-'));
afterAll(() => { rmSync(dir, { recursive: true, force: true }); });
describe('Interface › The crystal ball', () => {
  it('is within three presses of play and of a life\'s making, and two of the title, in the page\'s two clients', () => {
    // The mark (OpeningPages.mark) unfolds the aside, the game's rows at its foot, on every page but the title's
    // (GameMark, in the painted page's corner), Options the first of them; the title holds Options on its rail. The
    // Spectrum has the page of how the company stands instead, a press on where one is (StandingPage, DR-630).
    const shown = (phase: string, frame = false) => GameMark.shown(
      { state: { phase, frame: frame || undefined, options: { ...settings, render: 'painted' } } } as unknown as ReaderApp);
    for (const phase of ['begin', 'company', 'loading', 'book', 'closed']) { expect(shown(phase)).toBe(true); }
    expect(shown('play', true)).toBe(true);
    expect(presses(OpeningPages.title())).toBe(2);
    expect(presses({ rows: [], rail: [OpeningPages.mark] })).toBe(3);
    expect(1 + presses({ rows: [{ id: 'options', label: 'Options', act: { kind: 'options' } }] })).toBe(3);
    for (const at of ['settings', 'page', 'dice', 'saves', 'more'] as const) {
      expect(OpeningPages.options(settings, { paused: true, read: true, local: true, at }).rows
        .some(r => r.act.kind === 'ball')).toBe(false);
    }
    // Options from every page too: the title's rail mark, and the aside unfolded by its mark.
    expect([...OpeningPages.title().rows, ...OpeningPages.title().rail ?? []].some(r => r.act.kind === 'options')).toBe(true);
    for (const rows of [OpeningPages.foot(true, true), OpeningPages.foot(false, false)]) {
      expect(rows.some(r => r.act.kind === 'options')).toBe(true);
    }
    // Its own page: the report copied as one block, the game's record saved where a game is in play, and back.
    expect(OpeningPages.ball(['x'], true).rows.map(r => r.act.kind)).toEqual(['copy', 'record', 'options']);
    expect(OpeningPages.ball(['x'], false).rows.map(r => r.act.kind)).toEqual(['copy', 'options']);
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
