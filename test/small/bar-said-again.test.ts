import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// What bars the aim's way, once named, is said again as the bar from wherever its way comes to it, and the gold goes
// back to it only when something has changed of it (OR-11542, DR-429): from the hall under Palelake, black water across
// the arch, the page up the stair had said that Palelake was still to be explored, and led back in from its door; and
// from the green the gold went back to the gap in the Shift Bridge after a tray carried and a ribbon bought.
const horizon = ['inhabitants', 'probing', 'belongings'] as const;
const words = ['tin', 'lead', 'brass', 'iron', 'pewter'];
const town = `
  Place town "Linger" is settlement.
  Place green "the Green" is room within town outdoors.
  Place end "the bridge end" is room within town outdoors.
  Place mill "the mill" is site.
  Place yard "the mill yard" is room within mill outdoors.
  Passage path "the bridge path" is path between green and end.
  Passage bridge "the bridge" is bridge between end and yard.
  Thing gap "the gap in the bridge" on bridge is scenery {
    State broken blocking "Two piers, and the leat running between.".
    State mended "New oak on the old piers.".
  }
  Person nan "Nan" at green { Role "a pedlar". Peaceable. }
  ${words.map(w => `Relation ${w}_told(group).
  Topic ${w} with nan "Ask {nan} about ${w}" when true once { Says "'None,' says {nan}.". On discuss { Assert ${w}_told(actor). } }`)
    .join('\n  ')}
  Topic mend with nan "Ask {nan} to have the bridge mended" when iron_told(party) once {
    Says "'I'll tell the carpenters,' says {nan}.". On discuss { Retract state(gap, broken). Assert state(gap, mended). } }
  Relation worked(group).
  Objective day when not worked(party) toward end "The bridge will be mended.".
  Company party "You" of 1 at green.
  Goal worked(party).`;
const springs = `
  Place fell "the fell" is room outdoors.
  Place lake "Palelake" is site.
  Place stair "the long stair" is room within lake underground.
  Place hall "the pillared hall" is room within lake underground.
  Place niche "the wheel-room" is room within lake underground.
  Place head "the spring-head" is room within lake underground.
  Passage way_in "the square doorway" is doorway between fell and stair.
  Passage foot "the foot of the stair" is steps between stair and hall.
  Passage ledge "the ledge" is passage between hall and niche.
  Passage arch "the low arch" is passage between hall and head.
  Thing water "black water" on arch is scenery {
    State flooded blocking "Black water stands to the springing of the arches.".
    State drained "The arch stands open, streaming.".
  }
  Thing wheel "the sluice-wheel" at niche {
    State fast "A bronze wheel, stiff with age.". State turned "The wheel stands turned.".
    Change wind "Wind the sluice-wheel round" from fast to turned.
  }
  Rule drains when state(wheel, turned) and state(water, flooded) { Retract state(water, flooded). Assert state(water, drained). }
  Thing cairn "a cairn" at fell { State rough "A cairn, half down.". State neat "A cairn.". Change build "Build the cairn up" from rough to neat. }
  Objective sought when not been(party, head) "Go down under {lake} to the springs.".
  Company party "You" of 1 at fell.
  Goal been(party, head).`;
describe('a bar on the aim\'s way', () => {
  it('is said again from the green as the gap in the bridge, and is led back to once it is mended, not before', async () => {
    const t = (await Tiny.start(town, { horizon: [...horizon] })).follow('day');
    await t.play('To the bridge end');
    expect(t.glance.continuance).toMatchObject({ kind: 'frontier', said: 'The gap in the bridge bars the way, and nothing here opens it yet.' });
    await t.play('To the Green');
    for (const word of ['tin', 'lead', 'brass', 'pewter', 'iron']) {
      await t.play(`Ask Nan about ${word}`);
      expect(t.gold.map(a => a.label)).toEqual([]);
      expect(t.glance.need).toEqual(['The gap in the bridge still bars the way, and nothing has opened it yet.']);
    }
    await t.play('Ask Nan to have the bridge mended');
    expect(t.gold.map(a => a.label)).toEqual(['To the bridge end']);
  });
  it('is said again up the stair and at the door as the water in the hall, and led back to once it has run down', async () => {
    const t = (await Tiny.start(springs, { horizon: [...horizon] })).follow('sought');
    // The wheel seen and left as it was: no other room of it is still to be seen.
    await t.play('Into Palelake', 'To the pillared hall', 'To the wheel-room', 'To the pillared hall');
    expect(t.glance.continuance?.said).toBe('Black water bars the way, and nothing here opens it yet.');
    await t.play('To the long stair');
    expect(t.glance.continuance?.said).toBe('Black water still bars the way at the pillared hall, and nothing has opened it yet.');
    await t.perform('go(t__way_in,t__fell)');
    const said = 'Black water still bars the way at Palelake, and nothing has opened it yet.';
    expect([t.gold.map(a => a.label), t.glance.continuance?.said]).toEqual([[], said]);
    await t.play('Build the cairn up');
    expect([t.gold.map(a => a.label), t.glance.continuance?.said]).toEqual([[], said]);
    await t.play('Into Palelake', 'To the pillared hall', 'To the wheel-room', 'Wind the sluice-wheel round');
    expect(t.gold.map(a => a.label)).toEqual(['To the pillared hall']);
    await t.play('To the pillared hall');
    expect(t.gold.map(a => a.label)).toEqual(['To the spring-head']);
  });
  // An ear laid to it is let go as the company leaves (probing's listened_again), which is no change of the bar: from
  // the portcullis of Blackgate the gold went straight back in, twice, and then the page led nowhere (OR-11708).
  it('stands when what was listened at is gone from, and is not led straight back to', async () => {
    const ear = springs.replace('Thing water "black water" on arch is scenery {', '$& Tries listening.');
    const t = (await Tiny.start(ear, { horizon: [...horizon] })).follow('sought');
    await t.play('Into Palelake', 'To the pillared hall', 'To the wheel-room', 'To the pillared hall', 'Listen at it');
    await t.play('To the long stair');
    expect([t.gold.map(a => a.label), t.glance.continuance?.said]).toEqual([[],
      'Black water still bars the way at the pillared hall, and nothing has opened it yet.']);
  });
});
