import { describe, expect, it } from 'bun:test';
import { PlayerContract } from '../../scripts/player-contract';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { Tiny } from '../support/tiny';
import type { Campaign } from '../../src/campaign/campaign';
import type { CampaignView } from '../../src/campaign-view';

// The player reaches the runtime through a narrow contract (OR-10374; DR-350): the files of the player layer that
// import src/campaign, by folder, may only fall, and a fall is written back (`bun scripts/ratchets.ts update`).
describe('the player\'s imports of the campaign', () => {
  it('are no more than are kept, folder by folder', () => {
    const now = PlayerContract.count(), kept = Ratchets.group('player-contract');
    expect(Object.entries(now).filter(([folder, n]) => n > (kept[folder] ?? 0))).toEqual([]);
  });
  // The runtime's named contracts (its processes, its record, its time): each read by its index alone, what it exports
  // said by name, and never counted for the campaign's nor taken off it.
  it('are apart from its contracts, each read by its index alone, each name it exports listed', () => {
    const readers = PlayerContract.readers(), contracts = Object.keys(PlayerContract.contracts);
    expect(Object.entries(readers).filter(([, to]) => to.some(t => !contracts.includes(t)))).toEqual([]);
    for (const [contract, names] of Object.entries(PlayerContract.contracts)) {
      expect(Object.values(readers).some(to => to.includes(contract))).toBe(true);
      expect(PlayerContract.exported(contract)).toEqual([...names]);
    }
    const read = (spec: string) => [PlayerContract.contracted('src/ui/a.ts', `import { A } from '${spec}';`),
      PlayerContract.reached('src/ui/a.ts', `import { A } from '${spec}';`)];
    expect(read('../process')).toEqual([['src/process'], []]);
    expect(read('../process/index')).toEqual([['src/process'], []]);
    expect(read('../process/process-needs')).toEqual([['src/process/process-needs'], []]);
    expect(read('../time')).toEqual([['src/time'], []]);
  });
  // What moved out of the campaign is out of it (OR-10487): a contract beneath it is made of nothing of the
  // campaign's, by itself or by what it imports, so that a file reading it has let the campaign go. src/process reads
  // the campaign's view, and is found to.
  it('are fewer only by what stands beneath the campaign and reaches none of it', () => {
    for (const folder of PlayerContract.beneath) { expect(PlayerContract.above(folder)).toEqual([]); }
    expect(PlayerContract.above('src/process')).not.toEqual([]);
  });
  it('are read from the source: a type, a value, an import made when wanted; nothing beside the campaign', () => {
    const read = (text: string) => PlayerContract.reached('src/ui/a.ts', text);
    expect(read('import type { Campaign } from \'../campaign/campaign\';')).toEqual(['src/campaign/campaign']);
    expect(read('import { Crossing } from \'../campaign/crossing\';')).toEqual(['src/campaign/crossing']);
    expect(read('let x: import(\'../campaign/planner\').Plan;')).toEqual(['src/campaign/planner']);
    expect(read('import { World } from \'kyr-lang\'; import { Content } from \'../content\';')).toEqual([]);
  });
});

// What the player's readers take (CampaignView): a Campaign is one, and what changes a Campaign is not named in it.
// Held by the typecheck (a name let in, or a part made writable, makes its line an error), and by the source: the
// contract names the campaign's types alone, never the Campaign itself under another name.
describe('the campaign as the player reads it', () => {
  type Named<K extends string> = Extract<K, keyof CampaignView>;
  type Changes = 'execute' | 'executeAsync' | 'result' | 'closeCommand' | 'undo' | 'mark' | 'commitWorld' | 'applyAction'
    | 'refreshProjection' | 'recordObservations' | 'advanceWatch' | 'settleWatch' | 'install' | 'conflict'
    | 'save' | 'copy' | 'forced' | 'vocabulary' | 'joins' | 'crossing' | 'encounterBattle';
  // Every name given is the Campaign's own still, so that one renamed there is not refused here in vain.
  const refused: [Changes] extends [keyof Campaign] ? [Named<Changes>] extends [never] ? true : never : never = true;
  it('names nothing that changes one, and is never taken for one', async () => {
    expect(refused).toBe(true);
    const t = await Tiny.start(`Place yard "The yard" is room.
      Company party "You" of 1 at yard. Goal false.`, { horizon: [] });
    const view: CampaignView = t.campaign;
    // Never called: only read by the typecheck.
    const changing = [(): void => {
      // @ts-expect-error A view is no Campaign: what executes, saves or installs one cannot be given it.
      const back: Campaign = view;
      // @ts-expect-error Its world is read, never set.
      view.world = back.world;
      // @ts-expect-error Its record is read, never added to.
      view.history.push(...back.history);
      // @ts-expect-error The aim followed is read, never changed.
      view.tickState.current.following = undefined;
      // @ts-expect-error The clock is read, never moved.
      view.readout.elapsed = 0;
      // @ts-expect-error The creatures are read, never put in.
      view.tickState.creatures.insert(back.readout.creatures[0]!);
    }];
    expect(changing).toHaveLength(1);
    expect(view.world.one('at', view.playerActor!)).toBe('t__yard');
  });
  it('is declared in its own words, of types alone', async () => {
    const text = await Bun.file('src/campaign-view.ts').text();
    expect(PlayerContract.reached('src/campaign-view.ts', text)).not.toContain('src/campaign/campaign');
    expect(text.match(/^(?:import|export) (?!type |interface CampaignView )/gm)).toBeNull();
  });
});
