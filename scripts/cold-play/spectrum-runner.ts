/// <reference lib="dom" />
// A cold play on the deployed page as it draws by default, the Spectrum (OR-2559): the page runner (page-runner.ts)
// read the painted page alone, asking for it by its address whatever it was given, so no round had read the default
// client. Asked for the Spectrum (?client=spec or ?render=spectrum), this reads it as a player meets it: from the
// title, every page's words as drawn (.zx) and its rows (.zx-row), each by its row's id and words, its bar's colour
// named as a player sees it; a row taken by a click (held past its hold where the engine says hold; pressed again where
// it is armed, as the painted runner presses a grave act twice). A page the Spectrum leaves to the painted page (the
// world map) is read and played by the painted runner's own ways.
import { chromium, type Page } from 'playwright-core';
import { createInterface } from 'node:readline';
import { MonoDriver } from '../../test/support/mono-driver';
import { PageRunner } from './page-runner';

interface ZxRead { text: string; rows: { id: string; label: string; aspects?: string[] }[]; template: string | null }
export class SpectrumRunner extends PageRunner {
  static asked(query: string): boolean {
    const q = new URLSearchParams(query);
    return q.get('render') === 'spectrum' || (!q.get('render') && q.get('client') === 'spec');
  }
  private async zx(): Promise<boolean> { return (await this.page.locator('.zx').count()) > 0; }
  private async quiet(): Promise<void> {
    await this.page.waitForFunction(() => !(window as unknown as { kyrieMono?: { inspect(): { pending: boolean } } })
      .kyrieMono?.inspect().pending, null, { timeout: 60000 }).catch(SpectrumRunner.nothing);
    await this.page.waitForSelector('.zx:not([aria-busy]), .shell', { timeout: 60000 }).catch(SpectrumRunner.nothing);
    await this.page.waitForTimeout(600);
  }
  private static nothing(): void { /* still busy: read as it stands */ }
  private read(): Promise<ZxRead> {
    return this.page.evaluate(() => {
      const zx = document.querySelector<HTMLElement>('.zx');
      const rows = [...document.querySelectorAll<HTMLElement>('.zx-row')].filter(e => e.checkVisibility()).map(e => {
        const tone = e.getAttribute('data-tone') ?? /tone-(\w+)/.exec(e.querySelector('.zx-bar')?.className ?? '')?.[1];
        const aspects = [...tone ? [`${tone} bar`] : [], ...e.getAttribute('aria-disabled') ? ['shut'] : [],
          ...e.getAttribute('data-press') === 'hold' ? ['held'] : []];
        return { id: e.getAttribute('data-row') ?? `n${e.getAttribute('data-n')}`,
          label: (e.querySelector('.zx-words')?.textContent ?? e.innerText).trim(), ...aspects.length ? { aspects } : {} };
      });
      return { text: zx?.innerText ?? '', rows, template: zx?.dataset.template ?? null };
    });
  }
  override async said(): Promise<Record<string, unknown>> {
    await this.quiet();
    if (!await this.zx()) { return { ...await super.said(), drawn: 'the painted page (the Spectrum leaves it so)' }; }
    const r = await this.read();
    const s = await this.page.evaluate(() => (window as unknown as { kyrieMono?: { inspect(): {
      mode?: string; place?: { name?: string; id: string }; aims?: { id: string; text: string; followed?: boolean }[];
      party?: { name: string; hp: number }[]; combat?: { ours: unknown; foes: unknown; outcome: unknown } } } })
      .kyrieMono?.inspect()).catch(() => undefined);
    return { turn: this.turn, moment: s?.mode ?? r.template, template: r.template, at: s?.place?.name ?? s?.place?.id,
      scene: { lines: PageRunner.lines(r.text) }, offer: { primary: r.rows, rest: [] },
      ...s?.party ? { you: s.party.map(m => `${m.name} ${m.hp} HP`).join(', ') } : {},
      aims: (s?.aims ?? []).map(a => ({ id: a.id, text: a.text, ...a.followed ? { followed: true } : {} })) };
  }
  override async move(line: string): Promise<Record<string, unknown>> {
    const m = JSON.parse(line) as { act?: string; look?: boolean; follow?: string; key?: string };
    if (!await this.zx() && !m.key) { return super.move(line); }
    try {
      if (m.key) { await this.page.keyboard.press(m.key); } else if (!m.look) {
        const id = m.follow ? `follow:${m.follow}` : m.act!;
        if (!await this.take(id)) {
          return { turn: this.turn, error: `no row "${id}" on the page: ${(await this.read()).rows.map(r => r.id).join(' | ')}` };
        }
      }
    } catch (e) { return { turn: this.turn, error: String(e).split('\n')[0]!.slice(0, 600) }; }
    this.turn++;
    return this.said();
  }
  // A row taken as a pointer takes it: clicked, held past its hold where it is held, and again where it stands armed.
  private async take(id: string): Promise<boolean> {
    const at = this.page.locator(`.zx-row[data-row="${id.replace(/"/g, '\\"')}"] >> visible=true`).first();
    if (!await at.count()) { return false; }
    for (let again = 0; again < 2; again++) {
      const held = await at.getAttribute('data-press').catch(() => null) === 'hold';
      await at.click(held ? { delay: await MonoDriver.holds(at) } : {});
      await this.quiet();
      if (!await at.count() || !await at.evaluate(e => e.classList.contains('armed')).catch(() => false)) { return true; }
    }
    return true;
  }
  private static emit(o: Record<string, unknown>, errors: string[]): void {
    process.stdout.write(`${JSON.stringify({ ...o, ...errors.length ? { pageErrors: errors.splice(0) } : {} })}\n`);
  }
  static async run(url: string, query: string): Promise<void> {
    const path = process.env.KYRIE_CHROMIUM;
    const browser = await chromium.launch(path ? { executablePath: path } : {});
    const page: Page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.setDefaultTimeout(8000);
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${url}${query}`);
    // The boot's screen, lit and gone by its own time; then the title's rows.
    await page.waitForSelector('.zx .zx-row', { timeout: 180000 });
    const r = new SpectrumRunner(page, new MonoDriver(page));
    SpectrumRunner.emit(await r.said(), errors);
    for await (const line of createInterface({ input: process.stdin })) {
      if (line.trim()) { SpectrumRunner.emit(await r.move(line), errors); }
    }
    await browser.close();
  }
}
