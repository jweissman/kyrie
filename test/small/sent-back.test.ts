import { describe, expect, it } from 'bun:test';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionAsked } from '../../src/frame/question-asked';
import { Tactics } from '../../src/tactics';
import type { Battle } from '../../src/battle';
import { Played } from '../support/played';
import { TallyTown } from '../support/tally-town';
import { Tiny } from '../support/tiny';
import { KyrTemplates } from '../../src/world/kyr-template';
import { TownReturn } from '../../src/world/town-return';

// A company sent back by a band that stands yet (OR-12304; conflict.kyr's sentBack, bonds.kyr's sent_home).
// The careful player had gone down to the halls, been told that the band at the stair's foot could end it, and come
// home with nobody fought, to a town that said nothing; and had set out again as before, to the same band: four times
// running on s2, by the cantors.
const town = `
  Place ley "Ley" is settlement. Place inn "the inn" is room within ley.
  Place green "the green" is room within ley outdoors. Place shrine "the shrine" is room within ley.
  Place howe "the howe" is site.
  Place mouth "the mouth" is room within howe. Place hall "the hall" is room within howe.
  Place well "the well" is room within howe.
  Passage inn_door "the inn door" is door between inn and green.
  Passage shrine_door "the shrine door" is door between shrine and green.
  Passage howe_way "the howe road" is path between green and mouth taking 30 minutes.
  Passage hall_way "the low way" is passage between mouth and hall.
  Passage well_way "the well way" is passage between hall and well.
  Passage out_way "the drain" is passage between well and mouth.
  Initially Assert peril(howe).
  Person elara "Elara" at inn { Role "a keeper". Peaceable. Pronouns she. }
  Person hadrian "Hadrian" at shrine { Role "a priest". Peaceable. Pronouns he. }
  Initially Assert hearsTalk(elara, ley, inn_talk). Initially Assert hearsTalk(hadrian, ley, shrine_talk).
  Company party "You" of 1 at green.
  Goal false.`;
const hounds = (temper: string, level = 3) => `Person hounds "the hounds" at hall { Role "hounds". Species dog.
  Numbers 2. Level ${level}. Temperament ${temper}. }`;
// The howe told of already, so that the band is the first of it the inn has to say.
const told = 'Initially Assert outingNamed(party, howe). Initially Assert heardOuting(elara, howe).';
const said = 'sent you back';
class SentBack {
  static start(band: string, level = 1, known = true): Promise<Tiny> {
    return Tiny.start(`${town}\n${band}\n${known ? told : ''}`, { horizon: ['bonds', 'conflict', 'inhabitants'], seed: 'sent',
      party: [{ name: 'Hild', raceId: 'human', classId: 'warrior', level } as never] });
  }
  static home(t: Tiny): Promise<Tiny> { return t.play('To the green', 'To the inn'); }
  static holds(t: Tiny, name: string): boolean {
    return t.world.test({ kind: 'call', name, args: ['party', 't__hounds'] });
  }
  static async first(t: Tiny, who: string): Promise<string | undefined> {
    await t.play(`Talk to ${who}`);
    return QuestionAsked.settle(t.session, MenuTree.framed({ screen: t.screen, leaf: t.leaf })).talk?.rows[0]?.label;
  }
}

describe('a company sent back', () => {
  it('is told so at the inn it comes home to, once, with how that band is gone in on', async () => {
    const t = await SentBack.start(hounds('territorial'));
    await t.play('To the mouth', 'To the hall');
    await t.play('To the mouth');
    expect([SentBack.holds(t, 'sentBack'), SentBack.holds(t, 'forewarned')]).toEqual([true, false]);
    await SentBack.home(t);
    expect(t.journey.latest).toContain("'So the hounds sent you back,' says Elara.");
    expect([SentBack.holds(t, 'sentBack'), SentBack.holds(t, 'forewarned')]).toEqual([false, true]);
    await t.play('To the green', 'To the inn');
    expect(t.journey.latest).not.toContain(said);
    // And it is theirs to tell of elsewhere, the first thing there is to say there.
    await t.play('To the green', 'To the shrine');
    expect(await SentBack.first(t, 'Hadrian')).toBe('Tell Hadrian of the hounds');
  });
  it('is asked of the site it has been in once told so, and never of that band as of a place it went to', async () => {
    const t = await SentBack.start(hounds('territorial'), 1, false);
    await t.play('To the mouth', 'To the hall', 'To the mouth');
    await SentBack.home(t);
    expect(t.journey.latest).toContain("'You have been to the howe, by your boots,' says Elara. 'Well?'");
    expect(t.journey.latest).not.toContain(said);
    await t.play('To the green', 'To the inn');
    expect(t.journey.latest).toContain("'So the hounds sent you back,' says Elara.");
    await t.play('To the green', 'To the inn');
    expect(t.journey.latest).not.toContain('by your boots');
  });
  it('is offered the Company\'s old hand for half her hire, sent back by the same band again', async () => {
    const t = await TallyTown.pendles(['Initially Assert sentBack(party, oak_ghouls).',
      'Initially Assert sentHome(party, oak_ghouls).']);
    await t.play('Wait a while');
    expect(TallyTown.told(t)).toContain("'So it was the ghouls again,' says Finnan. 'Take Old Pendle down with you. "
      + "The Company pays half, and you pay 150 coin.'");
    await t.play('Ask Old Pendle whether she would go down with you');
    expect(t.journey.latest).toContain('I go down again for 150 coin');
    const purse = TallyTown.n(t, 'quantity', 'party', 'gold');
    await t.play('Ask Old Pendle to join');
    expect([purse - TallyTown.n(t, 'quantity', 'party', 'gold'), TallyTown.holds(t, 'sentBack', 'party', 't__oak_ghouls')])
      .toEqual([150, false]);
  });
  it('is told in other words of the next band to send it back', async () => {
    const t = await SentBack.start(`${hounds('territorial')}
      Person owls "the owls" at well { Role "owls". Species dog. Numbers 2. Level 3. Temperament territorial. }`);
    await t.play('To the mouth', 'To the hall', 'To the mouth');
    await SentBack.home(t);
    expect(t.journey.latest).toContain(said);
    await t.play('To the green', 'To the mouth', 'To the well', 'To the mouth');
    await SentBack.home(t);
    expect(t.journey.latest).toContain("'And now the owls,' says Elara. 'Weapons out, and strike first.'");
    expect(t.journey.latest).not.toContain(said);
  });
  it('is not one that went on past them', async () => {
    const t = await SentBack.start(hounds('territorial'));
    await t.play('To the mouth', 'To the hall', 'To the well', 'To the mouth');
    expect(SentBack.holds(t, 'sentBack')).toBe(false);
    await SentBack.home(t);
    expect(t.journey.latest).not.toContain(said);
  });
  // What is drawn out of its room (inhabitants.kyr's draw_out) warns the company off where it stands waiting for it,
  // and the way out from there is seldom the way it came in last (OR-13002): tazegoze's company, up from a side recess,
  // drew the robbers' captain out from the way down, left him there, and came home to a town with no word of him.
  it('is one that drew a band out and left it standing, by whichever way it went', async () => {
    const t = await SentBack.start(`${hounds('territorial')} Initially Assert drawable(hounds).
      Initially Assert lair(hounds, hall). Place cell "the cell" is room within howe. Passage cell_way "the cell way" is passage between cell and mouth.`);
    await t.play('To the mouth', 'To the cell', 'To the mouth', 'To the hall — draw out what is in there');
    expect(t.where('t__hounds')).toBe('t__mouth');
    await SentBack.home(t);
    expect(t.journey.latest).toContain("'So the hounds sent you back,' says Elara.");
    expect(SentBack.holds(t, 'forewarned')).toBe(true);
  });
  // tazegoze's thief heard whoever held the way down, kept out of there, and came home twice to nobody who said so
  // (OR-13004; data/generation/town/notice.kyrt's returnholder).
  it('is one that came as near as the room beside whoever holds the way down, and no nearer', async () => {
    const holder = KyrTemplates.group(TownReturn.template, 'returnholder', { t: 'ley', b: 'hounds', fromroom: 'hall' }, 'spec');
    const held = [...holder, 'Measure ley_deepest(group). Initially Set ley_deepest(party) to 1. Relation deepLevelOf(place, place).',
      'Initially Assert deepLevelOf(mouth, howe). Initially Assert deepLevelOf(hall, howe). Initially Assert barsFrom(hounds, hall).'];
    const t = await SentBack.start(`${hounds('territorial')}\n${held.join('\n')}`);
    await t.play('To the mouth');
    await SentBack.home(t);
    expect(t.journey.latest).toContain("'So the hounds sent you back,' says Elara.");
    expect(SentBack.holds(t, 'forewarned')).toBe(true);
    // Told once for each time it has been down: not again for going out into the green.
    await t.play('To the green', 'To the inn');
    expect([t.journey.latest.includes(said), SentBack.holds(t, 'sentBack')]).toEqual([false, false]);
    await t.play('To the green', 'To the mouth');
    await SentBack.home(t);
    expect(SentBack.holds(t, 'sentBack')).toBe(true);
  });
  it('is one that ran from its fight', async () => {
    const t = await SentBack.start(hounds('savage'));
    await t.play('To the mouth');
    const run = (b: Battle) => Promise.resolve(b.legalCommands().find(x => x.ability === 'flee')
      ?? Tactics.choose(b.state, b.legalCommands()));
    await Played.leg(t.session, 'go(t__hall_way,t__hall)', run);
    expect(SentBack.holds(t, 'sentBack')).toBe(true);
    await SentBack.home(t);
    expect(t.journey.latest).toContain("'So the hounds sent you back,' says Elara.");
  });
  it('is asked after them once it has put them down', async () => {
    const t = await SentBack.start(hounds('territorial', 1), 8);
    await t.play('To the mouth', 'To the hall', 'To the mouth');
    await SentBack.home(t);
    expect(t.journey.latest).toContain(said);
    await t.play('To the green', 'To the mouth', 'To the hall');
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    await t.play('To the mouth');
    await SentBack.home(t);
    expect(t.journey.latest).toContain("'So the hounds let you by,' says Elara. 'Well?'");
    await t.play('Talk to Elara', 'Tell Elara of the hounds');
    expect(t.journey.latest).toContain('goes quiet to hear of the hounds');
  });
});
