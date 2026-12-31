// A WebKit rehearsal, never the iPad (OR-9660, OR-9662): lives begun and walked in JavaScriptCore (Bun's) with a stack
// no larger than a worker's on iPadOS. Safari's dedicated worker runs on a thread made with the platform's default
// stack (WebCore/workers/WorkerThread.cpp: Thread::create with no size; WTF/wtf/Threading.cpp, stackSize(ThreadType):
// none set on Darwin), and a secondary thread's default stack on iOS is 512 KB (Apple, Threading Programming Guide,
// table 2-1); JSC's own cap (maxPerThreadStackUsage, 5 MB) never binds there, and its soft reserved zone (128 KB) is
// taken from it. Bun's BUN_JSC_maxPerThreadStackUsage sets the same option on the process's thread, so 512 KB here
// is the iPad worker's budget as near as JSC on Linux can stand for it (Chromium's worker: 500 KB, Blink's
// kWorkerMaxStackSize).
//   bun scripts/stack-rehearsal.ts [--stack=512000] [--seeds=s0,s1,…|--count=8] [--rounds=4]
// Each seed in a process of its own: begun as the health page begins it (HealthWalk), then walked by its rounds of the
// health page's walk (six acts each). Prints a line a seed and exits 1 if any overflowed or failed; with each, the
// engine's heap as it ends (heap, MB in use; held, MB after a full collection; peak, the process's resident MB).
import '../src/boot/preload';
import { HealthWalk } from '../src/frame/health-walk';

class StackRehearsal {
  static arg(name: string, fallback: string): string {
    return process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
  }
  // spread: the save codec's run spread as it was before OR-9662 (--spread=32768), to show the rehearsal sees it.
  static child(seed: string, rounds: number, spread = StackRehearsal.arg('spread', '')): string {
    return `
      import './src/boot/preload';
      import { EngineGuard } from './web/engine/engine-guard';
      import { HealthWalk } from './src/frame/health-walk';
      import { heapStats } from 'bun:jsc';
      import { PlayCensus } from './src/presentation/play-census';
      import { SaveCodec } from './web/engine/save-codec';
      ${spread ? `SaveCodec.spread = ${spread}; SaveCodec.run = 3 * ${spread};` : ''}
      // What the guard caught (an act refused, its error counted) and a game the host could not keep are failures here:
      // both are said to the page, never thrown, and a stack overflowed in either would pass unseen.
      const unkept = [];
      let saved = 0;
      const host = new EngineGuard(m => { if (m.kind === 'unkept') { unkept.push(m.reason); } if (m.kind === 'saved') { saved++;
        // Said to be kept, as the page says it: unsaid, the host holds the world's text (31 MB) to send again.
        if (m.world) { void host.handle({ kind: 'kept', key: m.key, ok: true }); } } });
      const ask = r => host.handle(r);
      const began = performance.now();
      let frame = await ask({ ...${JSON.stringify(HealthWalk.begin)}, seed: ${JSON.stringify(seed)} });
      const start = performance.now() - began, acts = [], times = [];
      let error;
      for (let i = 0; i < ${rounds} && !error; i++) {
        const r = await HealthWalk.walk(ask, frame);
        frame = r.frame; acts.push(...r.acts); times.push(...r.times); error = r.error;
      }
      await host.idle(); await new Promise(r => setTimeout(r, 4000)); await host.idle();
      const caught = PlayCensus.last.map(c => c.error);
      if (caught.length || unkept.length) { error = [error, ...caught, ...unkept].filter(Boolean).join(' | '); }
      console.log(JSON.stringify({ place: frame.screen.place.name, start: Math.round(start), acts: acts.length,
        slowest: Math.round(times.reduce((a, t) => Math.max(a, t), 0)), error, saved,
        heap: Math.round(process.memoryUsage().heapUsed / 1e6), peak: Math.round(process.memoryUsage().rss / 1e6),
        held: (Bun.gc(true), Math.round(heapStats().heapSize / 1e6)) }));
      process.exit(0);`;
  }
  static run() {
    const stack = StackRehearsal.arg('stack', '512000'), rounds = Number(StackRehearsal.arg('rounds', '4'));
    const count = Number(StackRehearsal.arg('count', '8'));
    const seeds = StackRehearsal.arg('seeds', '').split(',').filter(Boolean);
    const all = seeds.length ? seeds : Array.from({ length: count }, (_, i) => `s${i}`);
    let failed = 0;
    for (const seed of all) {
      const at = performance.now();
      const run = Bun.spawnSync(['bun', '-e', StackRehearsal.child(seed, rounds)], { cwd: `${import.meta.dir}/..`,
        env: { ...process.env, BUN_JSC_maxPerThreadStackUsage: stack,
          // Parsed cold, as a browser's first visit to a new edition parses (no parse kept on disk: NodeBoot).
          ...StackRehearsal.arg('warm', '') ? {} : { KYRIE_PARSE_STORE: '0' } } });
      const out = run.stdout.toString().trim().split('\n').at(-1) ?? '', err = run.stderr.toString();
      const overflow = err.match(/RangeError[^\n]*/)?.[0];
      const ok = run.exitCode === 0 && !overflow && !(JSON.parse(out || '{}') as { error?: string }).error;
      if (!ok) { failed++; }
      console.log(`${seed} stack ${stack}: ${ok ? 'ok' : 'FAILED'} ${Math.round((performance.now() - at) / 1000)} s ${out}`
        + `${ok ? '' : ` ${overflow ?? ''} ${err.split('\n').filter(Boolean).slice(-6).join(' | ')}`}`);
    }
    process.exit(failed ? 1 : 0);
  }
}
StackRehearsal.run();
