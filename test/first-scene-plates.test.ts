import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Request } from '../src/creation/protocol';
import { StockOpenings } from '../src/world/stock-openings';
import { ReaderOpening } from '../web/reader/reader-opening';
import type { ReaderApp, AppState } from '../web/reader/reader-app';
import { Shell } from '../web/reader/shell';
import { LoadingPage } from '../web/reader/loading-page';
import { Typography } from '../src/presentation/typography';

// OR-8021 (the owner's play, 8 December: "I briefly got a flash of forest; but then everything flickered to black"):
// from Set out now to the first scene, headless, the page drawing only what the engine says the life is in. A life of
// the reference country begins in the oubliette under the mill (StockOpenings.chosen), in the dark; the country had
// told the page its origin's opening while the world was made (Setting.origins), so that the page raised the
// country's forest behind words the life is never told ("Inside your shirt is the map you won off a drover"), then
// cut to the oubliette's dark. Each state the page is set to is read as the shell paints it (Shell.plate) and as the
// setting-out page tells it (LoadingPage.opening): no painting but the first scene's own (none, in the dark), and no
// opening told before it. The page object is the reader's own opening (ReaderOpening), the engine in process. The
// country is wacikuri, whose life rolled comes for one gone under (lost), a reason whose opening is told: on main as it
// stood, its forest (scene-woodland-summer) rose here.
class Page {
  state = { phase: 'title', options: {}, campaign: '', seed: '', party: [], editing: -1, view: 'here', cursor: 0,
    open: [], member: '', stage: '', error: '' } as unknown as AppState;
  readonly props = { query: new URLSearchParams('opening') };
  readonly host = new EngineHost(() => undefined);
  readonly engine = { request: this.request.bind(this) };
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
      expect(StockOpenings.chosen(seed)).toBe('oubliette');
      page.opening.anew(seed);
      page.opening.beginAs('set-out-now');
      await page.until('play');
      const frame = page.state.frame!;
      // The life is in the oubliette, its pit unlit, and told no opening's pages first.
      expect(frame.screen.place.id).toContain('oubliette');
      expect(frame.screen.dark).toBe(true);
      expect(frame.question?.opening).toBeUndefined();
      // The first scene goes on after the line the wait told over the dark, never saying it again (OR-8078): Wenna's
      // waking whisper once, on the wait; the scene's telling begins after it, with what she needs, said by her through
      // the bars in the dark (why the life is down here is hers to tell when asked, OR-8721).
      // Its origin's premise told first over the dark, then the whisper (OR-9891).
      const said = JSON.stringify(frame.leaf), beats = page.state.setting?.origins?.[0]?.opening?.beats ?? [];
      expect(beats.length).toBeLessThanOrEqual(2);
      expect(beats.at(-1)).toStartWith('\'Wake up,\'');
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
        .toEqual(["The mill at the ford: 'Wake up,' says Wen (true)"]);
      await page.host.idle();
    }, 120000);
});
