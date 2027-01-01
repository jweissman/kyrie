/// <reference lib="dom" />
import type { Browser, Page } from 'playwright-core';
import { join } from 'node:path';
import type { Envelope } from '../../src/creation/protocol';
import { EngineHost } from '../../web/engine/engine-host';
import { MonoBrowser } from './mono-browser';
import type { Tiny } from './tiny';

// The built page, whole, playing a world written in the spec (Tiny): every press a real press on the page as a player
// has it, its lenses and its folds the page's own, and the engine its own host, here in place of the page's worker. For
// a fault of the page or of what drives it that wants one thing in one room, and not a country to walk to it in.
export class HostedPage {
  static async open(browser: Browser, site: string, t: Tiny): Promise<Page> {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.setDefaultTimeout(8000);
    const host = new EngineHost(m => { void page.evaluate(said => {
      (window as unknown as { hosted?: Worker }).hosted?.onmessage?.({ data: said } as MessageEvent); }, m); });
    await page.exposeFunction('toHost', async ({ id, request }: Envelope) => {
      // A country to begin in is asked for behind the title: none is drawn.
      if (request.kind === 'seed' || request.kind === 'ahead' || request.kind === 'world') { return undefined; }
      // The life asked to be set out is the spec's own, already begun.
      try { return { kind: 'reply', id, value: request.kind === 'begin' ? host.adopt(t.session) : await host.handle(request) }; }
      catch (error) { return { kind: 'reply', id, error: String(error) }; }
    });
    await page.addInitScript(HostedPage.worker);
    await page.goto(`file://${join(site, 'mono.html')}${MonoBrowser.dressed('?earned')}`);
    await MonoBrowser.scripted(page, 'tiny');
    return page;
  }
  // Run in the page before its own scripts: the worker it starts hands what it is asked to the host here.
  private static readonly worker = () => {
    const scope = window as unknown as { Worker: unknown; hosted: unknown; toHost(e: unknown): Promise<unknown> };
    const idle = () => undefined, worker = { onmessage: undefined as ((e: { data: unknown }) => void) | undefined,
      postMessage: (e: object) => {
        if ('request' in e) { void scope.toHost(e).then(data => { if (data) { worker.onmessage?.({ data }); } }); }
      }, addEventListener: idle, terminate: idle };
    scope.hosted = worker;
    scope.Worker = function started() { return worker; };
  };
}
