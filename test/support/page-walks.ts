import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import { EngineHost } from '../../web/engine/engine-host';
import { PageCensus, type Page } from './page-census';

// The census walks of OR-8098's census (doc/design/menu-items.md, "How it is held"), driven through the page's own
// host (EngineHost) so that every frame is the one the page is sent, a fight's turns among them: four lives of the
// census's worlds and one begun in the undercroft, each pressing what its question offers (a blow first where one is
// offered, most of the time, and a talk or a trade often, so that the walks fight, talk and trade), and a walk to the
// general store at Porthalen that trades through its whole counter. The picks are drawn from a stream keyed by the
// life (AGENTS.md: draws keyed by stable identity), so a walk is the same walk every run. Every frame is counted
// (PageCensus.page), and every lens and Yourself over each place at rest.
type Sent = { kind: string; frame?: Frame };
export interface Walked { name: string; pages: Page[]; frames: number }
export class PageWalks {
  static readonly lives = [
    { name: 's0 warrior', seed: 's0', calling: 'warrior' }, { name: 's4 mage', seed: 's4', calling: 'mage' },
    { name: 's7 thief', seed: 's7', calling: 'thief' }, { name: 'g1 ranger', seed: 'g1', calling: 'ranger' },
    // And a life begun in the undercroft, whose rats are a fight within a few presses (a new life begins on the way
    // into its town: DR-376).
    { name: 's4 warrior, the undercroft', seed: 's4', calling: 'warrior', opening: 'undercroft' }];
  // Those walked each night: a first town at its first pages, and a fight. The others are the week's.
  static readonly nightly = this.lives.filter(l => /^s0 |undercroft/.test(l.name));
  static readonly weekly = this.lives.filter(l => !this.nightly.includes(l));
  static readonly steps = 50;
  // A life of the census: made as the page makes one (a world, the calling, set out), then its question pressed.
  static async life(l: { name: string; seed: string; calling: string; opening?: string }, steps = this.steps):
    Promise<Walked> {
    const w = this.host();
    await w.host.handle({ kind: 'world', seed: l.seed } as never);
    await w.host.handle({ kind: 'creation' } as never);
    await w.host.handle({ kind: 'creation', step: 'presenting', value: 'she' } as never);
    await w.host.handle({ kind: 'creation', step: 'calling', value: l.calling } as never);
    let frame = await w.host.handle({ kind: 'set-out', ...l.opening ? { opening: l.opening } : {} } as never) as
      Frame | undefined;
    const pages: Page[] = [], draw = this.stream(l.name);
    for (let step = 0; step < steps && frame; step++) {
      this.count(pages, frame);
      if (frame.combat) { frame = frame.combat.outcome ? this.onward(frame) : await this.fought(w, pages); continue; }
      const pick = this.pick(frame, draw);
      if (!pick) { break; }
      // An act withheld (a lens's way into the next hex, the map's alone: OR-652) is refused, and the walk goes on.
      frame = await this.press(w, pick, pages).catch(() => frame);
    }
    return { name: l.name, pages, frames: pages.length };
  }
  // The trading walk: Porthalen's general store (the drove's opening), its counter turned through to its end, a ware
  // bought, and back out.
  static async trade(): Promise<Walked> {
    const w = this.host(), pages: Page[] = [];
    let frame = await w.host.handle({ kind: 'begin', campaign: 'world', seed: 'iscoed', origin: 'drove',
      opening: 'none', apart: true, party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] } as never) as Frame;
    for (let n = 0; n < 8 && frame.question?.opening; n++) {
      this.count(pages, frame);
      frame = await this.press(w, frame.question.opening.rows.at(-1)!.command!, pages) ?? frame;
    }
    const steps = ['go(region__s1_q_market_path,region__s1_q_market_way)', 'go(region__s1_general_door,region__s1_general)',
      'talk_to(region__s1_general_keeper)', 'focus:trade:on'];
    for (const c of steps) { this.count(pages, frame); frame = await this.press(w, c, pages) ?? frame; }
    // The counter, page by page (its own turning row where it has one), then a ware bought and Back.
    for (let n = 0; n < 16 && frame.question?.talk?.trading; n++) {
      this.count(pages, frame);
      const rows = frame.question.talk.rows, next = rows.find(r => /^focus:page:/.test(r.command ?? ''));
      const buy = rows.find(r => /^buy_/.test(r.command ?? '') && !r.disabled);
      const c = n >= 2 && buy ? buy.command! : next?.command ?? buy?.command ?? 'focus:trade:off';
      frame = await this.press(w, c, pages) ?? frame;
      if (c === 'focus:trade:off' || c === buy?.command) { break; }
    }
    this.count(pages, frame);
    return { name: 'Porthalen\'s counter', pages, frames: pages.length };
  }
  private static host() {
    const w = { posted: undefined as Frame | undefined, host: undefined as unknown as EngineHost };
    w.host = new EngineHost((m: Sent) => { if (m.kind === 'frame') { w.posted = m.frame; } });
    return w;
  }
  // A frame counted, and every lens over it where it is the place at rest (its lenses folded out, one at a time).
  static count(pages: Page[], frame: Frame) {
    const kind = PageCensus.kind(frame);
    pages.push(PageCensus.page(frame, {}, kind), ...kind === 'fight' ? PageCensus.handPages(frame) : []);
    // The end of a life is drawn as its page whatever lens is open (Held.page, BookStage.Ending): no lens over it.
    if (kind !== 'rest' || !frame.question?.place || !frame.screen.running) { return; }
    pages.push(...PageCensus.selfPages(frame));
    for (const lens of PageCensus.lenses) { pages.push(...PageCensus.lensPages(frame, lens)); }
  }
  // A command pressed, every fight turn it brings on counted as the page is sent it and pressed through.
  private static async press(w: ReturnType<typeof PageWalks.host>, command: string, pages: Page[]):
    Promise<Frame | undefined> {
    w.posted = undefined;
    const acting = w.host.handle({ kind: 'perform', command } as never) as Promise<Frame | undefined>;
    let got = await this.within(acting, 4000);
    for (let n = 0; got === undefined && n < 60; n++) {
      const sent = w.posted as Frame | undefined;
      if (sent?.combat) { pages.push(PageCensus.page(sent, {}, 'fight'), ...PageCensus.handPages(sent)); w.posted = undefined; }
      await this.within(w.host.handle({ kind: 'fight', through: true } as never) as Promise<unknown>, 3000);
      got = await this.within(acting, 500);
    }
    return got ?? undefined;
  }
  // A fight the page was sent as the act's answer, pressed through to its end, each turn sent counted.
  private static async fought(w: ReturnType<typeof PageWalks.host>, pages: Page[]): Promise<Frame | undefined> {
    for (let n = 0; n < 60; n++) {
      w.posted = undefined;
      await this.within(w.host.handle({ kind: 'fight', through: true } as never) as Promise<unknown>, 3000);
      const sent = w.posted as Frame | undefined;
      if (sent && !sent.combat) { return sent; }
      if (sent) { pages.push(PageCensus.page(sent, {}, 'fight'), ...PageCensus.handPages(sent)); }
    }
    return undefined;
  }
  // A fight's end gone on from (its Go on, the page's own): the place it was fought in, asked again.
  private static onward(frame: Frame): Frame {
    const rest = { ...frame };
    delete rest.combat;
    return MenuTree.framed(rest, frame.question?.focus ?? { kind: 'place' }) as Frame;
  }
  // What a walk presses: one of the question's rows (the opening's, the talk's, the place's), or now and then an act
  // through a lens (the rest of the place, a lens away); a blow first most of the time, a talk or a trade often.
  private static pick(frame: Frame, draw: () => number): string | undefined {
    const q = frame.question, rows = (q?.opening?.rows ?? q?.talk?.rows ?? q?.place?.rows ?? [])
      .filter(r => r.command && !r.disabled && !/^view:/.test(r.command));
    const lensed = q?.place ? Object.values(frame.leaf.glance?.lenses ?? {}).flatMap(l => [...l.promoted, ...l.rest])
      .filter(a => a.command && !('disabled' in a && a.disabled)).map(a => a.command!) : [];
    const all = [...rows.map(r => r.command!), ...draw() < 0.25 ? lensed : []];
    if (!all.length) { return undefined; }
    const blows = all.filter(c => /^(attack|fight)/.test(c) || /:Attack$/.test(c));
    const keen = all.filter(c => /^(talk_to|focus:trade|buy_)/.test(c));
    const from = blows.length && draw() < 0.8 ? blows : keen.length && draw() < 0.4 ? keen : all;
    return from[Math.floor(draw() * from.length)];
  }
  private static stream(key: string): () => number {
    let n = [...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) & 0x7fffffff, 7);
    return () => { n = (n * 1103515245 + 12345) & 0x7fffffff; return n / 0x7fffffff; };
  }
  private static within<T>(p: Promise<T>, ms: number): Promise<T | undefined> {
    let t: ReturnType<typeof setTimeout> | undefined;
    return Promise.race([p.finally(() => clearTimeout(t)),
      new Promise<undefined>(r => { t = setTimeout(() => r(undefined), ms); })]);
  }
}
