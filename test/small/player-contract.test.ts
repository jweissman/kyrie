import { describe, expect, it } from 'bun:test';
import { PlayerContract } from '../../scripts/player-contract';
import { Ratchets } from '../../scripts/ratchet-ledger';

// The player reaches the runtime through a narrow contract (OR-10374; DR-350): the files of the player layer that
// import src/campaign, by folder, may only fall, and a fall is written back (`bun scripts/ratchets.ts update`).
describe('the player\'s imports of the campaign', () => {
  it('are as many as are kept, folder by folder, and only fall', () => {
    const now = PlayerContract.count(), kept = Ratchets.group('player-contract');
    expect(Object.fromEntries(Object.entries(kept).filter(([, n]) => n))).toEqual(now);
  });
  it('are read from the source: a type, a value, an import made when wanted; nothing beside the campaign', () => {
    const read = (text: string) => PlayerContract.reached('src/ui/a.ts', text);
    expect(read('import type { Campaign } from \'../campaign/campaign\';')).toEqual(['src/campaign/campaign']);
    expect(read('import { FictionalTime } from \'../campaign/fictional-time\';')).toEqual(['src/campaign/fictional-time']);
    expect(read('let x: import(\'../campaign/planner\').Plan;')).toEqual(['src/campaign/planner']);
    expect(read('import { World } from \'kyr-lang\'; import { Content } from \'../content\';')).toEqual([]);
  });
});
