import { afterAll, afterEach, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { KeepFailure } from '../../web/engine/keep-failure';
import { SaveCodec } from '../../web/engine/save-codec';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { PlayCensus } from '../../src/presentation/play-census';
import { TerminalSlots } from '../../src/cli/terminal-slots';
import type { Frame, Message } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';

// A failure to keep never costs the player their act (OR-5262; settle-1201's 390×844 FEEL line, 1 December): every
// keep of a world threw in Chromium's worker, the page was told its game went unkept six times over, its notice laid
// over the bailey's rows on a phone took every tap meant for them, and the act was never taken though the engine was
// ready to answer it. Now: each act answered and performed while the keep fails, the failure said once in the game's
// words (never the error's), the keep tried again of itself and after the next act, and kept once it can be; the
// page's notice takes no tap but its own control's; the terminal says it and plays on, its quit undone.
const kyr = `
  Place lane "the lane" is room at 0, 0 outdoors.
  Place hall "the hall" is room at 1, 0.
  Passage door "the door" is door between lane and hall taking 2 minutes.
  Company party "You" of 1 at lane.`;
const turns = async (n: number) => { for (let i = 0; i < n; i++) { await new Promise(r => setTimeout(r, 0)); } };
const after = KeepFailure.after;
afterEach(() => { (KeepFailure as unknown as { after: number[] }).after = after; });
describe('a game that could not be kept', () => {
  // This proves keeping, which a spec worker otherwise skips (EngineHost.keeps; OR-7963).
  beforeAll(() => { EngineHost.keeps = true; });
  afterAll(() => { EngineHost.keeps = false; });
  it('answers and performs every act, says so once in the game\'s words, tries again, and keeps it when it can', async () => {
    (KeepFailure as unknown as { after: number[] }).after = [5, 5];
    const t = await Tiny.start(kyr, { horizon: [] }), said: Message[] = [];
    const host = new EngineHost(m => { said.push(m); });
    (host as unknown as { session: PlaySession }).session = t.session;
    const pack = spyOn(SaveCodec, 'pack').mockImplementation(() => Promise.reject(new RangeError('Maximum call stack size exceeded')));
    const row = (name: RegExp) => PlayerFrame.of(t.campaign).rows.find(r => name.test(r.choice.name))!.choice.id;
    const caught = PlayCensus.caught;
    try {
      const first = await host.handle({ kind: 'perform', command: row(/hall/i) }) as Frame;
      expect(first.screen.place.id).toMatch(/hall$/);
      await turns(20);
      const second = await host.handle({ kind: 'perform', command: row(/lane/i) }) as Frame;
      expect(second.screen.place.id).toMatch(/lane$/);
      await turns(20); await new Promise(r => setTimeout(r, 40));
      const unkept = said.filter(m => m.kind === 'unkept');
      expect(unkept).toHaveLength(1);
      expect(unkept[0]).toMatchObject({ said: PlayCensus.unkept });
      expect(unkept[0]!.kind === 'unkept' && unkept[0]!.said).not.toContain('Maximum');
      expect(PlayCensus.caught).toBeGreaterThan(caught + 2);
      expect(said.filter(m => m.kind === 'saved')).toHaveLength(0);
    } finally { pack.mockRestore(); }
    // Tried again of itself once the keep can hold: kept as the game now stands, nothing said again.
    await host.handle({ kind: 'perform', command: row(/hall/i) });
    for (let i = 0; i < 200 && !said.some(m => m.kind === 'saved'); i++) { await new Promise(r => setTimeout(r, 5)); }
    expect(said.filter(m => m.kind === 'saved').length).toBeGreaterThan(0);
    expect(said.filter(m => m.kind === 'unkept')).toHaveLength(1);
    expect(t.session.keeping(undefined)).toBeUndefined();
  });
  it('is tried again of itself, with no act after it', async () => {
    (KeepFailure as unknown as { after: number[] }).after = [5];
    const t = await Tiny.start(kyr, { horizon: [] }), said: Message[] = [];
    const host = new EngineHost(m => { said.push(m); });
    (host as unknown as { session: PlaySession }).session = t.session;
    const pack = spyOn(SaveCodec, 'pack').mockImplementationOnce(() => Promise.reject(new Error('no room')));
    const row = PlayerFrame.of(t.campaign).rows.find(r => /hall/i.test(r.choice.name))!.choice.id;
    await host.handle({ kind: 'perform', command: row });
    for (let i = 0; i < 200 && !said.some(m => m.kind === 'saved'); i++) { await new Promise(r => setTimeout(r, 5)); }
    pack.mockRestore();
    expect(said.map(m => m.kind).filter(k => k === 'unkept' || k === 'saved')).toEqual(['unkept', 'saved']);
  });
  // Work begun for one game never publishes into the next (OR-2052's first case, DR-385): a game left while it was
  // being packed had been kept over the one begun meanwhile, under that one's place and name.
  it('left for another while it was being kept, is never kept over the one begun', async () => {
    const [old, next] = [await Tiny.start(kyr, { horizon: [] }), await Tiny.start(kyr.replaceAll('lane', 'mill'),
      { horizon: [] })], said: Message[] = [], packed = SaveCodec.pack.bind(SaveCodec);
    const host = new EngineHost(m => { said.push(m); });
    (host as unknown as { session: PlaySession }).session = old.session;
    let go: () => void = () => undefined;
    const held = new Promise<void>(r => { go = r; });
    const pack = spyOn(SaveCodec, 'pack').mockImplementationOnce(async text => { await held; return packed(text); });
    const row = PlayerFrame.of(old.campaign).rows.find(r => /hall/i.test(r.choice.name))!.choice.id;
    const kept = () => said.filter(m => m.kind === 'saved');
    try {
      await host.handle({ kind: 'perform', command: row });
      for (let i = 0; i < 200 && !pack.mock.calls.length; i++) { await new Promise(r => setTimeout(r, 5)); }
      host.adopt(next.session);
      for (let i = 0; i < 200 && !kept().length; i++) { await new Promise(r => setTimeout(r, 5)); }
      go(); await turns(20); await new Promise(r => setTimeout(r, 40));
      expect(kept()).toHaveLength(1);
      // The one begun, where it stands, nothing done in it yet: the one left had gone to the hall.
      expect(kept()[0]!.summary.where).toBe('The mill');
      expect(await SaveCodec.unpack(kept()[0]!.save)).toContain('"steps":[]');
    } finally { pack.mockRestore(); }
  });
  it('lays its notice over the page taking no tap but its own control\'s', () => {
    const css = readFileSync('web/reader/reader.css', 'utf8');
    expect(css).toMatch(/\.toast \{[^}]*pointer-events: none;/);
    expect(css).toMatch(/\.toast button \{[^}]*pointer-events: auto;/);
  });
  it('in the terminal, is said in the game\'s words and play goes on, never a throw', async () => {
    const t = await Tiny.start(kyr, { horizon: [] }), lines: string[] = [];
    const dir = mkdtempSync(join(tmpdir(), 'kept-')), path = join(dir, 'slots.json');
    const log = spyOn(console, 'log').mockImplementation((line: string) => { lines.push(line); });
    try {
      writeFileSync(join(dir, 'a-file'), '');
      expect(TerminalSlots.keep(t.session, join(dir, 'a-file', 'slots.json'))).toBe(false);
      expect(lines).toEqual([PlayCensus.unkept]);
      expect(TerminalSlots.keep(t.session, path)).toBe(true);
    } finally { log.mockRestore(); rmSync(dir, { recursive: true, force: true }); }
  });
});
