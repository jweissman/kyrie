import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { PlaySession } from '../src/session/play-session';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Undertakings } from '../src/presentation/undertakings';
import { ScreenModel } from '../src/ui/screen-model';
import { Narrator } from '../src/presentation/narrator';
import { Pursuit } from '../src/session/pursuit';
import { Played } from './support/played';

// Where what the aim waits on is found by searching, the place it is searched for is never idle until it has been: a
// company that came to the inn's back garden over the boundary stones and wandered off to the shrine unsearched had
// had nothing lead it back (Gate 1's generated tier, a1's wanderer, 15 November).
class Offered {
  static of(s: PlaySession) { return Narrator.leaf(s.campaign, ScreenModel.build(s.campaign)).glance!.offer!; }
  static async take(s: PlaySession, label: RegExp) {
    const o = [...this.of(s).primary, ...this.of(s).rest].find(x => label.test(x.label))!;
    await Played.leg(s, o.command ?? o.choice);
  }
}
describe('the boundary stones', () => {
  it('lead back to the garden from the shrine, the garden left unsearched', async () => {
    // The quarrel drawn from a library that holds it (OR-10361: a1's town draws the fever now).
    const w = await WorldAssembler.assemble('a1', NodeBundleSource.shared, { library: 'test/fixtures/quarrel/library.json',
      origin: 'wanderer', party: [{ name: 'Wynn', raceId: 'human', classId: 'bard' }] });
    const s = await PlaySession.start(w.path, 'a1', w.source);
    const c = s.campaign;
    Pursuit.follow(c, Undertakings.held(c).find(o => /boundary stones/.test(o.text))!.id);
    for (const to of [/^To the landing/, /^Into the Lucky Phoenix/, /^Out to the inn's back garden/,
      /^To the shrine/]) {
      await Offered.take(s, to);
    }
    expect(ScreenModel.build(c).place.name).toBe('the shrine of Nodens');
    // The garden is still the aim's way; and the priest here, who knows where the stones stood and can be talked round
    // to say it to the merchant's face (the quarrel's other way), is the step at hand (the act an aim waits on is read
    // one act back: AimAdvances.waits, 19 November).
    const g = Narrator.leaf(c, ScreenModel.build(c)).glance!;
    expect(g.following).toContain('travel:quarrel__garden');
    expect(Offered.of(s).primary.filter(o => o.aspects.includes('undertaking')).map(o => o.label))
      .toEqual([expect.stringMatching(/^(To the inn's back garden|Talk to Eogan)$/)]);
  }, 120000);
});
