import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Tiny } from '../support/tiny';
import { EngineGuard } from '../../web/engine/engine-guard';
import { Failure } from '../../web/reader/failure';
import { Runner } from '../../src/cli/runner';
import { Terminal } from '../../src/cli/terminal';
import { PlayCensus } from '../../src/presentation/play-census';
import { PlayerView } from '../../src/presentation/player-view';
import { RuleWords } from '../../src/narrative/rule-words';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';

// Never a raw error on the page (the owner, 30 November: a sev-0, "Ambiguous public command", thrown to the page at the
// portal stone's counterweight, a hard lock;
// doc/architecture/rca/2026-11-30-ambiguous-command.md (archived: docs-compact-2026-12-28)). An engine error thrown in
// the midst of an act is caught at each client's boundary: the act refused, committing nothing, the frame the world's
// as it was with the refusal in the world's words, and the game played on. The painted page and the Spectrum are one
// host's (EngineGuard, in the worker); the terminal and the runner are their own.
const yard = `
  Place yard "the yard" is room outdoors.
  Place byre "the byre" is room indoors.
  Passage door "the byre door" is door between yard and byre.
  Company party "You" of 1 at yard.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
const boom = () => spyOn(RuleWords, 'tell').mockImplementationOnce(() => { throw new TypeError('boom mid-act'); });
const rows = (f: Frame) => f.question?.place?.rows.map(r => r.command) ?? [];
const way = (s: PlaySession) => PlayerView.choices(s.campaign).find(x => x.choice.id.startsWith('go('))!.choice.id;
describe('an engine error thrown mid-act', () => {
  beforeAll(() => { PlayCensus.strict = false; });
  afterAll(() => { PlayCensus.strict = undefined; });
  it('leaves the page a playable frame: refused, committed nothing, said in the world\'s words, played on', async () => {
    const t = await Tiny.start(yard, { party, horizon: [] }), s = t.session;
    const host = new EngineGuard(() => undefined);
    (host as unknown as { session: PlaySession }).session = s;
    const before = s.campaign.history.length, caught = PlayCensus.caught, go = way(s);
    boom();
    const frame = await host.handle({ kind: 'perform', command: go }) as Frame;
    expect(PlayCensus.caught).toBe(caught + 1);
    expect(s.campaign.history.length).toBe(before);
    expect(frame.leaf.exchange?.lines.map(l => l.text)).toEqual([PlayCensus.cannot]);
    expect(JSON.stringify(frame)).not.toContain('boom');
    expect(frame.screen.place.id).toBe(t.journey.at('party')!);
    expect(rows(frame)).toContain(go);
    const after = await host.handle({ kind: 'perform', command: go }) as Frame;
    expect(s.campaign.history.length).toBe(before + 1);
    expect(after.screen.place.name).toBe('the byre');
  });
  it('is said on the page in the engine\'s words outside a dev build, the error itself only in one', () => {
    expect(Failure.said(new Error('Ambiguous public command'), false)).toBe(PlayCensus.cannot);
    expect(Failure.said(new Error('Ambiguous public command'), true)).toBe('Ambiguous public command');
  });
  // A fight left for a new life: its last command was refused as the new country was drawn, and the page said "That
  // can't be done just now." of nothing it had offered, over the green, at eight in the morning (OR-13753).
  it('is not said of a game let go for another: what was still asked of it says nothing in the one now played', async () => {
    const t = await Tiny.start(yard, { party, horizon: [] }), host = new EngineGuard(() => undefined);
    (host as unknown as { session: PlaySession }).session = t.session;
    const command = t.session.command.bind(t.session), go = way(t.session);
    spyOn(t.session, 'command').mockImplementationOnce((...at) => {
      (host as unknown as { abandon(): number }).abandon(); return command(...at);
    });
    const asked = host.handle({ kind: 'perform', command: go });
    const refused = await asked.then(() => undefined, (e: unknown) => e);
    expect([refused instanceof Error, Failure.past(refused)]).toEqual([true, true]);
    expect(Failure.past(new Error('No game is under way'))).toBe(false);
    // Every such answer of the engine's is one the page knows.
    const thrown = [...readFileSync('web/engine/engine-host.ts', 'utf8')
      .matchAll(/!== this\.game\) \{ throw new Error\('([^']+)'/g)].map(m => m[1]!);
    expect([...new Set(thrown)].sort()).toEqual([...PlayCensus.past].sort());
  });
  it('leaves the terminal asking again, the refusal said and not the error', async () => {
    const t = await Tiny.start(yard, { party, horizon: [] }), s = t.session, said: string[] = [];
    const log = spyOn(console, 'log').mockImplementation((line: string) => { said.push(line); });
    boom();
    try {
      const go = way(s), before = s.campaign.history.length;
      const act = (Terminal as unknown as { act: (...a: unknown[]) => Promise<boolean> }).act;
      expect(await act.call(Terminal, s, { id: go, name: 'the byre', time: 1 }, {}, {})).toBe(true);
      expect(said).toEqual([PlayCensus.cannot]);
      expect(s.campaign.history.length).toBe(before);
      expect(await act.call(Terminal, s, { id: go, name: 'the byre', time: 1 }, {}, {})).toBe(true);
      expect(s.campaign.history.length).toBe(before + 1);
    } finally { log.mockRestore(); }
  });
  it('leaves the runner answering, the act refused and the turn offered again', async () => {
    const t = await Tiny.start(yard, { party, horizon: [] }), r = new Runner(t.session);
    r.said('look');
    const go = way(t.session);
    boom();
    const refused = await r.ask(JSON.stringify({ act: go }));
    expect('error' in refused ? refused.error : '').toContain(PlayCensus.cannot);
    expect(JSON.stringify(refused)).not.toContain('boom');
    const again = await r.ask(JSON.stringify({ act: go }));
    expect('error' in again).toBe(false);
  });
});
