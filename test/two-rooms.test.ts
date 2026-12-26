import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Scenarios } from '../web/scenarios';
import { PlayService } from '../src/cli/service/play-service';
import { TownRoom } from './support/town-room';
import { TwoRoads } from './support/two-roads';

// Two rooms of the play service opened from one prepared town (DR-467, OR-11960): a toll lifted in one is that room's
// alone, and a service begun again on the same files goes on with each as it was. The town is the one that
// test/town-opened-twice plays, its east road tolled by a placement that says so (LazyUnit.settles). An authored room
// is opened whole, as the page opens one, so whoever keeps the toll is there from the start.
const directory = mkdtempSync(join(tmpdir(), 'kyrie-two-rooms-')), rooms = join(directory, 'rooms');
const manifest = TwoRoads.written(join(directory, 'town'), { placed: true });
const dawn = ['Wait until dark', 'Wait until first light', 'Wait an hour', 'Wait an hour'];
describe('two rooms opened from one prepared town', () => {
  beforeAll(() => { Scenarios.list.push({ manifest, title: 'Oakhythe', seed: 'oak', note: '', detail: '' }); });
  afterAll(() => {
    Scenarios.list.splice(Scenarios.list.findIndex(s => s.manifest === manifest), 1);
    rmSync(directory, { recursive: true, force: true });
  });
  it('keep their own price, stock and receipts, and their places by the same ids, through a restart', async () => {
    const first = PlayService.files(rooms), [a, b] = ['a', 'b'].map(id => new TownRoom(first, rooms, id)) as [TownRoom, TownRoom];
    const [as, bs] = [await a.open(manifest), await b.open(manifest)], places = await a.places();
    expect(as.manifest.moduleDigest).toBe(bs.manifest.moduleDigest);
    expect([(await a.kept()).inn, (await b.kept()).inn]).toEqual([[3, 4], [3, 4]]);
    const out = ['To the green', 'To the east road', 'Have the east bar taken up', 'To the green', 'To the Bell'];
    await a.play(...out, ...dawn); await b.play(...dawn);
    const ends = [[[2, 5], false, 'Buy one ration from Finnan · 2 coin'], [[3, 4], true, 'Buy one ration from Finnan · 3 coin']];
    expect([await a.trade(), await b.trade()]).toEqual(ends);
    // The service stopped, and another on the same files.
    const again = PlayService.files(rooms), [a2, b2] = ['a', 'b'].map(id => new TownRoom(again, rooms, id)) as [TownRoom, TownRoom];
    expect([await a2.trade(), await b2.trade()]).toEqual(ends);
    for (const [was, now, steps] of [[a, a2, out.length + dawn.length], [b, b2, dawn.length]] as const) {
      const receipts = await now.receipts();
      expect(receipts).toEqual(await was.receipts());
      expect(receipts.map(r => [r.revisionBefore, r.revisionAfter])).toEqual(receipts.map((_r, i) => [i, i + 1]));
      expect(receipts).toHaveLength(steps);
      expect(await now.places()).toEqual(places);
    }
    // And each goes on from there: another dawn, another ration where the road is open, and none where it is tolled.
    await a2.play(...dawn); await b2.play(...dawn);
    expect([(await a2.kept()).inn, (await b2.kept()).inn]).toEqual([[2, 6], [3, 4]]);
  }, 30000);
});
