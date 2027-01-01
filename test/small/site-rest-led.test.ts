import { describe, expect, it } from 'bun:test';
import { Pursuit } from '../../src/session/pursuit';
import { Tiny } from '../support/tiny';

// Where the rest of a site is gone to, led as one walk (SiteRest.way and AimStride, OR-11318): for a place in it
// no way known goes to, and round a known way that is shut. For the bottom of s0's barrow the forecourt had led
// nothing, two rooms past the long passage unseen, and a company went in and out of it three times (OR-11175).
const works = `
  Place yard "the yard" is room outdoors.
  Place works "the old workings" is site.
  Place stair "the stair foot" is room within works underground.
  Place hall "the hall" is room within works underground.
  Place store "the store" is room within works underground.
  Place cell "the cell" is room within works underground.
  Place nook "the nook" is room within works underground.
  Place pit "the pit" is room within works underground.
  Passage steps "the steps" is stair between yard and stair.
  Passage gallery "the gallery" is path between stair and hall.
  Passage arch "the arch" is path between hall and store.
  Passage door "the low door" is doorway between store and cell.
  Passage crack "the crack" is path between hall and nook.
  Passage drop "the drop" is path between nook and pit.
  Objective bottom when not been(party, pit) toward pit "Find the bottom of the old workings.".
  Company party "You" of 1 at yard.
  Goal at(party, pit).`;
const down = ['steps,t__stair', 'gallery,t__hall', 'arch,t__store', 'door,t__cell'];
const led = async (world: string) => {
  const t = await Tiny.start(world, { horizon: ['inhabitants', 'probing', 'belongings'], unread: true });
  await t.through(...down.map(s => `go(t__${s})`));
  return t.follow('bottom');
};
describe('the rest of a site', () => {
  it('is led to in one walk where what the aim waits on is by no way known', async () => {
    const t = await led(works);
    expect(t.gold.map(a => [a.command, a.label])).toEqual([['travel:t__hall', 'To the hall']]);
    await t.perform(t.gold[0]!.command!);
    expect([t.where(), t.gold.map(a => a.exit)]).toEqual(['t__hall', ['exit:t__nook']]);
  });
  it('is led to round a shorter way that is shut, in the same one walk', async () => {
    const flue = '  Passage flue "the flue" is path between cell and hall opening when at(party, nook) "Stones have come down in the flue.".\n';
    const t = await led(works.replace('  Objective bottom', `${flue}  Objective bottom`));
    expect(t.gold.map(a => [a.command, a.label])).toEqual([['travel:t__hall', 'To the hall']]);
  });
  // The nearest of it down a drop the page leads nobody down: at the head of the ore pass, a dead end but for it,
  // nothing was gold for three presses, and the rest of the old workings the other way (OR-11778, s4's cleric).
  it('is led to the other way from a dead end but for a drop there is no coming back by', async () => {
    const t = await led(works.replace('  Passage drop "the drop" is path between nook and pit.',
      '  Passage drop "the ore pass" is shaft between cell and pit one way. Relation rung(group).')
      .replace('been(party, pit) toward pit', 'rung(party) toward works'));
    expect(t.gold.map(a => [a.command, a.label])).toEqual([['travel:t__hall', 'To the hall']]);
  });
  // Every other room of it seen, that drop is no way on: a thief was led to the head of a pipe for "Not yet seen: the
  // pipe gallery", where no row led down it, and out again, till the page led nowhere (OR-12380, fowigono's thief).
  it('is never led back to the head of a drop there is no coming back by', async () => {
    const t = await led(works.replace('  Passage drop "the drop" is path between nook and pit.',
      '  Passage drop "the great pipe" is shaft between nook and pit one way. Relation rung(group).')
      .replace('been(party, pit) toward pit', 'rung(party) toward works'));
    for (const s of ['door,t__store', 'arch,t__hall', 'crack,t__nook', 'crack,t__hall', 'arch,t__store']) {
      await t.perform(`go(t__${s})`);
    }
    expect([t.where(), t.gold.map(a => a.label)]).toEqual(['t__store', []]);
    expect(t.glance.continuance?.said).not.toMatch(/Not yet seen|everywhere/);
  });
  // A lock whose twelve rods are rung by names nobody has told the company is no way to the rest of a site (OR-12554):
  // in Tamaun the nearest room not yet seen was past one, and s4's mage went to it and back for forty presses, by every
  // room about it, the vault the aim was in standing open beyond the stair she had come down by.
  const rods = `
  Place yard "the yard" is room outdoors.
  Place halls "the old halls" is site.
  ${[['ring', 'the ring'], ['stair', 'the stair foot'], ['gallery', 'the gallery'], ['lobby', 'the lobby'],
    ['archive', 'the archive'], ['vault', 'the vault']]
    .map(([id, name]) => `Place ${id} "${name}" is room within halls underground.`).join('\n  ')}
  Passage way_in "the way in" is doorway between yard and ring.
  Passage vault_door "the vault door" is doorway between ring and vault.
  Passage steps "the steps" is path between ring and stair.
  Passage arch "the arch" is path between stair and gallery.
  Passage crack "the crack" is path between gallery and lobby.
  Passage bronze "the bronze door" is doorway between lobby and archive.
  Discovery names "The twelve names, in their order.".
  Thing lock "the sounding lock" on bronze {
    State shut blocking "Twelve rods stand in the frame.". State open "It stands open.".
    Change ring_names "Ring the names in their order" from shut to open after learning names.
  }
  Relation found(group).
  Objective bring when not found(party) toward halls "Bring him up out of {halls}.".
  Company party "You" of 1 at yard.
  Goal found(party).`;
  const at = async (steps: string[], kyr = rods) => {
    const t = await Tiny.start(kyr, { horizon: ['inhabitants', 'probing', 'belongings'], follow: 'bring', unread: true });
    await t.through(...steps.map(s => `go(t__${s})`));
    return t;
  };
  const below = ['way_in,t__ring', 'steps,t__stair', 'arch,t__gallery', 'crack,t__lobby'];
  const all = ['way_in,t__ring', 'vault_door,t__vault', 'vault_door,t__ring', ...below.slice(1)];
  it('is led to past no lock that wants words not yet learnt, another room of it open', async () => {
    const t = await at(below), led = () => t.gold.map(a => a.label);
    expect(led()).toEqual(['Push and pull at the sounding lock']);
    await t.perform('push(t__lock)');
    expect(led()).toEqual(['Listen at the bronze door']);
    await t.perform('listen(t__lock)');
    expect(led()).toEqual(['To the ring']);
    await t.perform('go(t__crack,t__gallery)');
    expect(led()).toEqual(['To the ring']);
    await t.perform('travel:t__ring');
    expect(led()).toEqual(['To the vault']);
  });
  it('is told to be past that lock, from every room of it, once nothing else of it is left', async () => {
    const t = await at(all);
    await t.through('push(t__lock)', 'listen(t__lock)');
    const said = [[t.gold.map(a => a.label), t.glance.continuance?.said]];
    for (const s of ['crack,t__gallery', 'arch,t__stair', 'steps,t__ring']) {
      await t.perform(`go(t__${s})`);
      said.push([t.gold.map(a => a.label), t.glance.continuance?.said]);
    }
    expect(said).toEqual([[[], 'The sounding lock bars the way, and what opens it is still to be learnt.'],
      ...Array.from({ length: 3 }, () =>
        [[], 'The sounding lock still bars the way at the lobby, and what opens it is still to be learnt.'])]);
  });
  // Learnt, the way on is by it again.
  it('is led to past that lock, once the company has learnt what opens it', async () => {
    const t = await at(all, rods.replace('Company party', `Observe song at stair when been(party, lobby)
    "Someone has scratched a counting rhyme here: twelve names in a ring." teaches names.
  Company party`));
    await t.through('push(t__lock)', 'listen(t__lock)', 'go(t__crack,t__gallery)');
    expect(t.gold).toEqual([]);
    await t.perform('go(t__arch,t__stair)');
    expect(t.gold.map(a => a.label)).toEqual(['To the lobby']);
    await t.perform('travel:t__lobby');
    expect(t.gold.map(a => a.label)).toEqual(['Ring the names in their order']);
  });
  // Nor is an adventure's way in from a wood, heard of, any of what is left of that wood (OR-12555): a wolf beyond her
  // in the hollow her aim was for, s0's mage was led to the head of twenty-seven tracks out of the old woods, one after
  // another, two days and nights. And the aim's own foe before her is said there to be beyond her, as it is from the
  // next place on (OR-12556).
  const woods = `Module region "The woods" {
  Place green "the green" is room outdoors.
  Place wood "the old woods" is site.
  ${[['edge', "the wood's edge"], ['hollow', 'the wolf hollow'], ['ride', 'the old ride'], ['way_lull', 'the way to the Lull'],
    ['way_tolt', 'the way to Tolt']].map(([id, name]) => `Place ${id} "${name}" is room within wood outdoors.`).join('\n  ')}
  Passage path "the path" is path between green and edge.
  Passage hollow_way "the hollow way" is path between edge and hollow.
  Passage slope "the slope" is path between edge and ride.
  Passage lull_track "a track" is path between edge and way_lull.
  Passage tolt_track "a track" is path between ride and way_tolt.
  ${['lull', 'tolt'].map(id => `Entity way_${id}_known: fact "A track goes to ${id}".
  Initially Assert established(way_${id}_known). Initially Assert knows(party, way_${id}_known).`).join('\n  ')}
  Person wolf "the wolf of the hollow" at hollow { Role "a wolf". Species wolf. Temperament territorial. Lair hollow. }
  Objective wolves when able(wolf) toward hollow "Kill the hollow's wolf.".
  Entity ewe: fact "Where the ewe lies". Objective ewes when not knows(party, ewe) toward wood "Find the ewe in the woods.".
  Company party "You" of 1 at green.
  Goal false.
}`;
  it('is none of the ways in to adventures that lie in it, and the foe there is said to be what the aim waits on', async () => {
    const t = await Tiny.start(woods, { horizon: ['inhabitants', 'probing', 'belongings'],
      party: [{ name: 'Sib', raceId: 'human', classId: 'mage' }] });
    Pursuit.follow(t.campaign, 'region__wolves');
    const read: unknown[] = [];
    for (const s of ['path,region__edge', 'hollow_way,region__hollow', 'hollow_way,region__edge', 'slope,region__ride',
      'slope,region__edge']) {
      await t.perform(`go(region__${s})`);
      read.push([t.gold.map(a => a.label), t.glance.continuance?.said]);
    }
    const first = 'beyond you as you are; more hands, or more seasoning, first.';
    const from = `Your aim waits: The wolf hollow: the wolf of the hollow is there, and ${first}`;
    const more = 'There is more of the old woods to be seen first.';
    // Heard from the edge, the wolf is known to be there before anybody has gone in (BandSounds).
    const held = 'The way on, to the wolf hollow, is held by more than you can take as you stand: more hands, or more '
      + 'seasoning, first.';
    expect(read).toEqual([[['To the old ride'], `${held} ${more}`],
      [['To the wood\'s edge'], `The wolf of the hollow here is ${first} ${more}`], [['To the old ride'], `${from} ${more}`],
      [[], from], [[], from]]);
  });
  it('nor of an aim to find something in the wood', async () => {
    const t = await Tiny.start(woods, { horizon: ['inhabitants', 'probing', 'belongings'],
      party: [{ name: 'Sib', raceId: 'human', classId: 'mage' }] });
    Pursuit.follow(t.campaign, 'region__ewes');
    const read: unknown[] = [];
    for (const s of ['path,region__edge', 'slope,region__ride', 'slope,region__edge']) {
      await t.perform(`go(region__${s})`);
      read.push([t.glance.lead?.next, t.gold.map(a => a.label), t.glance.continuance?.said]);
    }
    const left = 'What is left of the old woods lies past more than you can take as you stand: more hands, or more '
      + 'seasoning, first.';
    expect(read).toEqual([[['region__ride'], ['To the old ride'],
      // With the hollow beside her, why the way is not by it (OR-13442).
      'In the wolf hollow is a fight you could fall in. Not yet seen: the old ride.'],
    [['region__ride'], [], left], [['region__hollow'], [], left]]);
  });
});
// The way into a site whose first fights are each beyond the company is led into from nowhere, and is nothing more of
// it to be seen first from further off either: in the king's forecourt a thief was told that what is left of the howe
// lies past more than she can take, and at the ring of stones outside it that there was more of it to be seen, and was
// led back in, to and fro, till nothing was led (OR-12562).
describe('a site no company like this one has business in', () => {
  it('is said to be past more than it can take from its own door and from outside alike', async () => {
    const band = (n: number) => `Place r${n} "the chamber ${n}" is room within howe indoors.
      Passage p${n} "the arch ${n}" is path between ${n > 1 ? `r${n - 1}` : 'gallery'} and r${n}.
      Person k${n} "the king's men ${n}" at r${n} { Role "a troll". Species troll. Level 6. Pronouns they. }`;
    const t = await Tiny.start(`Place holm "Holm" is settlement. Place green "the green" is room within holm outdoors.
      Place rise "the heather rise" is room outdoors.
      Place howe "the king's howe" is site. Place court "the forecourt" is room within howe outdoors.
      Place gallery "the gallery" is room within howe indoors. ${[1, 2, 3].map(band).join('\n')}
      Passage lane "the lane" is path between green and rise. Passage path "the path" is path between rise and court.
      Passage stone "the great stone" is path between court and gallery.
      Relation crowned(group). Objective king when not crowned(party) toward howe "Find the king.".
      Company party "You" of 1 at green. Goal false.`, { horizon: ['conflict', 'inhabitants', 'probing', 'belongings'], follow: 'king' });
    const read: unknown[] = [];
    for (const s of ['lane,t__rise', 'path,t__court', 'path,t__rise']) {
      await t.perform(`go(t__${s})`);
      read.push([t.where(), t.gold.map(a => a.label), t.glance.continuance?.said]);
    }
    const first = 'more hands, or more seasoning, first. Look for either at Holm.';
    expect(read).toEqual([['t__rise', ['Into the king\'s howe'], undefined],
      ['t__court', ['Out to the heather rise'],
        `What is left of the king's howe lies past more than you can take as you stand: ${first}`],
      ['t__rise', ['Enter Holm'], `What is left of the king's howe lies past more than you can take as you stand: ${first}`]]);
  });
  // Nor does a dead end beside the way there say otherwise: at an old sheepfold by the king-howe, turned from, nothing
  // there was said to bear on the aim, and a walk off that the howe is past the company (OR-12563).
  it('is said to be so from a dead end beside the way there', async () => {
    const t = await Tiny.start(`Place ridge "the ridge" is site. Place road "the road" is room within ridge outdoors.
      Place fold "the old sheepfold" is room within ridge outdoors. Place howe "the king-howe" is site.
      Place mouth "the howe's mouth" is room within howe outdoors. Place hall "the hall" is room within howe indoors.
      Passage up "the way up" is path between road and mouth. Passage side "the side path" is path between road and fold.
      Passage door "the way in" is door between mouth and hall.
      Person bears "the bears" at hall { Role "bears". Species bear. Numbers 3. Temperament territorial. Lair hall. }
      Thing jar "the jar" at hall { State kept "A jar stands here.". } Relation brought(entity).
      Objective find when not brought(jar) toward howe "Find {jar} in {howe}.".
      Company party "You" of 1 at road. Goal false.`, { horizon: ['inhabitants', 'probing', 'belongings'] });
    t.follow('find');
    const said: unknown[] = [];
    for (const s of ['up,t__mouth', 'up,t__road', 'side,t__fold']) {
      await t.perform(`go(t__${s})`);
      said.push(t.glance.continuance?.said);
    }
    expect(said).toEqual(Array(3).fill('What is left of the king-howe lies past more than you can take as you stand: '
      + 'more hands, or more seasoning, first.'));
  });
});

describe('the rest of a site past what bars it', () => {
  // Every open way on from here been along, and the other barred by what the company can work: that is the step, not
  // the room past it. At a shaft's head, the ore pass seen and the cage's wheel seized, a warrior with the bottom of
  // the workings to find was told that they were still to be explored, and nothing was gold (OR-12841, the held census
  // on s4).
  const cage = `
  Place yard "the yard" is room outdoors.
  Place works "the old workings" is site.
  ${[['head', 'the shaft head'], ['top', 'the pass head'], ['bin', 'the ore bin'], ['foot', 'the shaft bottom'],
    ['sump', 'the sump']].map(([id, name]) => `Place ${id} "${name}" is room within works underground.`).join('\n  ')}
  Passage steps "the steps" is stair between yard and head.
  Passage arch "the arch" is path between head and top.
  Passage pass "the ore pass" is shaft between top and bin one way.
  Passage cage "the cage" is shaft between head and foot taking 30 minutes.
  Passage level "the level" is path between bin and foot.
  Passage drift "the drift" is path between bin and sump.
  Thing wheel "the winding wheel" on cage is scenery {
    State seized blocking "The wheel will not turn.". State free "It turns.".
    Change work_wheel "Work the seized wheel free" from seized to free.
  }
  Objective bottom when not been(party, sump) toward works "Find the bottom of the old workings.".
  Company party "You" of 1 at yard.
  Goal at(party, sump).`;
  it('is led to by what bars the way on to it, where the company can work that', async () => {
    const t = await Tiny.start(cage, { horizon: ['inhabitants', 'probing', 'belongings'], follow: 'bottom', unread: true });
    await t.through(...['steps,t__head', 'arch,t__top', 'arch,t__head'].map(s => `go(t__${s})`));
    expect([t.glance.lead?.source, t.glance.lead?.next, t.gold.map(a => a.label)])
      .toEqual(['barred', ['t__wheel'], ['Work the seized wheel free']]);
  });
});
