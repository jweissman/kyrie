import { describe, expect, it } from 'bun:test';
import { SnareRound } from '../../src/presentation/snare-round';
import { Tiny } from '../support/tiny';

// A snare on the way on is seen to only where nothing would fall on whoever stays to do it (OR-8125): a mage of s4 and
// her friend, come down to a shaft's bottom where the ghouls of the next room had come too, were led to push the switch
// in with a pole, and the ghouls fell on them; the way back up stood second. Beside a band that lets whoever stays be,
// however its fight would go, the snare is still the step (the goblins of talirawe's adit).
type Temper = 'savage' | 'wary';
const works = (beset?: Temper) => `
  Place moor "the moor" is room outdoors.
  Place works "the workings" is site.
  Place mouth "the mouth" is room within works outdoors.
  Place shaft "the shaft bottom" is room within works indoors.
  Place hall "the hall" is room within works indoors.
  Place den "the den" is room within works indoors.
  Passage track "the track" is path between moor and mouth.
  Passage way_in "the way in" is path between mouth and shaft.
  Passage run "the run" is path between shaft and hall.
  Hazard blade "A scything blade" means "Deal (3d6) physical damage to ally unless dexterity save against (12).".
  Thing switch "the hidden switch" on run is scenery {
    State set dangerous "A boss is set in the wall where a hand would find it.".
    State sprung "The switch has gone off, on nothing.".
    Hurts with blade when set then sprung.
    Change push "Push the switch in with the pole's end, standing clear" from set to sprung.
  }
  Initially Assert state(switch, set).
  ${beset ? `Person ogre "the ogre" at den { Role "an ogre". Species ogre. Level 6. Temperament ${beset}. }
  Initially Assert drawable(ogre).` : ''}
  Thing jar "the jar of day" at hall { State kept "A jar stands sealed.". }
  Relation brought(entity).
  Objective find when not brought(jar) toward jar "Find the jar of day, down in {works}.".
  Company party "You" of 1 at mouth.
  Goal false.`;
const party = [{ name: 'Alma', raceId: 'human' as const, classId: 'warrior' as const }];
const come = async (beset?: Temper): Promise<Tiny> => {
  const t = await Tiny.start(works(beset), { party, horizon: ['conflict', 'probing', 'inhabitants'], follow: 'find', unread: true });
  await t.perform('go(t__way_in,t__shaft)');
  return beset ? out(t, 't__shaft') : t.look();
};
// The ogre come out to where the company stands.
const out = (t: Tiny, place: string): Tiny => {
  t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: { kind: 'call', name: 'at', args: ['t__ogre', place] } }]));
  t.campaign.refreshProjection();
  return t.look();
};
// Out of doors, the aim's place in the next hex, and the same ogre out on the green.
const land = `
  Place region "the Reedlands" is region.
  Place t0 "the near fen" is wilderness within region.
  Place t1 "the far fen" is wilderness within region.
  Place green "the green" is room within t0 outdoors.
  Place inn "the inn" is room within t0 indoors.
  Place bank "the far bank" is room within t1 outdoors.
  Passage door "the inn door" is door between green and inn.
  Passage causeway "the causeway" is road between green and bank taking 60 minutes.
  Place den "the den" is room within t0 indoors.
  Passage hole "the hole" is passage between den and inn.
  Person ogre "the ogre" at den { Role "an ogre". Species ogre. Level 6. Temperament savage. }
  Objective find when not been(party, bank) toward bank "Go over to the far bank.".
  Company party "You" of 1 at inn.
  Goal false.`;
const fen = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {}, places: { t0: 0, t1: 1 } };
const led = (t: Tiny) => t.glance.acts.map(a => `${a.why} ${a.label}`);

describe('a snare on the way on', () => {
  it('is seen to, in gold, where nothing else stands by', async () => {
    const t = await come();
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/switch/)]);
  });
  it('is left be with a band there that would fall on whoever stays: the way back leads', async () => {
    const t = await come('savage');
    expect(led(t)[0]).toMatch(/^retreat .*mouth/);
    expect(t.gold).toEqual([]);
  });
  it('is seen to beside a wary band, which falls on nobody who stays', async () => {
    const t = await come('wary');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/switch/)]);
  });
  // One that would fell whoever went first, so that no crossing of it is offered, is known by its way's own hazard: in
  // the hall of the bones, ten presses of a cleric's had led nowhere beside such a flag (OR-11773).
  it('is known by its way, where no crossing is offered', async () => {
    const t = await come(), { exits } = t.screen, on = exits.find(e => e.hazard)!;
    const push = { choice: 'push', command: 'push(switch)', does: 'change_thing', kind: 'act' as const, label: 'Push the switch in',
      exit: on.id, marks: [], whys: [], order: 0 }, to = new Map(exits.map(e => [e.id, e]));
    const safe = (marks: { kind: string }[]) => SnareRound.safe({ eligible: [push], cands: [push,
      ...marks.length ? [{ ...push, choice: 'go', does: 'risk', marks: marks as never }] : []] }, { to, grave: [] })?.choice;
    expect([safe([]), safe([{ kind: 'trap' }]), safe([{ kind: 'trap' }, { kind: 'fight' }])]).toEqual(['push', 'push', undefined]);
  });
  // A way over to another hex is gone by, though the map takes the company over it and its row names no act: taken for
  // a look at a snare, every such way off a town's green had been held back while the risen dead stood there, and the
  // page led into the inn for a bed and out of it again for the aim, thirteen times over (OR-11689).
  it('holds back no way to another hex while such a band stands by', async () => {
    const t = (await Tiny.start(land, { party, horizon: ['conflict', 'probing', 'inhabitants'], chart: fen, earned: true }))
      .follow('find');
    expect(t.gold.map(a => a.exit)).toEqual(['exit:t__green']);
    await t.perform('go(t__door,t__green)');
    expect(out(t, 't__green').gold.map(a => a.command)).toEqual(['travel:t__bank']);
  });
});
