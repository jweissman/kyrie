import { describe, expect, it } from 'bun:test';
import { HonestPlayer } from './support/honest-player';
import { Tiny } from './support/tiny';
import { LedAgain } from '../src/presentation/led-again';
import { LedPages } from '../src/presentation/led-pages';

// Of the aims held, one is offered to be taken up only while it has a step to take, and never by turns with another
// (OR-12420). In the chapel of a keep, its gate shut for the night, kite's cleric was offered an aim in one country,
// then one in another, then the first again, and led between them round the chapel, the hall and the crypt: the hall's
// door-ward warned her off, and the way back from him was the chapel, whose one other way goes down to the crypt.
const keep = (more: string, ground = 'room outdoors') => `
  Place green "the green" is ${ground}.
  Place keep "the keep" is site${ground === 'region' ? ' within green' : ''}.
  Place ward "the ward" is room within keep outdoors.
  Place hall "the great hall" is room within keep indoors.
  Place chapel "the chapel" is room within keep indoors.
  Place crypt "the crypt" is room within keep indoors.
  Passage gate "the gate" is gate between green and ward
    opening when hour(clock) >= 6 and hour(clock) < 21 "The gate is shut for the night.".
  Passage steps "the hall steps" is steps between ward and hall.
  Passage arch "the chapel arch" is arch between hall and chapel.
  Passage down "the crypt stair" is stair between chapel and crypt.
  ${more}
  Company party "You" of 1 at green.
  Goal false.`;
// Two aims that lead out by the gate.
const abroad = `Place mill "the mill" is room outdoors. Place barn "the barn" is room outdoors.
  Passage mill_lane "the mill lane" is path between green and mill taking 10 minutes.
  Passage barn_lane "the barn lane" is path between green and barn taking 10 minutes.
  Objective milled when not been(party, mill) toward mill "Go to the mill.".
  Objective barned when not been(party, barn) toward barn "Go to the barn.".`;
// A door-ward in the hall, who keeps the stair up from it, and a kitchen off it not yet seen.
const doorward = `Person doorward "the door-ward" at hall { Role "a man-at-arms". Ancestry human. Calling warrior.
    Level 3. Pronouns he. Temperament territorial. Guards stair. Warns "He puts his halberd across the stair.". }
  Place solar "the solar" is room within keep indoors.
  Passage stair "the solar stair" is stair between hall and solar.
  Place kitchen "the kitchen" is room within keep indoors.
  Passage screens "the screens passage" is doorway between hall and kitchen.`;
// Or a troll in the crypt, before the vault an aim goes to.
const troll = `Person troll "the troll" at crypt { Role "a troll". Species troll. Level 6. Temperament territorial. }
  Place vault "the vault" is room within keep indoors.
  Passage grille "the grille" is door between crypt and vault.
  Objective vaulted when not been(party, vault) toward vault "Go into the vault.".`;
// In the chapel by day, the crypt seen, at an hour.
const inside = async (kyr: string, aim: string, at: string) => {
  const t = await Tiny.start(kyr, { horizon: ['conflict', 'inhabitants', 'probing', 'needs'],
    party: [{ name: 'Alma', raceId: 'human', classId: 'cleric' }] });
  await t.play('=12:00', 'Into the keep', 'To the great hall', 'To the chapel', 'To the crypt', 'To the chapel', at);
  return t.follow(aim);
};
const offered = (t: Tiny) => t.glance.acts.filter(a => a.choice.startsWith('follow:')).map(a => a.label);
const seen = (t: Tiny, place: string) => t.world.test({ kind: 'call', name: 'been', args: ['party', `t__${place}`] });
// On by the page's lead alone, while it leads.
const led = async (t: Tiny, most = 30) => {
  const h = new HonestPlayer(t.session);
  while (h.log.length < most && await h.step()) { /* the page leads on */ }
  return h.log;
};

describe('the aims offered to be taken up', () => {
  it('are none whose way is shut for the night, and are offered again once it is open', async () => {
    const t = await inside(keep(`${troll} ${abroad}`), 'vaulted', '=22:00');
    expect(t.glance.continuance?.said).toContain('Your aim waits');
    expect(offered(t)).toEqual([]);
    await t.perform('wait_for_light');
    expect(offered(t)).toEqual(['Resolve to go to the mill']);
  });

  // Before the iron screen of Saint Arda's, three shut in under it, a company had been sent five hours off to a supper
  // (OR-12375): what shuts the way stands here, and is to be tried.
  const screened = (cistern: string) => `${cistern}
      Passage well "the well stair" is stair between chapel and cistern.
      Thing grate "the iron grate" on well { State shut blocking "An iron grate is across it.". State open "It is open.". }
      ${troll} ${abroad} Objective sunk when not been(party, cistern) toward cistern "Go down to the cistern.".`;
  // The cistern in a site of its own since 27 December (OR-12841): in the keep, it is the rest of the keep, and the
  // aim followed goes to the grate itself, below.
  it('are first one behind what shuts the way here and can be worked at', async () => {
    const t = await inside(keep(screened('Place wells "the wells" is site. '
      + 'Place cistern "the cistern" is room within wells underground.')), 'vaulted', '=22:00');
    expect(offered(t)).toEqual(['Resolve to go down to the cistern']);
  });
  it('are none where the aim followed has that to try itself, and it says what bars it once tried', async () => {
    const t = await inside(keep(screened('Place cistern "the cistern" is room within keep indoors.')), 'vaulted', '=22:00');
    const read = () => [offered(t), t.gold.map(a => a.label), t.glance.continuance?.said];
    expect(read()).toEqual([[], ['Push and pull at the iron grate'], undefined]);
    for (const act of ['push(t__grate)', 'listen(t__grate)']) { await t.perform(act); }
    expect(read()).toEqual([[], [], 'The iron grate bars the way, and nothing here opens it yet.']);
  });

  it('are never one shown to go no further and passed over for another, nothing having happened since', async () => {
    const t = await Tiny.start(`
      Place vale "Ness" is settlement.
      Place green "the green" is room within vale outdoors.
      Relation found(group).
      Objective ring when not found(party) "Find the miller's ring.".
      Objective cup when not found(party) "Find the abbot's cup.".
      Company party "You" of 1 at green.
      Goal false.`, { horizon: ['inhabitants', 'needs'] });
    t.follow('ring');
    expect(offered(t)).toEqual(["Resolve to find the abbot's cup"]);
    t.follow('cup');
    expect(offered(t)).toEqual([]);
  });

  // Nor where somebody here has just asked for it, a door the first of those had not gone by.
  it('are none shown to go no further here, though somebody here has asked for it', async () => {
    const t = await Tiny.start(`
      Place green "the green" is room outdoors. Place mill "the mill" is room indoors. Place barn "the barn" is room indoors.
      Passage mill_lane "the mill lane" is path between green and mill.
      Passage barn_lane "the barn lane" is path between green and barn.
      Relation asked(group). Relation found(group).
      Person ebba "Ebba" at green { Role "a miller". Ancestry human. Peaceable. Pronouns she. }
      Topic cup_lost with ebba "Ask Ebba about the cup" when true once { Says "'It is at the mill,' says Ebba.".
        On discuss { Assert asked(party). } }
      Objective ring when not found(party) toward barn "Find the ring.".
      Objective cup when asked(party) toward mill "Find the cup.".
      Company party "You" of 1 at green.
      Goal false.`, { horizon: ['inhabitants', 'needs', 'people'] });
    t.follow('ring');
    await t.play('^Ask Ebba about the cup');
    expect(offered(t)).toEqual(['Resolve to find the cup']);
    t.follow('cup');
    LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [], [], { said: 'Nothing here bears on it.', held: false }) });
    t.follow('ring');
    expect(offered(t)).toEqual([]);
  });
});

describe('a room behind whoever warns the company off', () => {
  it('is no way back from them, where it goes nowhere else', async () => {
    const t = await inside(keep(`${doorward} ${abroad}`), 'milled', '=22:00');
    await t.play('To the great hall');
    expect(t.glance.acts.map(a => [a.exit, a.why])).not.toContainEqual(['exit:t__chapel', 'retreat']);
    await led(t);
    expect(seen(t, 'kitchen')).toBe(true);
  });

  // Her aim a feast in that hall, and the door-ward beyond her, no way out had led by day either, and she stood there.
  it('is led out of past them, though the aim that waits is about where they stand', async () => {
    const feast = 'Relation feasted(group). Objective feast when not feasted(party) toward hall "Be at the feast.".';
    const t = await inside(keep(`${doorward} ${feast}`, 'region'), 'feast', '=12:30');
    expect(t.glance.need?.join(' ')).toContain('The way out is by the great hall, where the door-ward is.');
    expect((await led(t))[0]).toBe('@t__chapel [out] To the great hall');
    expect([seen(t, 'kitchen'), t.where()]).toEqual([true, 't__ward']);
  });
});
