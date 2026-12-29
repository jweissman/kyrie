import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Pursuit } from '../../src/session/pursuit';
import { MenuModel } from '../../src/frame/menu-model';

// Under a town, gone through, the way up is led, marked, by a way the company can take (OR-411). On thorn's
// gold-follower, the dead laid and the priest to be told, the way toward the churchyard had gone by the crypt's stair
// up, barred and dark; the page led into the crypt, to listen at the stair, and back, nine times, and with the
// vault's keeper beyond the company, the ways toward the vault to and fro, plain: fifteen turns of eighty with nothing
// marked (the quantity gate's measure 5, 26% against a ceiling of 25). The same in miniature: a green and a churchyard
// above, the workings under them, the crypt's stair up to the churchyard locked, and the way back up by the adit.
const town = `
  Place vale "the vale" is region.
  Place mere "Mere" is settlement within vale.
  Place green "the green" is room within mere outdoors.
  Place yard "the churchyard" is room within mere outdoors.
  Place shrine "the shrine" is room within mere indoors.
  Place adit "the adit" is room within mere underground 1 down.
  Place hall "the bone hall" is room within mere underground 1 down.
  Place crypt "the crypt" is room within mere underground 1 down.
  Passage lane "the lane" is path between green and yard.
  Passage porch "the porch" is door between yard and shrine.
  Passage mouth "the adit mouth" is stair between green and adit.
  Passage cut "the cut" is passage between adit and hall.
  Passage arch "the arch" is arch between hall and crypt.
  Passage stair "the stone stair" is stair between yard and crypt.
  Thing lock "the lock of the stone door" on stair {
    State locked blocking "".
    State open "The stone door stands unlocked.".
  }
  Initially Assert state(lock, locked).
  Person priest "the priest" at shrine { Role "the priest". }
  Relation told(group).
  Company party "You" of 1 at green.
  Objective tell when not told(party) toward priest "Tell the priest the dead are laid.".
  Initially Assert unlit(crypt).
  Goal false.`;

describe('under a town, gone through', () => {
  it('leads up by the way open, marked, never into the crypt to listen at a barred stair', async () => {
    const t = await Tiny.start(town, { horizon: ['conflict', 'probing', 'services'], party: [{ name: 'Thora', raceId: 'dwarf', classId: 'warrior' }] });
    await t.perform('light_item(t__party_1__torch)');
    for (const way of ['go(t__mouth,t__adit)', 'go(t__cut,t__hall)', 'go(t__arch,t__crypt)', 'go(t__arch,t__hall)']) {
      await t.perform(way);
    }
    Pursuit.follow(t.campaign, 't__tell');
    t.look();
    // The page's own row of the walk says what the engine's offer, the terminal and the compass say of it (OR-13483).
    const out = t.glance.acts[0]!;
    expect(MenuModel.around(t.screen).find(c => c.id === out.choice)?.label).toBe(out.label);
    const walked: string[] = [];
    for (let step = 0; step < 6 && t.where() !== 't__green'; step++) {
      const way = t.glance.acts[0];
      expect([t.where(), way?.aspects.length]).toEqual([t.where(), expect.any(Number)]);
      expect([t.where(), way!.aspects.length > 0]).toEqual([t.where(), true]);
      walked.push(way!.label);
      await t.perform(way!.command!);
    }
    // One walk since the ground known under a town is gone over whole (OR-13449): it was two presses, by the adit.
    expect([t.where(), walked]).toEqual(['t__green', ['Out to the green']]);
  });
  // Of the wanderer's four in the crypt, half were the last room and the one before it, nothing to do in either, and the
  // way out was past the four (the repetition census, 29 December; OR-13487).
  it('keeps the four for what is new and the way out: a room gone through is one of the rest', async () => {
    const t = await Tiny.start(town, { horizon: ['conflict', 'probing', 'services'], party: [{ name: 'Thora', raceId: 'dwarf', classId: 'warrior' }] });
    await t.perform('light_item(t__party_1__torch)');
    const four = () => t.glance.offer!.primary.slice(1).map(o => o.label), rest = () => t.glance.offer!.rest.map(o => o.label);
    await t.perform('go(t__mouth,t__adit)');
    await t.perform('go(t__cut,t__hall)');
    expect(four()).toEqual(['To the crypt', 'Out to the green']);
    expect(rest()).toContain('To the adit');
    await t.perform('go(t__arch,t__crypt)');
    await t.perform('go(t__arch,t__hall)');
    expect(four()).toEqual(['Out to the green']);
    expect(rest()).toEqual(expect.arrayContaining(['To the adit', 'To the crypt']));
  });
});
