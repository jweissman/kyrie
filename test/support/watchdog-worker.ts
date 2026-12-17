/// <reference lib="webworker" />
// The page's engine worker, its own code whole (engine-worker.ts), with three faults a spec of the watchdog asks for
// (test/engine-watchdog, OR-9661): a request that holds the worker's thread for a while (its beat stops: busy), one
// never handed on (its beat goes on: wedged in a wait), and an answer lost on its way back (dropped).
import './watchdog-beat';
import '../../web/engine/engine-worker';

const scope = self as unknown as DedicatedWorkerGlobalScope & { onmessage: (e: MessageEvent) => void };
const real = scope.onmessage, post = scope.postMessage.bind(scope);
const dropped = new Set<number>();
class Faults {
  static receive(this: void, event: MessageEvent<{ id: number; request: { kind: string; ms?: number } }>) {
    const { id, request } = event.data;
    if (request.kind === 'test:busy') {
      const until = performance.now() + (request.ms ?? 0);
      while (performance.now() < until) { /* the thread held */ }
      post({ kind: 'reply', id, value: 'free' }); return;
    }
    if (request.kind === 'test:wedge') { return; }
    if (request.kind === 'test:drop') {
      dropped.add(id); real(new MessageEvent('message', { data: { id, request: { kind: 'about' } } })); return;
    }
    real(event);
  }
  static post(this: void, message: { kind: string; id?: number }) {
    if (message.kind === 'reply' && message.id !== undefined && dropped.has(message.id)) { return; }
    post(message);
  }
}
scope.postMessage = Faults.post as typeof scope.postMessage;
scope.onmessage = Faults.receive;
