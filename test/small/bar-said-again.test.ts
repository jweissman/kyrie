import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Wounded } from '../support/wounded';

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
    Change wind "Wind the sluice-wheel round" from fast to turned needing crowbar.
  }
  Item bar "a crowbar" is crowbar at fell.
  Rule drains when state(wheel, turned) and state(water, flooded) { Retract state(water, flooded). Assert state(water, drained). }
  Thing cairn "a cairn" at fell { State rough "A cairn, half down.". State neat "A cairn.". Change build "Build the cairn up" from rough to neat. }
  Objective sought when not been(party, head) "Go down under {lake} to the springs.".
  Company party "You" of 1 at fell.
  Goal been(party, head).`;
describe('a bar on the aim\'s way', () => {
  it('is said again from the green as the gap in the bridge, and is led back to once it is mended, not before', async () => {
    const t = await Tiny.start(town, { horizon: [...horizon], follow: 'day', unread: true });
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
    const t = await Tiny.start(springs, { horizon: [...horizon], follow: 'sought', unread: true });
    // The wheel seen, and nothing to turn it with: no other room of it is still to be seen.
    await t.play('Into Palelake', 'To the pillared hall', 'To the wheel-room', 'To the pillared hall');
    expect(t.glance.continuance?.said).toBe('Black water bars the way, and nothing here opens it yet.');
    await t.play('To the long stair');
    expect(t.glance.continuance?.said).toBe('Black water still bars the way at the pillared hall, and nothing has opened it yet.');
    await t.perform('go(t__way_in,t__fell)');
    const said = 'Black water still bars the way at Palelake, and nothing has opened it yet.';
    expect([t.gold.map(a => a.label), t.glance.continuance?.said]).toEqual([[], said]);
    await t.play('Build the cairn up');
    expect([t.gold.map(a => a.label), t.glance.continuance?.said]).toEqual([[], said]);
    // With what turns it in hand, the water stands there still, and is no bar any more: down to the wheel again.
    const gold: string[] = [];
    await t.perform('take_item(t__bar,t__member_party_1)');
    for (let n = 0; n < 3; n++) {
      gold.push(...t.gold.map(a => a.label));
      await t.perform(t.gold[0]!.for ?? t.gold[0]!.command!);
    }
    expect(gold).toEqual(['Into Palelake', 'To the wheel-room', expect.stringMatching(/sluice-wheel/)]);
    expect(t.gold.map(a => a.label)).toEqual(['To the pillared hall']);
    await t.play('To the pillared hall');
    expect(t.gold.map(a => a.label)).toEqual(['To the spring-head']);
  });
  // The buried portal of Swallet's old road, that a shovel would clear (OR-11723): seen from the town it said so, and
  // stood before, only that nothing there opened it.
  const fall = town.replace('State broken blocking', 'Change dig "Fill it" from broken to mended needing shovel.\n    $&')
    .replace('Role "a pedlar".', '$& Sells shovel for 3 coin from 3.');
  it('says what it wants and who sells it, stood before, where the company has none', async () => {
    const t = await Tiny.start(fall, { horizon: [...horizon], follow: 'day', unread: true });
    await t.play('To the bridge end');
    expect(t.glance.continuance?.said)
      .toBe('The gap in the bridge bars the way: it wants a shovel, and the company has none; Nan, a pedlar, sells a shovel.');
    await t.play('To the Green');
    expect(t.glance.need)
      .toEqual(['The gap in the bridge still bars the way: it wants a shovel, and the company has none; Nan, a pedlar, sells a shovel.']);
  });
  // And with the coin for it, the page leads to whoever sells it, and back with it (OR-11549): it had led to neither.
  it('is led from to whoever sells what it wants, where the company has the coin, and back to with it', async () => {
    const t = (await Tiny.start(fall.replace('  Goal', '  Initially Set quantity(party, gold) to 5.\n  Goal'),
      { horizon: [...horizon] })).follow('day');
    await t.play('To the bridge end');
    expect([t.glance.lead, t.gold.map(a => a.label)])
      .toEqual([{ aim: 't__day', source: 'means', next: ['t__nan'], kinds: ['shovel'],
        bar: { thing: 't__gap', at: 't__end' } }, ['To the Green, for a shovel']]);
    // Whatever else she has to be asked about, and once she has been talked to as before: the thing itself, bought at
    // one press (Served, OR-13283).
    await t.play('To the Green', 'Ask Nan about tin');
    const shovel = 'buy_item(t__nan_shovel_1,t__member_party_1)';
    expect(t.gold.map(a => [a.label, a.command])).toEqual([['Buy a shovel from Nan · 3 coin', shovel]]);
    await t.perform(shovel);
    expect(t.gold.map(a => a.label)).toEqual(['To the bridge end']);
    await t.play('To the bridge end');
    expect(t.gold.map(a => a.label)).toEqual(['Fill it']);
  });
  // To them, and not to someone who might tell where one of the same kind lies hidden (OR-12565: s7's commoner, thirty
  // coin in the purse, had been led for the gate's lamp oil past the store that sells it, across the country to Finnan,
  // for the flask in the burners' hut he would speak of in another matter); to them where there is not the coin.
  const hid = fall.replace('  Topic mend', `  Discovery shed "There is a shovel in the mill's shed." { Found by searching mill. }
  Item spade "Ben's shovel" is shovel at mill hidden until shed.
  Person ben "Ben" at green { Role "a carter". Peaceable. }
  Topic tools with ben "Ask {ben} about his tools" when iron_told(party) once {
    Says "'In the shed,' says {ben}.". On discuss { Assert knows(actor, shed). Assert toldBy(actor, ben, shed). } }
$&`);
  it('is led to whoever sells it before whoever would tell where one lies, where there is the coin', async () => {
    const at = async (coin: number) => {
      const t = (await Tiny.start(hid.replace('  Goal', `  Initially Set quantity(party, gold) to ${coin}.\n  Goal`),
        { horizon: [...horizon] })).follow('day');
      await t.play('To the bridge end');
      return [t.glance.lead?.source, t.glance.lead?.next, t.glance.lead?.kinds];
    };
    expect(await at(5)).toEqual(['means', ['t__nan'], ['shovel']]);
    expect(await at(1)).toEqual(['means', ['t__ben'], undefined]);
  });
  // So from two places off, the aim's step there no more than the way back toward it (Goldford's strongroom, from the
  // town); not to one who will not serve it, once met; and where whoever sells it is out, no further, not round.
  const off = fall.replace('  Goal', '  Initially Set quantity(party, gold) to 5.\n  Goal').replace('toward end', 'toward yard')
    .replace('  Passage path', '  Place lane "the lane" is room within town outdoors.\n  Passage row "the row" is path between lane and green.\n$&')
    .replace('  Topic mend', `  Rule round when tin_told(party) and at(party, end) and at(nan, green) { Retract at(nan, green). Assert at(nan, lane). }
  Topic tick with nan "Ask {nan} for credit" when true once { Says "'Not to you,' says {nan}.". On discuss { Assert refusesService(nan, actor). } }
$&`);
  it('is led from so from anywhere off, to whoever will serve the company, and no further while they are out', async () => {
    const t = await Tiny.start(off, { horizon: [...horizon], follow: 'day' });
    const led = () => [t.glance.lead?.source, ...t.gold.map(a => a.label)];
    await t.play('To the bridge end', 'To the Green', 'To the lane');
    expect(led()).toEqual(['means', 'To the Green, for a shovel']);
    await t.play('To the Green', 'Ask Nan about tin', 'To the bridge end');
    expect(led()).toEqual(['means', 'To the Green, for a shovel']);
    await t.play('To the Green');
    expect([led(), t.glance.need]).toEqual([['means'], [
      'The gap in the bridge still bars the way: it wants a shovel, and the company has none; Nan, a pedlar, sells a shovel.']]);
    await t.play('To the lane', 'Ask Nan for credit');
    expect(led()).toEqual(['toward']);
  });
  // Where nothing it could know of opens it, another aim held that has a step to take is offered, in gold.
  it('gives way to another aim held, where nothing the company knows of opens it', async () => {
    const toll = `Relation tolled(group).
  Objective toll when not tolled(party) toward green "Ask on the green what the bell was rung for.".
  Company party`;
    const t = await Tiny.start(town.replace('Company party', toll), { horizon: [...horizon], follow: 'day', unread: true });
    await t.play('To the bridge end');
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded', witness: 'follow:t__toll',
      said: 'The gap in the bridge bars the way, and nothing here opens it yet. There is other work in hand meanwhile.' });
    t.follow('toll');
    expect(t.gold.map(a => a.label)).toEqual(['To the Green']);
  });
  // An ear laid to it is let go as the company leaves (probing's listened_again), which is no change of the bar: from
  // the portcullis of Blackgate the gold went straight back in, twice, and then the page led nowhere (OR-11708).
  it('stands when what was listened at is gone from, and is not led straight back to', async () => {
    const ear = springs.replace('Thing water "black water" on arch is scenery {', '$& Tries listening.');
    const t = await Tiny.start(ear, { horizon: [...horizon], follow: 'sought', unread: true });
    await t.play('Into Palelake', 'To the pillared hall', 'To the wheel-room', 'To the pillared hall', 'Listen at it');
    await t.play('To the long stair');
    expect([t.gold.map(a => a.label), t.glance.continuance?.said]).toEqual([[],
      'Black water still bars the way at the pillared hall, and nothing has opened it yet.']);
  });
});

// And one that shuts off the rest of a site, wherever in it or before it the company stands.
describe('a bar on the way to the rest of a site', () => {
  const works = `
  Place yard "the yard" is room outdoors.
  Place works "the old workings" is site.
  ${[['mouth', 'the mouth'], ['gallery', 'the gallery'], ['head', 'the stair head'], ['foot', 'the stair foot']]
    .map(([id, name]) => `Place ${id} "${name}" is room within works underground.`).join('\n  ')}
  Passage way_in "the way in" is doorway between yard and mouth.
  Passage arch "the arch" is passage between mouth and gallery.
  Passage crack "the crack" is passage between gallery and head.
  Passage stair "the stair" is stair between head and foot.
  Thing door "a pivot-door" on stair is scenery {
    State shut blocking "A door of stone stands across the stair.". State open "It stands open.".
    Change lever "Lever it round" from shut to open needing crowbar.
  }
  Person nan "Nan" at yard { Role "a pedlar". Peaceable. Sells crowbar for 2 coin from 3. }
  Initially Set quantity(party, gold) to 5.
  Relation ended(group).
  Objective vein when not ended(party) toward works "What is left of {works} is still to be found.".
  Company party "You" of 1 at yard.
  Goal ended(party).`;
  // So from the other rooms of a site, with nothing else of it left to see (OR-12181: s1's ranger, led by the gold from
  // a stair behind a pivot-door out toward a crowbar, and told in the next room that nothing there would further it).
  it('is led from so from the other rooms of its site, once they have all been seen', async () => {
    const t = await Tiny.start(works, { horizon: [...horizon, 'services'], follow: 'vein', unread: true });
    await t.play('Into the old workings', 'To the gallery', 'To the stair head');
    const bar = { thing: 't__door', at: 't__head' };
    for (const to of ['To the gallery', 'To the mouth', 'To the yard']) {
      expect([t.glance.lead?.source, t.glance.lead?.bar, t.gold.map(a => a.label)])
        .toEqual(['means', bar, [expect.stringMatching(/gallery|mouth|yard/)]]);
      await t.play(to);
    }
    expect(t.gold.map(a => a.label)).toEqual(['Buy a crowbar from Nan · 2 coin']);
  });
  const lane = works.replace('nan "Nan" at yard', 'nan "Nan" at lane').replace('toward works', 'toward yard')
    .replace('of 1 at yard', 'of 1 at lane').replace('{works} is still', 'the old workings is still').replace('  Place works', `  Place lane "the lane" is room outdoors.
  Passage row "the row" is path between lane and yard.\n$&`);
  // So from the place its aim names, outside the site and its way in (OR-12564: s7's commoner, led from the rusted gate
  // of Swallet's old road out to the portal it is gone into by, on the way to whoever sells the oil it wants, and told
  // there that nothing that would further the aim could be done), and back in by it once there is what opens it.
  it('is led from so from the way in to its site, where that is what the aim names, and back in to with what opens it', async () => {
    const t = await Tiny.start(lane, { horizon: [...horizon, 'services'], follow: 'vein', unread: true });
    await t.play('To the yard', 'Into the old workings', 'To the gallery', 'To the stair head', 'To the gallery', 'To the mouth',
      'To the yard');
    expect([t.glance.lead?.source, t.glance.lead?.bar, t.gold.map(a => a.label)])
      .toEqual(['means', { thing: 't__door', at: 't__head' }, ['To the lane, for a crowbar']]);
    await t.play('To the lane');
    await t.perform('buy_item(t__nan_crowbar_1,t__member_party_1)');
    const gold: string[] = [];
    for (const step of ['To the yard', 'Into the old workings', 'To the gallery', 'To the stair head', 'Lever it round']) {
      gold.push(...t.gold.map(a => a.label));
      await t.play(step);
    }
    // From the way in, the whole walk to the door at once.
    expect(gold).toEqual(['To the yard', 'Into the old workings', 'To the stair head', 'To the stair head', 'Lever it round']);
    expect(t.gold.map(a => a.label)).toEqual(['To the stair foot']);
  });
  // Not where the aim only waits there for a day: what shuts the way on below is no business of its own.
  it('is not, where what the aim wants there is a day to come', async () => {
    const day = lane.replace('  Relation ended(group).',
      '$&\n  Rule comes when watch(clock) >= 576 and not ended(party) { Assert ended(party). }');
    const t = await Tiny.start(day, { horizon: [...horizon, 'services'], follow: 'vein', unread: true });
    await t.play('To the yard', 'Into the old workings', 'To the gallery', 'To the stair head', 'To the gallery', 'To the mouth',
      'To the yard');
    expect([t.glance.lead?.source, t.gold.map(a => a.label), t.glance.need])
      .toEqual(['here', [], [expect.stringMatching(/^Your aim waits for its day/)]]);
  });
});

// And where what opens the bar is held by more than the company can take, that is said, on every page of the way out;
// and once it is so no more, the place is not finished with, though all that has been done since is to sleep (kite's
// monk: hounds at the wheel, a friend mended in the night, and Palelake led to no more for twenty-four pages of town).
describe('a wheel held by what is beyond the company', () => {
  const held = springs.replace(' needing crowbar', '').replace('under {lake}', 'under {fell}').replace('at fell.\n  Goal', 'at moor.\n  Goal')
    .replace('  Company party', `
  Place moor "the moor" is room outdoors. Passage track "the track" is path between moor and fell.
  Person hounds "the hounds" at niche { Role "hounds". Species wolf. Numbers 2. Temperament territorial. Lair niche. }
  Company party`);
  const warrior = { raceId: 'human', classId: 'warrior' } as const;
  it('is said to be, from the hall, the stair and the door, and is led back to once the company can take them', async () => {
    const t = await Tiny.start(held.replace('party "You" of 1', 'party "You" of 2'), { horizon: [...horizon],
      party: [{ name: 'Tam', ...warrior }, { name: 'Wyn', ...warrior }], follow: 'sought', unread: true });
    await t.play('To the fell');
    Wounded.company(t.campaign, () => 1);
    const said: (string | undefined)[] = [];
    await t.play('Into Palelake', 'To the pillared hall', 'To the wheel-room', 'To the pillared hall');
    for (const step of ['To the long stair', 'Out to', 'To the moor']) {
      said.push(t.glance.continuance?.said);
      await t.play(step);
    }
    expect([...said, t.glance.continuance?.said]).toEqual(Array.from({ length: 4 }, () =>
      expect.stringMatching(/^Your aim waits: The wheel-room: the hounds are there/)));
    expect([t.gold, t.glance.idle]).toEqual([[], ['t__fell']]);
    Wounded.company(t.campaign, c => c.base.maxHp);
    t.look(true);
    // Nor drawn as a place with nothing left in it, which no journey is led to.
    expect([t.gold.map(a => a.label), t.glance.idle ?? []]).toEqual([['To the fell'], []]);
  });
});
