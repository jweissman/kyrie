import { parentPort, workerData } from 'node:worker_threads';
import { TilePart, type Painted } from './tile-part';

// One of several that paint a floor: told a corner and a layer, it paints the part there, and hands it back at the
// smallest size (ArenaTiles).
const part = await TilePart.of(workerData as Painted);
parentPort!.on('message', (asked: Parameters<TilePart['paint']>[0]) => {
  void part.paint(asked).then(small => {
    const { wide, tall, rgba } = small ?? { wide: 0, tall: 0, rgba: new Uint8ClampedArray() };
    parentPort!.postMessage({ ...asked, wide, tall, rgba }, [rgba.buffer]);
    Bun.gc(true);
  });
});
