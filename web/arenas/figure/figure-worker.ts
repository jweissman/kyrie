import { Drawn, type Wanted } from './drawn';

// Draws figures away from the page, so that no frame of it waits for one.
class FigureWorker {
  static start(): void {
    addEventListener('message', ({ data }: MessageEvent<{ id: number; wanted: Wanted }>) => {
      const done = Drawn.of(data.wanted);
      postMessage({ id: data.id, done }, { transfer: [done.figure.buffer, done.shade.buffer] });
    });
  }
}
FigureWorker.start();
