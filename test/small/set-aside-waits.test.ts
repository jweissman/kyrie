import { describe, expect, it } from 'bun:test';
import { SceneTold } from '../../src/frame/scene-told';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';
import { AimSaid } from '../../src/presentation/aim-said';
import { Undertakings } from '../../src/presentation/undertakings';
import { GoldBreach } from '../support/gold-breach';
import { Tiny } from '../support/tiny';

// An aim met while the one set aside for it still waits: the page says which waits, and for what, where nothing is
// followed (OR-13501). The delver brought home, no row was gold for eight pages and none said why
// (impatient-presser-v3-12, P138 to P151).
const barrow = `
  Place yard "the yard" is room outdoors.
  Place barrow "the barrow" is site.
  Place mouth "the barrow's mouth" is room within barrow outdoors.
  Place cell "the cell" is room within barrow indoors.
  Place den "the den" is room within barrow indoors.
  Passage track "the track" is path between yard and mouth.
  Passage stair "the stair" is path between mouth and cell.
  Passage crack "the crack" is path between cell and den.
  Person dead "the restless dead" at den { Role "bones, and awake". Species wolf. Numbers 6. Level 5. Lair den. }
  Relation delved(group). Relation told(group).
  Rule telling when at(party, yard) and been(party, cell) and not told(party) { Assert told(party). }
  Objective delve when not delved(party) toward barrow "Bring the ring up out of {barrow}.".
  Objective tell when not told(party) toward yard "Take word of the dead home to {yard}.".
  Company party "You" of 1 at yard.
  Goal false.`;
describe('an aim set aside, the other met', () => {
  it('is said to wait, and for what, on each page until something is followed', async () => {
    const t = (await Tiny.start(barrow, { horizon: ['needs', 'inhabitants', 'conflict'] })).follow('delve');
    for (const go of ['track,t__mouth', 'stair,t__cell']) { await t.perform(`go(t__${go})`); }
    t.follow('tell');
    const lines = () => SceneTold.wanted(t.glance).filter(l => l.startsWith('An aim you set aside'));
    expect(lines()).toEqual([]);
    for (const go of ['stair,t__mouth', 'track,t__yard']) { await t.perform(`go(t__${go})`); }
    expect(Undertakings.followed(t.campaign)).toBeUndefined();
    expect(lines()).toHaveLength(1);
    expect(lines()[0]).toMatch(/^An aim you set aside waits: Bring the ring up out of the barrow\. /);
    expect(lines()[0]).toMatch(/more hands, or more seasoning, first\.$/);
    // And that is what the page says of the gold's stopping, with the row that would take it up again or without
    // (s4's cleric, her work paid for and a hand's errand before her, was told of her Notes in the engine alone).
    const row = () => t.glance.acts.some(a => a.command?.startsWith('follow:'));
    // Told whole once; then which it is, for as long as nothing is followed.
    await t.perform('wait');
    expect(lines()).toEqual(['An aim you set aside waits: Bring the ring up out of the barrow.']);
    const broken: (string | undefined)[] = [];
    for (let i = 0; i < 9; i++) { await t.perform('wait'); broken.push(GoldBreach.of(t.campaign, t.glance, t.screen)); }
    expect(row()).toBe(false);
    expect(lines()).toHaveLength(1);
    expect(broken.filter(Boolean)).toEqual([]);
    t.follow('delve');
    expect(lines()).toEqual([]);
  });
  // "Resolve to pick the wild thyme", lit and first, took the place of the search for a sister with no word of her
  // (OR-12477; impatient-presser-v3-12, P147 and P153). A row that would is only offered while the aim followed waits.
  it('is named on each row that takes up another, and what is pressed says that it is kept', async () => {
    const more = barrow.replace('  Company party', `  Objective bread when not told(party) toward mill "Fetch bread from {mill}.".
  Place mill "the mill" is room outdoors. Passage lane "the lane" is path between mouth and mill.
  Company party`);
    const t = await Tiny.start(more, { horizon: ['needs', 'inhabitants', 'conflict'] });
    // As the page draws it and as the engine offers it.
    const row = () => {
      const q = MenuTree.question(MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame), { kind: 'place', page: 0 })!;
      const [act, drawn] = [t.glance.acts, q.place!.rows].map(rows => rows.find(a => a.command?.startsWith('follow:')));
      expect(drawn?.note).toBe(act?.note);
      return drawn?.note;
    };
    await t.perform('go(t__track,t__mouth)');
    expect(row()).toBeUndefined();
    t.follow('delve');
    // It has its own step, the way down: no other is offered.
    expect(row()).toBeUndefined();
    await t.perform('go(t__stair,t__cell)');
    expect(row()).toBe('putting off your aim to bring the ring up out of the barrow');
    await t.perform(t.glance.acts.find(a => a.command?.startsWith('follow:'))!.command!);
    expect(t.leaf.exchange!.lines.map(l => l.text).join(' '))
      .toContain('The one before it, to bring the ring up out of the barrow, is kept among your aims.');
  });
  it('is named alone where nothing says for what', () => {
    expect(AimSaid.waitsAside('Find Sarra. She went down.')).toBe('An aim you set aside waits: Find Sarra.');
  });
});
