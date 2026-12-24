import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { ModuleWriter } from 'kyr-lang';
import { Undertakings } from '../src/presentation/undertakings';
import { Played } from './support/played';

// The owner, 8 November: a dungeon is more than one or two rooms. Under the first town the three jobs' ways meet in
// the undercroft and go on down through the vault into a deep site of several levels; each step is said as an aim,
// so a company that has finished a job is led on, not left at the end of it.
describe('the old ways under a town', () => {
  it('lead on from a job done to the undercroft, its floor, the stair below the vault, and the bottom under it', async () => {
    const w = await WorldAssembler.assemble('kahitude', NodeBundleSource.shared, { origin: 'debt',
      party: [{ name: 'W', raceId: 'human', classId: 'warrior' }] });
    const s = await PlaySession.start(w.path, 'kahitude', w.source), c = s.campaign;
    const held = c as unknown as { world: { apply(x: unknown[]): unknown; one(r: string, a: string): string };
      commit(x: unknown): void };
    const change = (...x: unknown[]) => held.commit(held.world.apply(x));
    const put = (p: string) => change({ kind: 'retract', call: ModuleWriter.call('at', 'party', held.world.one('at', 'party')) },
      { kind: 'assert', call: ModuleWriter.call('at', 'party', p) });
    const aims = async () => { await Played.leg(s, 'wait'); return Undertakings.held(c).map(o => o.id); };
    expect(await aims()).not.toContain('region__s1_u_onward_sought');
    change({ kind: 'assert', call: ModuleWriter.call('region__s1_u_done', 'region__s1_u_rats_job') });
    expect(await aims()).toContain('region__s1_u_onward_sought');
    put('region__s1_u_undercroft');
    // The floor's aim is the flag's once it is seen, by a light (cold play 6, CL-56: it had come in the pitch dark).
    change({ kind: 'assert', call: ModuleWriter.call('knows', 'party', 'region__s1_u_flag_seen') });
    expect(await aims()).toEqual(expect.arrayContaining(['region__s1_u_floor_sought']));
    // The keeper felled: held down by its hit points, which the projection keeps able by.
    type Lease = { creatures: { state: { hp: number } }[]; commit(c: unknown): void; release(): void };
    const store = (c as unknown as { creatures: { acquire(ids: string[]): Lease } }).creatures;
    const keeper = c.tickState.definition.actors.find(a => a.id === 'region__s1_u_keeper')!.members;
    const lease = store.acquire(keeper);
    try { lease.creatures.forEach(k => { k.state.hp = 0; }); lease.commit(lease.creatures); }
    finally { lease.release(); }
    put('region__s1_u_vault');
    expect(await aims()).toContain('region__s1_ud_below');
    // On the stair, by whatever road, the way through the first level is after; then the bottom (OR-11099: the aim to
    // go to the stones ended at the stair, and the reference country's life that came for work went down with none).
    const far = String(c.module.objectives!.find(o => o.id === 'region__s1_ud_down')!.toward);
    put('region__s1_ud');
    expect(await aims()).toContain('region__s1_ud_down');
    put(far);
    expect(await aims()).toContain('region__s1_ud_bottom');
    expect(await aims()).not.toContain('region__s1_ud_down');
  }, 120000);
});
