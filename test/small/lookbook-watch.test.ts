import { describe, expect, it } from 'bun:test';
import { LookbookWatch } from '../../src/cli/lookbook-watch';

// The lookbook kept live while a page is designed (OR-11137): what a saved file asks of it, and the page it serves
// listening for that. Its builder is given here, since what is held is when it is asked, not the bundle.
describe('the lookbook kept live', () => {
  it('takes up a stylesheet saved in place, draws the frames again for a component, and nothing for the rest', async () => {
    expect(['reader/frame.css', 'reader/title-page.tsx', 'presentation/identity.ts', 'lookbook/rows.generated.json']
      .map(f => LookbookWatch.saved(f))).toEqual(['css', 'page', 'page', undefined]);
    let builds = 0;
    const live = await LookbookWatch.of(async () => {
      builds += 1;
      if (builds === 3) { throw new Error('unclosed'); }
    });
    const ask = (path: string) => live.respond(new Request(`http://localhost${path}`));
    expect(await (await ask('/lookbook/index.html')).text()).toContain('new EventSource("/__live")');
    // A stylesheet is the checkout's own, so that a saved one is the next one read.
    expect(await (await ask('/frame.css')).text()).toBe(await Bun.file('web/reader/frame.css').text());
    const page = (await ask('/__live')).body!.getReader();
    await live.take('css', 'reader/frame.css');
    expect(String((await page.read()).value)).toBe('data: css\n\n');
    expect(builds).toBe(1);
    await live.take('page', 'reader/title-page.tsx');
    expect(String((await page.read()).value)).toBe('data: page\n\n');
    expect(builds).toBe(2);
    // A component that does not build tells the page nothing: the next it hears is the next that does.
    await live.take('page', 'reader/title-page.tsx');
    await live.take('css', 'reader/frame.css');
    expect(String((await page.read()).value)).toBe('data: css\n\n');
    expect((await ask('/nothing')).status).toBe(404);
  });
});
