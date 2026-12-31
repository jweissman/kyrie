import { parentPort, workerData } from 'node:worker_threads';
import { TilePart, type Painted } from './tile-part';

// One of several that paint a floor: told a corner, it paints the part there and hands it back at half the size
// (ArenaTiles).
const part = await TilePart.of(workerData as Painted);
parentPort!.on('message', (at: readonly [number, number]) => {
  void part.paint(at).then(({ wide, tall, rgba }) => {
    parentPort!.postMessage({ at, wide, tall, rgba }, [rgba.buffer]);
  });
});
