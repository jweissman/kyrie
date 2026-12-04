import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';
import { SceneModel } from '../../src/presentation/scene';

// Whom an open job names, found (the owner's play, 6 November: the merchant who gives the corn-store's key was one of
// many equal faces, and nothing on the green led to him; M19-86). The aim followed that names a person leads the page
// to where they stand, where the company knows the place, and among those there they are met first. A town's green,
// a road out and the merchant's shop, with others in it (OR-7494: kite had drawn a whole country for it).
const town = `
  Place hythe "Hythe" is settlement.
  Place green "the green" is room within hythe at 1, 0 outdoors.
  Place shop "the general store" is room within hythe at 0, 0 indoors.
  Place road "the road out" is room at 3, 0 outdoors.
  Passage shopdoor "the store's door" is door between green and shop.
  Passage lane "the lane out" is path between green and road.
  Person drover "a drover" at road { Role "a drover". Ancestry human. Peaceable. Pronouns he. }
  Person goodwife "a goodwife" at shop { Role "a customer". Ancestry human. Peaceable. Pronouns she. }
  Person tuck "Tuck" at shop { Role "the merchant". Ancestry human. Peaceable. Pronouns he. }
  Person carter "a carter" at shop { Role "a customer". Ancestry human. Peaceable. Pronouns he. }
  Relation done().
  Objective owed when done() toward tuck "Tell {tuck} at {shop} that the rats are dealt with. Ten coin are yours.".
  Company party "You" of 1 at green.
  Goal false.`;
describe('whom an open job names', () => {
  it('leads from the green toward the merchant, and puts him first where he is', async () => {
    const t = await Tiny.start(town), c = t.campaign;
    // The town known: the store looked into and the road walked, and back on the green.
    await t.play('the general store', 'the green', 'the road out', 'the green');
    const g = Glanced.of(t.session);
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('t__done') }]));
    t.follow('owed');
    const glance = await g.choose(/^wait$/);
    const shop = c.world.one('at', 't__tuck')!;
    // The way the page leads with (Go… opens on it) is toward his shop, not out along the road toward the drover.
    const ways = [...glance.acts.map(a => a.choice), ...glance.ways];
    const led = ways.flatMap(id => g.screen.exits.filter(e => id === e.id || id.startsWith(`${e.id}/`)))[0];
    expect(led?.destination.id).toBe(shop);
    await g.to(shop);
    const first = SceneModel.build(g.screen).subjects.find(x => x.kind === 'person');
    expect([first?.id, first?.stake]).toEqual(['t__tuck', true]);
  });
});
