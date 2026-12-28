import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Request } from '../src/creation/protocol';
import { ChartHeld } from '../web/reader/chart-held';
import { ReaderOpening } from '../web/reader/reader-opening';
import { WhoYouAre } from '../src/presentation/who-you-are';
import type { ReaderApp, AppState } from '../web/reader/reader-app';
import { Shell } from '../web/reader/shell';
import { LoadingPage } from '../web/reader/loading-page';
import { Typography } from '../src/presentation/typography';

// OR-8021 (the owner's play, 8 December: "I briefly got a flash of forest; but then everything flickered to black"):
// from Set out now to the first scene, headless, the page drawing only what the engine says the life is in. A life of
// the reference country began in the oubliette under the mill, in the dark (asked for by name here: ?stock); the
// country had told the page its origin's opening while the world was made (Setting.origins), so that the page raised
// the country's forest behind words the life is never told ("Inside your shirt is the map you won off a drover"), then
// cut to the oubliette's dark. Each state the page is set to is read as the shell paints it (Shell.plate) and as the
// setting-out page tells it (LoadingPage.opening): no painting but the first scene's own (none, in the dark), and no
// opening told before it. The page object is the reader's own opening (ReaderOpening), the engine in process. The
// country is wacikuri, whose life rolled comes for one gone under (lost), a reason whose opening is told: on main as it
// stood, its forest (scene-woodland-summer) rose here.
class Page {
  state = { phase: 'title', options: {}, campaign: '', seed: '', party: [], editing: -1, view: 'here', cursor: 0,
    open: [], member: '', stage: '', error: '' } as unknown as AppState;
  readonly props = { query: new URLSearchParams('opening&stock=oubliette') };
  readonly host = new EngineHost(() => undefined);
  readonly engine = { request: this.request.bind(this) };
  readonly charts = new ChartHeld(this as unknown as ReaderApp);
  readonly opening = new ReaderOpening(this as unknown as ReaderApp);
  // Every state the page passes through, as painted and as told.
  readonly seen: { phase: string; plate?: string; told?: string }[] = [];
  setState(patch: Partial<AppState>) {
    this.state = { ...this.state, ...patch };
    const app = this as unknown as ReaderApp;
    this.seen.push({ phase: this.state.phase, plate: Shell.plate(app), told: LoadingPage.opening(app)?.title });
  }
  private async request(r: Request): Promise<unknown> {
    return structuredClone(await this.host.handle(structuredClone(r)));
  }
  async until(phase: AppState['phase']) {
    for (let i = 0; i < 1200 && this.state.phase !== phase; i++) { await new Promise(r => setTimeout(r, 50)); }
    expect(this.state.error).toBe('');
    expect(this.state.phase).toBe(phase);
  }
}

describe('the way from Set out now to the first scene', () => {
  afterEach(() => { mock.restore(); });
  it('paints nothing but the first scene, the oubliette in the dark, and tells no opening the life is not in',
    async () => {
      spyOn(Shell, 'had').mockResolvedValue(undefined);
      const page = new Page(), seed = 'wacikuri';
      page.opening.anew(seed);
      page.opening.beginAs('set-out-now');
      await page.until('play');
      const frame = page.state.frame!;
      // The life is in the oubliette, its pit unlit.
      expect(frame.screen.place.id).toContain('oubliette');
      expect(frame.screen.dark).toBe(true);
      // The lines the wait told over the dark are the opening's own pages, read until gone on from, over the dark
      // (OR-10160: told only while the world was drawn, a world drawn ahead passed them in moments, kept nowhere):
      // its origin's premise first, then Wenna's whisper (OR-9891), each a page gone on from by the engine's row.
      const beats = (page.state.setting?.origins?.find(o => o.id === page.state.origin)
        ?? page.state.setting?.origins?.[0])?.opening?.beats ?? [];
      expect(beats.length).toBeGreaterThan(0);
      expect(beats.length).toBeLessThanOrEqual(2);
      expect(beats.at(-1)).toStartWith('\'Wake up!\'');
      const asked = frame.question?.opening;
      // A life set out with at once is told first who it is (WhoYouAre, OR-13013).
      const who = /^You are [A-Z][a-z]+, an? [a-z]+\./.exec(asked?.told.beats?.[0] ?? '')?.[0];
      expect(who).toBeDefined();
      const pages = WhoYouAre.beats(beats, who).map(b => Typography.curl(b));
      expect([asked?.told.dark, asked?.told.beats, asked?.page?.kind]).toEqual([true, pages, 'beat']);
      // Kept in the story as its first entry.
      expect((await page.host.handle({ kind: 'story' } as Request) as { lines: string[] }[])[0]?.lines)
        .toEqual(pages);
      // Each page gone on from by its one row, the last into the first place.
      let first = frame;
      const commands: string[] = [];
      for (let n = 0; n < 4 && first.question?.opening; n++) {
        const command = first.question.opening.rows[0]!.command!;
        commands.push(command);
        first = await page.host.handle({ kind: 'perform', command } as Request) as typeof frame;
      }
      expect(commands).toEqual([...beats.slice(1).map((_, i) => `focus:opening:${i + 1}`), 'focus:place']);
      expect(first.question?.opening).toBeUndefined();
      // The first scene goes on after the lines the opening told, never saying them again (OR-8078): the scene's
      // telling begins after the whisper, with what she needs, said by her through the bars in the dark (why the
      // life is down here is hers to tell when asked, OR-8721).
      const said = JSON.stringify([{ ...frame.leaf, prologue: undefined }, { ...first.leaf, prologue: undefined }]);
      expect(beats.filter(b => said.includes(Typography.curl(b).slice(0, 40)))).toEqual([]);
      expect(said).toContain('says Wenna, through the bars');
      expect(said).toContain('Morrow hangs my father at noon');
      // From the press to the first scene, no painting raised: dark to the dark. And what is told while the world is
      // made is the life's own opening, the mill at the ford, its first lines over the dark (OR-8078), no other.
      const set = page.seen.findIndex(x => x.phase === 'loading');
      expect(set).toBeGreaterThanOrEqual(0);
      expect(page.seen.slice(set).map(x => x.plate).filter(Boolean)).toEqual([]);
      expect([...new Set(page.seen.slice(set).map(x => x.told).filter(Boolean))]).toEqual(['The mill at the ford']);
      // The country tells no reason for coming's opening while the world is made, but the stock opening's own lines
      // after each reason's own premise.
      const told = page.state.setting?.origins ?? [];
      expect(told.length).toBeGreaterThan(0);
      expect([...new Set(told.map(o => `${o.opening?.title}: ${o.opening?.beats.at(-1)?.slice(0, 19)} (${o.opening?.dark})`))])
        // Wenna's whisper from the wet pen, as the script tells it (OR-8097: speech as lines).
        .toEqual(["The mill at the ford: 'Wake up!' says Wen (true)"]);
      await page.host.idle();
    }, 120000);
});
