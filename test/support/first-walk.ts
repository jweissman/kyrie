// Set out now on a seed made ahead, as the page asks it of its engine's worker (FirstKept.asked) in a process of its
// own, its first frame said; then the first press on that frame, made once the start is answered (pressed) and, on a
// second engine, made at once behind it through the page's own client (EngineClient.start; held), whose start is asked
// as the page asks it behind the frame kept (FirstKept.behind; under, its first frame). order: what the second engine
// was asked, as it was asked. test/first-kept compares them.
//   bun test/support/first-walk.ts <dir> <seed> [--apart]
import '../../src/boot/preload';
import { StartSnapshotFiles } from '../../src/cli/start-snapshot-files';
import type { Envelope, Frame, Request } from '../../src/creation/protocol';
import { EngineAhead } from '../../web/engine/engine-ahead';
import { EngineHost } from '../../web/engine/engine-host';
import { EngineStarts } from '../../web/engine/engine-starts';
import { FirstKept, type FirstAsk } from '../../web/engine/first-kept';
import { EngineClient } from '../../web/reader/engine-client';

export class FirstWalk {
  // A worker whose engine is a host of this process, what it is asked kept in order.
  static worker(host: EngineHost, order: string[]): Worker {
    const worker = { terminate: () => undefined, postMessage: ({ id, request }: Envelope) => {
      order.push(request.kind);
      host.handle(request).then(value => { this.reply(worker, { kind: 'reply', id, value }); },
        (e: unknown) => { this.reply(worker, { kind: 'reply', id, error: String(e) }); });
    } } as unknown as Worker;
    return worker;
  }
  private static reply(worker: Worker, data: object) {
    worker.onmessage?.({ data: structuredClone(data) } as MessageEvent);
  }
  // The first thing the frame offers: the opening's way on, else what the place leads with.
  static press(frame: Frame): Request {
    const q = frame.question, rows = q?.opening?.rows ?? q?.place?.rows ?? q?.resting?.choices ?? [];
    const command = rows.find(r => r.command && !r.command.startsWith('book:'))?.command;
    if (!command) { throw new Error('The first frame offers nothing to press.'); }
    return command.startsWith('travel:') ? { kind: 'travel', destination: command.slice(7) } : { kind: 'perform', command };
  }
  static async walked(of: FirstAsk) {
    const host = new EngineHost(() => undefined), own = (await FirstKept.asked(of, r => host.handle(r))).frame;
    const said = FirstKept.said(own), press = this.press(own);
    const pressed = FirstKept.said(await host.handle(press) as Frame);
    const order: string[] = [], behind = this.worker(new EngineHost(() => undefined), order);
    const client = new EngineClient(() => undefined, behind);
    const start = client.start(ask => FirstKept.behind(of, ask)), held = client.request<Frame>(press);
    const under = FirstKept.said(await start);
    return { said, pressed, under, held: FirstKept.said(await held), order };
  }
}
if (import.meta.main) {
  const [dir, seed, apart] = process.argv.slice(2);
  const store = StartSnapshotFiles.plain(dir!, StartSnapshotFiles.hash(process.cwd()));
  EngineAhead.store = store; EngineStarts.countryStore = store; EngineHost.keeps = false;
  console.log(JSON.stringify(await FirstWalk.walked({ seed: seed!, apart: apart === '--apart' })));
  process.exit(0);
}
