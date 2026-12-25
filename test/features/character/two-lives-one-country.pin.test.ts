import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { EngineHost } from '../../../web/engine/engine-host';
import type { PlaySession } from '../../../src/session/play-session';
import { PlayerView } from '../../../src/presentation/player-view';
import { GeneratedWorld } from '../../support/generated';
import { Glanced } from '../../support/glanced';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › Two lives of one country (the owner, 25
// December, of what mattered most in play: "not just being able to _create_ a different character but having that
// difference make a difference in the world"; register OR-11388). On the reference seed two lives are made by the
// page's own making, a thief who was a sailor and a mage who was a scribe, and walk the same first hour: the inn, the
// store, the shrine, and the first of the deep that anything lives in. They are met otherwise, served otherwise, known
// by other people, see other things wrong, and go past what bars them by another way.
class Life {
  private constructor(readonly s: PlaySession, readonly g: Glanced) {}
  static async made(steps: Record<string, string>): Promise<Life> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'world', seed: 's0' });
    for (const [step, value] of Object.entries(steps)) { await host.handle({ kind: 'creation', step, value } as never); }
    await host.handle({ kind: 'set-out', opening: 'none' } as never);
    return new Life(host.played!, Glanced.of(host.played!));
  }
  offers(act: string): string[] {
    return PlayerView.choices(this.s.campaign).filter(r => r.choice.id.includes(act)).map(r => r.choice.name);
  }
  sold(): boolean { return PlayerView.choices(this.s.campaign).some(r => /^Buy /.test(r.choice.name)); }
  id(act: string): string {
    const row = PlayerView.choices(this.s.campaign).find(r => r.choice.id.includes(act));
    if (!row) { throw new Error(`No ${act} among ${PlayerView.choices(this.s.campaign).map(r => r.choice.id).join(' ')}`); }
    return row.choice.id;
  }
  // What is said as an act is done, whole.
  async does(act: string): Promise<string> {
    await this.g.perform(this.id(act));
    return (this.g.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
  }
  async to(room: string): Promise<void> { await GeneratedWorld.travel(this.s, `s1_${room}`); this.g.look(); }
  // Whoever is there is spoken to, and what they say of it; and left.
  talks(who: string): Promise<string> { return this.does(`talk_to(region__s1_${who})`); }
  async leaves(): Promise<void> { await this.g.perform(this.id('take_leave(')); }
  holds(name: string, ...args: string[]): boolean {
    return this.s.campaign.world.test(ModuleWriter.call(name, ...args));
  }
}
describe('Character › Two lives of one country', () => {
  let thief: Life, mage: Life;
  beforeAll(async () => {
    thief = await Life.made({ standing: 'commoner', trade: 'sailor', calling: 'thief' });
    mage = await Life.made({ standing: 'aristocrat', trade: 'scribe', calling: 'mage' });
  }, 120000);
  afterAll(() => { thief = mage = undefined as unknown as Life; });
  it('at the inn: somebody who worked the barges with the one is only glad of the other, and the lock is the thief\'s to see', async () => {
    for (const life of [thief, mage]) { await life.to('taproom'); }
    expect(await thief.talks('traveller')).toBe('You and Thea worked the same barges, years back. ‘My ring is down the well.’');
    expect(await mage.talks('traveller')).toBe('‘A new face,’ says Thea, and is plainly glad of one.');
    expect([thief.offers('tie_help'), mage.offers('tie_help')])
      .toEqual([[expect.stringMatching(/^Go down the well for Thea's ring · .+ · one try$/)], []]);
    thief.s.campaign.forced = 'pass';
    await thief.does('tie_help');
    thief.s.campaign.forced = undefined;
    expect(thief.holds('grateful', 'region__s1_traveller', 'party')).toBe(true);
    for (const life of [thief, mage]) { await life.leaves(); }
    expect([thief.offers('show_wrong('), mage.offers('show_wrong(')]).toEqual([['Show the scratched lock to Finnan'], []]);
    expect(await thief.does('show_wrong(')).toContain('Tonight’s bed is paid for.');
    expect(thief.holds('warmTo', 'region__s1_innkeeper', 'party')).toBe(true);
  }, 120000);
  it('at the store: shut to the one until he has carried water, and open to the other', async () => {
    for (const life of [thief, mage]) { await life.to('shop'); }
    // A door that will not sell to him takes no day's work of him either, until the water is carried.
    expect(thief.offers('hire_store')).toEqual([]);
    const [shut, open] = [await thief.talks('merchant'), await mage.talks('merchant')];
    expect(shut).not.toBe(open);
    for (const life of [thief, mage]) { await life.leaves(); }
    const refuses = (l: Life) => l.holds('refusesService', 'region__s1_merchant', 'party');
    expect([refuses(thief), refuses(mage)]).toEqual([true, false]);
    expect([thief.sold(), mage.sold()]).toEqual([false, true]);
    await thief.does('carry_water(');
    expect([refuses(thief), thief.sold(), thief.offers('hire_store').length]).toEqual([false, true, 1]);
    expect(mage.offers('show_wrong(')).toEqual(['Point out the wrong jar to Levan']);
  }, 120000);
  it('at the shrine: the one who read there once is known, and the other has only his errand', async () => {
    for (const life of [thief, mage]) { await life.to('shrine'); }
    const [stranger, known] = [await thief.talks('priest'), await mage.talks('priest')];
    expect([stranger, known].map(x => x.includes('keeps a library you were once allowed to use'))).toEqual([false, true]);
    expect([stranger, known].map(x => x.includes('So the Prior sent you'))).toEqual([true, true]);
  }, 120000);
  it('in the first of the deep: the robbers\' captain is given the sign by the one, and fears the other', async () => {
    const band = 'region__s1_ud_barrow_recess_dwellers', room = 'region__s1_ud_barrow_recess', ways: string[] = [];
    for (const life of [thief, mage]) {
      const c = life.s.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
      c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('granted', 'party', 'light') }]));
      GeneratedWorld.put(life.s, 's1_ud_barrow_chamber'); life.g.look();
      await life.does(`,${room})`);
      ways.push(...life.offers('try_art('));
      life.s.campaign.forced = 'pass';
      await life.does('try_art(');
      life.s.campaign.forced = undefined;
    }
    expect(ways.map(w => w.split(' · ')[0]))
      .toEqual(['Give the thieves\' sign to the robbers\' captain', 'Write a word on the air before the robbers\' captain']);
    expect([thief, mage].map(l => [l.holds('tolerates', band, 'party'), l.holds('at', band, room)])).toEqual([[true, true], [true, false]]);
  }, 120000);
});
