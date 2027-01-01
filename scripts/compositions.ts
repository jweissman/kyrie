#!/usr/bin/env bun
// Builds the composition prototypes of Priority III (AESTHETICS §7): plays the wren record through the page's own
// engine, as journey-profile does, keeps the frames of the six moments' beats, and bundles three ways of composing
// them beside those frames, as a static page that works from file://. `--serve` previews it.
//   bun scripts/compositions.ts [--serve]          (writes out/site/compositions, or $KYRIE_SITE_DIR)
import '../src/boot/preload';
import { KnownWays } from '../src/presentation/known-ways';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { EngineHost } from '../web/engine/engine-host';
import { Creation } from '../web/engine/creation';
import type { Frame, Message } from '../src/creation/protocol';
import type { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { SiteBuild } from '../src/cli/site-build';
import { Moments } from '../web/compositions/moments';
import { Called } from '../test/support/called';
import { WrenRecord } from '../test/support/wren-record';

export interface Recorded { steps: Record<number, { said: string; id: string }>; frames: Record<number, Frame>;
  fights: Record<number, Frame[]> }

type Inner = { session: PlaySession; saving: () => void };

export class CompositionBuild {
  static readonly root = SiteBuild.root;
  static async record(): Promise<Recorded> {
    const keep = new Set(Moments.steps()), last = Math.max(...keep) + 1;
    const out: Recorded = { steps: {}, frames: {}, fights: {} };
    let fights: Frame[] = [];
    const host: EngineHost = new EngineHost(CompositionBuild.watch.bind(CompositionBuild, () => host,
      f => fights.push(f)));
    const inner = host as unknown as Inner;
    inner.saving = CompositionBuild.ignore;
    out.frames[0] = await host.handle({ kind: 'begin', campaign: Creation.generated, seed: Moments.seed,
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }], origin: 'wanderer' }) as Frame;
    WrenRecord.clear(inner.session);
    const lines = (await readFile(join(this.root, 'test/fixtures/descent/wren.choices'), 'utf8')).split('\n')
      .filter(Boolean);
    const called = Called.of(inner.session, 'region__');
    for (let n = 1; n <= last; n++) {
      const re = called.like(new RegExp(lines[n - 1]!, 'i')), campaign = inner.session.campaign;
      const c = this.offered(inner).find(x => re.test(x.choice.name));
      if (!c) { throw new Error(`The wren record has no choice for step ${n}: ${lines[n - 1]}`); }
      fights = [];
      // A way into the next hex is set out on, as the page does it from the map.
      const over = inner.session.crosses(c.choice.id);
      let frame = await host.handle(over ? { kind: 'travel', destination: over } : { kind: 'perform', command: c.choice.id });
      // Where the next step's door is off a quarter's heart, the way to that heart is taken as part of this step, so
      // that each step's frame offers the next (ways follow topology, OR-8098).
      const next = lines[n] ? called.like(new RegExp(lines[n]!, 'i')) : undefined, here = this.offered(inner);
      const via = next && !here.some(x => next.test(x.choice.name))
        && KnownWays.quarterWay(campaign, next.source, here.map(x => ({ command: x.choice.id })));
      if (via) { frame = await host.handle({ kind: 'perform', command: via.command }); }
      out.steps[n] = { said: c.choice.name, id: c.choice.id };
      if (keep.has(n)) { out.frames[n] = frame as Frame; if (fights.length) { out.fights[n] = fights; } }
    }
    return out;
  }
  // The player's rows where the record stands, asked from this one place.
  private static offered(inner: Inner) { return PlayerView.choices(inner.session.campaign); }
  // A fight in the record is fought as the page's T fights it: each of the company's turns left to them.
  static watch(host: () => EngineHost, fought: (f: Frame) => void, m: Message) {
    if (m.kind !== 'frame' || !m.frame.combat?.ours) { return; }
    fought(m.frame);
    setTimeout(() => void host().handle({ kind: 'fight' }), 0);
  }
  static ignore() { /* the prototypes keep no game */ }
  static async build(out: string) {
    await rm(out, { recursive: true, force: true });
    await mkdir(out, { recursive: true });
    const recorded = await this.record();
    await writeFile(join(out, 'frames.js'), `window.KYRIE_RECORD = ${JSON.stringify(recorded)};`);
    const result = await Bun.build({ entrypoints: [join(this.root, 'web/compositions/compositions-main.tsx')],
      target: 'browser', format: 'iife', outdir: out, naming: 'compositions.js', minify: false,
      define: { 'process.env.NODE_ENV': '"production"' } });
    if (!result.success) { throw new AggregateError(result.logs, 'Compositions build failed'); }
    for (const name of ['index.html', 'compositions.css']) {
      await cp(join(this.root, 'web/compositions', name), join(out, name));
    }
    await cp(join(this.root, 'web/reader/fonts'), join(out, 'fonts'), { recursive: true });
    await this.paintings(recorded, out);
    return out;
  }
  // Only the paintings the six moments show are copied: the portraits of whoever is there.
  static async paintings(recorded: Recorded, out: string) {
    const used = new Set(Object.values(recorded.frames).flatMap(f => f.screen.people.flatMap(p => p.portrait
      ? [p.portrait.src, p.portrait.large] : [])));
    await mkdir(join(out, 'paintings/large'), { recursive: true });
    for (const src of used) { await cp(join(this.root, 'web/reader', src), join(out, src)); }
  }
}

if (import.meta.main) {
  process.chdir(CompositionBuild.root);
  const out = await CompositionBuild.build(resolve(CompositionBuild.root, process.env.KYRIE_SITE_DIR ?? 'out/site',
    'compositions'));
  console.log(`Built ${out}`);
  if (process.argv.includes('--serve')) {
    const port = Number(process.env.PORT ?? 8081);
    Bun.serve({ port, fetch: SiteBuild.serve.bind(SiteBuild, out) });
    console.log(`Previewing http://localhost:${port}/`);
  }
}
