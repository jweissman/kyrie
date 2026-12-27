import { describe, expect, it } from 'bun:test';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { ActionFeedbackView } from '../src/presentation/action-feedback';
import { PlayerView } from '../src/presentation/player-view';
import { Undertakings } from '../src/presentation/undertakings';
import { ScreenModel } from '../src/ui/screen-model';
import { Narrator } from '../src/presentation/narrator';
import { Pursuit } from '../src/session/pursuit';
import { Played } from './support/played';
import { ModuleWriter, type Change } from 'kyr-lang';

// The courier's letter is for someone in the next town on: from inside a taproom on the way, where no journey is set
// out on (CN-02), the way out into the town is the aim's. In c3's Roaring Chalice nothing had been gold, the aim
// named Glen and no place, and the walk lost seventeen turns there (Gate 1's generated tier, 15 November).
describe('the courier\'s letter', () => {
  it('leads out of a taproom on the way toward the town it is for', async () => {
    const s = await DrawnWorld.start('c3', { origin: 'courier', party: [{ name: 'Wynn', raceId: 'human',
      classId: 'mage' }] }, NodeBundleSource.shared);
    const c = s.campaign;
    Pursuit.follow(c, Undertakings.held(c).find(o => Undertakings.errand(c, o))!.id);
    // Into the town, and in at the inn, as the walk went.
    for (const to of [/^the bailey/, /^the taproom/]) {
      const exit = ScreenModel.build(c).exits.find(e => to.test(e.destination.name))!;
      await Played.leg(s, exit.acts.find(a => a.command)!.command!);
    }
    const screen = ScreenModel.build(c), offer = Narrator.leaf(c, screen).glance!.offer!;
    expect(screen.place.id).toBe('region__s1_taproom');
    const gold = offer.primary.filter(o => o.aspects.includes('undertaking')).map(o => o.label);
    expect(gold).toHaveLength(1);
    expect(gold[0]).toMatch(/^Out to /);
    // Home with it delivered, the inn has heard so (OR-12184: s8's warrior came home, and nobody said a word of it).
    const w = c as unknown as { world: { apply(x: Change[]): unknown }; commit(x: unknown): void };
    w.commit(w.world.apply([{ kind: 'assert', call: ModuleWriter.call('origin__delivered', 'party') }]));
    const told: string[] = [];
    for (const to of [/^the bailey/, /^the taproom/]) {
      const exit = ScreenModel.build(c).exits.find(e => to.test(e.destination.name))!;
      const before = PlayerView.observe(c), event = await Played.leg(s, exit.acts.find(a => a.command)!.command!);
      told.push(...ActionFeedbackView.read(c, event, before).events.map(e => e.text));
    }
    expect(told.join(' ')).toMatch(/.The carter says .+ has that letter, and the seal whole,. says /);
  }, 120000);
});
