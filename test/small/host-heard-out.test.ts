import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Whoever the company is talking with is heard out before an aim that leads out of here is put first (OR-11922,
// HeldLead.fold): the host at Porthalen had named Redkeep, two days off, in his second answer, and the row that took it
// up had stood over what he had still to tell of the town's own troubles; whoever keeps to the page's lead had gone,
// and heard none of them. An aim about here is offered at once, as it was.
const fen = (aim: string) => `
  Place region "the Reedlands" is region.
  Place t0 "the near fen" is wilderness within region.
  Place t1 "the fen about Hythe" is wilderness within region.
  Place hythe "Hythe" is settlement within region.
  Place green "the green" is room within hythe outdoors.
  Place taproom "the taproom" is room within hythe indoors.
  Place store "the corn-store" is room within hythe indoors.
  Place keep "Redkeep" is site within region.
  Place gate "the fallen gate" is room within keep outdoors.
  Passage tap_door "the taproom's door" is door between taproom and green.
  Passage store_door "the corn-store's door" is door between store and green.
  Passage green_out "the town's end" is path between green and t1.
  Passage t1_t0 "the fen" is path between t1 and t0.
  Passage t0_gate "the keep's foot" is path between t0 and gate.
  Person kynes "Kynes" at taproom { Role "an innkeeper". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at taproom.
  Relation told(group). Relation gone(group).
  Topic country with kynes "Ask {kynes} about the country round" when true once {
    Says "'There is Redkeep,' says Kynes. 'And there is the corn-store.'". On discuss { Assert told(actor). } }
  Topic rats with kynes "Ask {kynes} about the rats" when told(actor) once { Says "'In the corn-store,' says Kynes.". }
  ${aim}
  Goal false.`;
const chart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {},
  places: { t0: 0, t1: 1, hythe: 1, keep: 0 } };
// The page's rows once the host has told of it, in the order they stand.
const told = async (aim: string) => {
  const t = await Tiny.start(fen(aim), { chart, horizon: ['belongings', 'care'], earned: true, unread: true });
  await t.perform('t__country');
  return { t, rows: () => t.glance.acts.map(a => a.choice) };
};
describe('an aim taken up while somebody is talking', () => {
  it('comes after what they have still to tell, where it leads out of here', async () => {
    const { t, rows } = await told('Objective go_keep when told(party) and not gone(party) toward keep "Go into Redkeep.".');
    const before = rows(), aim = before.indexOf('follow:t__go_keep');
    expect(aim).toBeGreaterThan(0);
    expect(t.glance.acts[0]!.why).toBe('talking');
    // Told all he has, it is the first of them.
    await t.perform('t__rats');
    expect(rows()[0]).toBe('follow:t__go_keep');
  });
  // The host's last tale was of a strongroom drowned under the town, no way to it known: it had been taken up before
  // Redkeep, whose road he had told, and nothing else offered while it was followed (OR-11927, HeldLead.lost).
  it('is one a way is known to, before one to somewhere no way is known to, and in its place where that is followed',
    async () => {
      const { t, rows } = await told(`Entity silt_found: fact "Behind the sacks a silted door goes down.".
        Place under "the drowned stair" is site within region.
        Place strongroom "the drowned strongroom" is room within under indoors.
        Passage silt "the silted door" is door between strongroom and store hidden until silt_found.
        Objective a_tale when told(party) and not gone(party) toward strongroom "Find the drowned strongroom.".
        Objective go_keep when told(party) and not gone(party) toward keep "Go into Redkeep.".`);
      await t.perform('t__rats');
      expect(rows()).toContain('follow:t__go_keep');
      expect(rows()).not.toContain('follow:t__a_tale');
      t.follow('a_tale');
      expect(t.glance.continuance?.said).toMatch(/do not know the way/);
      expect(rows()).toContain('follow:t__go_keep');
    });
  it('is offered at once where it is about here', async () => {
    const { t } = await told('Objective see when told(party) and not gone(party) toward store "Look into the corn-store.".');
    // By the way that is its step (HeldWay).
    expect(t.glance.acts[0]).toMatchObject({ aim: 't__see', choice: 'exit:t__green', takes: true });
  });
});
