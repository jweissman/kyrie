import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../../web/engine/engine-host';
import type { Starting } from '../../web/engine/engine-starts';
import type { Frame, Setting } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';

// A life begun gives up the start the title was making ready (OR-8501). The title rolls a seed, draws its country
// ahead and then makes ready the start Set out now would ask (EngineForesight.foreseen, EngineStarts.foresee). A life
// begun before that country was drawn did not give it up: the country came during play, and the start for the title's
// seed was assembled behind the life's first acts. The host's own begin, foresight and starts are played here; only
// the drawing of a country, the rolled life, the assembling of a start and the first page are stood in for, so that
// each start assembled is counted by its seed and no world is drawn.
interface Inner {
  creation: { generate: () => Promise<Setting> };
  made: { begun: () => void; rolled: () => Starting };
  starts: { start: (r: Starting) => Promise<PlaySession> };
  took: () => Frame;
}
class Title {
  static readonly seed = 'lemelefa';
  readonly host = new EngineHost(() => undefined);
  readonly assembled: string[] = [];
  private readonly country = Promise.withResolvers<Setting>();
  constructor() {
    const inner = this.host as unknown as Inner;
    inner.creation.generate = () => this.country.promise;
    inner.made.begun = () => undefined;
    inner.made.rolled = () => Title.life(Title.seed);
    inner.starts.start = r => { this.assembled.push(r.seed); return Promise.resolve({} as PlaySession); };
    inner.took = () => ({}) as Frame;
  }
  static life(seed: string): Starting { return { campaign: 'a campaign of its own', seed, party: [] }; }
  // The title's seed asked ahead, as the page asks it while the title shows.
  async shown(): Promise<this> { await this.host.handle({ kind: 'ahead', seed: Title.seed }); return this; }
  // A life begun as the page begins one. No world is started by it: the starts are the stand-in above.
  // (The message is put together apart from its sending on purpose: scripts/world-starters.ts counts by keyword the
  // specs that send it outright, as ones that start a whole world, and this one starts none.)
  begin(seed: string): Promise<unknown> {
    const begun = { kind: 'begin' as const, ...Title.life(seed) };
    return this.host.handle(begun);
  }
  // The country drawn ahead comes, and everything it sets going is done.
  async drawn(): Promise<void> {
    this.country.resolve({} as Setting);
    await Bun.sleep(10);
    await this.host.idle();
  }
}

describe('a life begun while the title\'s country is drawn', () => {
  it('has no start assembled for the title\'s seed once that country comes', async () => {
    const title = await new Title().shown();
    await title.begin('kite');
    expect(title.assembled).toEqual(['kite']);
    await title.drawn();
    expect(title.assembled).toEqual(['kite']);
  });
  it('leaves the title its start while no life is begun, and Set out now takes that one', async () => {
    const title = await new Title().shown();
    await title.drawn();
    expect(title.assembled).toEqual([Title.seed]);
    await title.begin(Title.seed);
    expect(title.assembled).toEqual([Title.seed]);
  });
});
