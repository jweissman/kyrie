import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ScreenModel } from '../../src/ui/screen-model';
import { Marks } from '../../src/presentation/marks';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';
import { DeepSites } from '../../src/world/deep/deep-sites';
import { KyrTemplates } from '../../src/world/kyr-template';

// What may find the company while an act takes its time, said on its row (OR-1857; cold round D4: "Lever the small
// stones out of the wall, one by one" took the best part of an hour in the hall of the bones, and the banshees of the
// long gallery came on the company at its end, the row having said nothing). Read from the module's own rules: each
// that brings a band to wherever the company is on a die of its own each watch (as DeepSites writes the savage and the
// territorial of a level going about it), never from a flag on the act. The hour is said; a moment's look is not; and
// once those who go about are dead, nothing is.
const about = (band: string) => KyrTemplates.group(DeepSites.template, 'wanders', { id: band, level: 'halls',
  says: `"Something is coming along the passage toward you: ${band}."` }, 'who goes about').join('\n');
const goes = (band: string, room: string) => `${about(band)}
  Initially Assert deepLevelOf(${room}, halls).`;
const world = (bands: string) => `
  Place mound "the mound" is site.
  Place halls "the long halls" is level within mound.
  Place bones "the hall of the bones" is room within halls underground.
  Place gallery "the long gallery" is room within halls underground.
  Place well "the well" is room within halls underground.
  Passage arch "the arch" is passage between bones and gallery.
  Passage steps "the steps" is passage between gallery and well.
  Relation deepLevelOf(place, place).
  Initially Assert deepLevelOf(bones, halls).
  Person banshees "the banshees" at gallery { Role "the restless dead". Species zombie. Numbers 3. Level 1. Temperament savage. Lair gallery. }
  Person hounds "the bone hounds" at well { Role "the hounds". Species zombie. Numbers 2. Level 1. Temperament savage. Lair well. }
  ${bands}
  Action lever(actor: group, site: place) "Lever the small stones out of the wall, one by one" {
    Requires able(actor) and at(actor, site) and at(actor, bones).
    Time 6.
    Result "Every stone that comes out rings on the floor.".
  }
  Action peer(actor: group, site: place) "Peer at the small stones" {
    Requires able(actor) and at(actor, site) and at(actor, bones).
    Time 1.
    Result "They are laid dry.".
  }
  Company party "You" of 1 at bones.
  Goal false.`;
const party = [{ name: 'Odile', raceId: 'human', classId: 'warrior' }];
const start = (kyr: string) => Tiny.start(kyr, { horizon: ['inhabitants', 'canon'], party });
const act = (t: Tiny, label: RegExp) => ScreenModel.build(t.campaign).camp.find(a => label.test(a.label));
const lever = /^Lever the small stones/, peer = /^Peer at/;

describe('what may find the company while it works', () => {
  it('says those who go about the level may find it in the hour an act takes, and is not barred', async () => {
    const t = await start(world(goes('banshees', 'gallery') + goes('hounds', 'well')));
    const row = act(t, lever)!;
    expect(row.roused).toBe('Those who go about the long halls may find you here in an hour.');
    expect(row.about).toContain(row.roused);
    expect(row.disabled).toBeUndefined();
    expect(act(t, peer)?.roused).toBeUndefined();
    const screen = ScreenModel.build(t.campaign);
    const flat = (cs: Choice[]): Choice[] => cs.flatMap(c => [c, ...flat(c.children ?? [])]);
    const marks = Marks.on(screen, ChoiceList.explore(screen)).flatMap(s => flat(s.choices))
      .filter(c => lever.test(c.label)).flatMap(c => c.marks ?? []);
    expect(marks).toContainEqual({ kind: 'roused', said: row.roused! });
  });
  // Two hours given to a friend in the deep had said nothing of it (OR-13413).
  it('says it of what is done with somebody too', async () => {
    const t = await start(world(`${goes('banshees', 'gallery')}${goes('hounds', 'well')}
      Person hob "Hob" at bones { Role "a farmer's son". Peaceable. }
      Action sit(actor: group, friend: group, site: place) "Sit with {friend} by the wall" {
        Requires able(actor) and at(actor, site) and at(friend, site) and talks(friend) and distinct(actor, friend).
        Time 6.
        Result "Nobody says anything for an hour.".
      }`));
    const row = ScreenModel.build(t.campaign).people.flatMap(p => p.acts).find(a => /^Sit with/.test(a.label));
    expect(row?.roused).toBe('Those who go about the long halls may find you here in an hour.');
  });
  it('says nothing where no rule brings anyone, nor off the level those who go about keep to', async () => {
    expect(act(await start(world('')), lever)?.roused).toBeUndefined();
    const off = world(goes('banshees', 'gallery') + goes('hounds', 'well'))
      .replace('Initially Assert deepLevelOf(bones, halls).', 'Initially Assert deepLevelOf(bones, mound).');
    expect(act(await start(off), lever)?.roused).toBeUndefined();
  });
});

// s0's warrior and her friend, told of a hard fight they would likely win at the foot of the stair, beat it and were
// killed there by the mourners' wraiths, who had come in from their own hall as the company did (OR-13074).
describe('who goes about a level', () => {
  const come = async (own = '') => {
    const t = await start(world(`${about('hounds').replace('<= 5', '<= 100')} Initially Assert deepLevelOf(well, halls). ${own}`).replace('of 1 at bones', 'of 1 at mouth')
      .replace('  Passage arch', '  Place mouth "the mouth" is room within mound underground.\n'
        + '  Passage stair "the stair" is stair between mouth and bones.\n  Passage arch'));
    await t.perform('go(t__stair,t__bones)');
    return t.world.one('at', 't__hounds');
  };
  it('comes to a company in an empty room, and into none whose own dwellers stand in it', async () => {
    const dead = 'Person dead "the restless dead" at bones { Role "the dead". Species zombie. Numbers 1. Level 1. Temperament wary. Lair bones. }';
    expect(await come()).toBe('t__bones');
    expect(await come(dead)).toBe('t__well');
    expect(await come(dead.replace('at bones', 'at gallery'))).toBe('t__bones');
  });
});
