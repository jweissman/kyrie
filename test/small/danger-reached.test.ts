import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';
import { MenuCensus } from '../support/menu-census';
import { WaysShown } from '../support/ways-shown';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlayerFrame } from '../../src/presentation/player-frame';
import type { Frame } from '../../src/creation/protocol';

// Someone here who means the company harm is met where they stand, and everything that can be done about them is on
// the first page or a press or two off (OR-10935, 28 December: in the ossuary under Valerun, in the dark with a torch
// carried, the page offered to ask the man with the black candle who he is, and no row to fight him; the question held
// it on its second page, a lens away, and in the pitch dark no lens is drawn). The ossuary in miniature.
const ossuary = `
  Place town "Valerun" is settlement.
  Place yard "the churchyard" is room within town outdoors.
  Place crypt "the crypt" is room within town underground 1 down.
  Place bones "the ossuary" is room within town underground 1 down.
  Passage arch "a low arch" is path between crypt and bones.
  Passage stair "a stair" is path between bones and yard.
  Passage door "a stone door" is path between yard and crypt.
  Company party "You" of 1 at yard.
  Initially Assert unlit(crypt). Initially Assert unlit(bones).
  Person raiser "the man with the black candle" at bones {
    Role "a grave-robber". Ancestry human. Calling mage. Level 2. Temperament defensive. Lair bones. Pronouns he.
    Warns "A man in a muddy coat stands up.", "'Go back up,' he says." said by raiser.
  }
  Topic who with raiser "Ask the man with the black candle who he is" when able(raiser) and at(raiser, bones) once {
    Says "'A reader,' he says.".
  }
  Goal false.`;
const met = async (light: boolean, more = ''): Promise<Frame> => {
  const t = await Tiny.start(ossuary.replace('Goal false.', `${more} Goal false.`), { horizon: ['conflict', 'belongings', 'inhabitants', 'discovery'], unread: true });
  await t.perform('go(t__door,t__crypt)');
  await t.perform('go(t__arch,t__bones)');
  if (light) { await t.perform('light_item(t__party_1__torch)'); }
  return Glanced.of(t.session).frame();
};
const rows = (frame: Frame, page = 0) => MenuTree.question(frame, { kind: 'place', page }).place!.rows.map(r => r.label);
const face = 'Face the man with the black candle…';
describe('someone who means the company harm', () => {
  it('has every act there is about them two presses off at most', async () => {
    const frame = await met(true), presses = MenuCensus.presses(frame);
    expect(rows(frame)).toEqual(['Ask who he is', 'Attack the man with the black candle', face, 'Back to the crypt']);
    for (const does of ['who', 'attack', 'talk_round', 'face_down', 'pass_off']) {
      const [command, n] = [...presses].find(([c]) => c.replace(/^t__/, '').split('(')[0] === does) ?? [];
      expect([does, command && n! <= 2]).toEqual([does, true]);
    }
    expect(MenuCensus.crowded(frame)).toEqual([]);
  });
  it('is fought from the page in the dark, the light led first', async () => {
    const frame = await met(false);
    expect(frame.leaf.glance?.rail?.lenses).toEqual([]);
    expect(rows(frame)).toEqual(['Light a torch', 'Ask who he is', face, 'Back to the crypt']);
    expect(rows(frame, 1)[0]).toBe('Attack the man with the black candle');
    expect(MenuCensus.presses(frame).get('attack(t__raiser)')).toBe(2);
    expect(MenuCensus.unfaced(frame)).toEqual([]);
    expect(MenuCensus.crowded(frame)).toEqual([]);
  });
  // And a way on not yet taken keeps its own row (OR-10864): the long gallery beyond an ossuary had been on none, the
  // blow, the question and the row that faces them holding the page (the gold on s7, a commoner).
  it('leaves a row for a way on not yet taken', async () => {
    const t = await Tiny.start(ossuary.replace('Place town "Valerun" is settlement.', 'Place town "the halls" is site.')
      .replace('Goal false.', `Place gallery "the long gallery" is room within town underground 1 down.
        Passage along "a passage" is path between bones and gallery. Goal false.`),
    { horizon: ['conflict', 'belongings', 'inhabitants', 'discovery'], unread: true });
    await t.perform('go(t__door,t__crypt)');
  await t.perform('go(t__arch,t__bones)');
    await t.perform('light_item(t__party_1__torch)');
    const frame = await Glanced.of(t.session).frame(), presses = MenuCensus.presses(frame);
    expect(t.glance.onward!.length).toBeGreaterThan(0);
    expect(WaysShown.lost(t)).toEqual([]);
    expect(rows(frame)).toContain(face);
    expect(presses.get('attack(t__raiser)')).toBeLessThanOrEqual(2);
    expect([MenuCensus.unfaced(frame), MenuCensus.crowded(frame)]).toEqual([[], []]);
  });
  // Two blows are one intention twice (doc/design/menu-items.md rule 5), so the other stands on the page faced.
  it('is one blow among the four, though two stand there', async () => {
    const frame = await met(true, `Person digger "a digger" at bones { Role "a grave-robber". Ancestry human.
      Calling thief. Level 1. Temperament defensive. Lair bones. Pronouns she. }`), first = rows(frame);
    expect(first.filter(r => /^Attack/.test(r)).length).toBeLessThan(2);
    expect(first).toContain('Face those who mean you harm…');
    // Each said with whom it is struck at, as the page draws it where no head stands over it. The other blow is first
    // on the page faced, before any words that may fail into a fight (OR-13194).
    const drawn = MenuTree.question(frame, { kind: 'place', page: 0 }).place!.rows.map(r => r.alone ?? r.label);
    expect(drawn).toContain('Attack a digger');
    expect(rows(frame, 1).slice(0, 2)).toEqual(['Attack the man with the black candle',
      'Ask a digger to let you by · an even chance · one try']);
    const presses = MenuCensus.presses(frame);
    expect(['raiser', 'digger'].map(x => presses.get(`attack(t__${x})`)! <= 2)).toEqual([true, true]);
    expect(MenuCensus.crowded(frame)).toEqual([]);
  });
  // Drawn by the page as the question has it, the row in the colour of what it turns to.
  it('is faced by a row the page draws, marked by the danger it turns to', async () => {
    const frame = await met(false), html = MenuCensus.html(frame), marks = frame.question!.place!.marks;
    expect(html).toContain('data-choice="place:kind:danger"');
    expect(marks['place:kind:danger']!.some(l => l.witnesses.some(w => w.aspects.includes('danger')))).toBe(true);
  });
});
// Beside a danger's rows the aim's step stands below them, or is the way the company came, the last of the four; it is
// the aim's step there as at the head of the page (the gold on the deployed page, 28 December: walked back from a
// listening-room with foes in it, the page's gold was drawn and said on no row to whatever reads the page).
describe('the aim\'s step beside a danger', () => {
  const halls = (toward: string) => `
    Place halls "the halls" is site.
    Place doors "the hall of doors" is room within halls underground 1 down.
    Place hall "the listening-room" is room within halls underground 1 down.
    Place well "the well-room" is room within halls underground 1 down.
    Place shaft "the shaft" is room within halls underground 1 down.
    Passage arch "a low arch" is path between doors and hall.
    Passage stair "a stair" is path between doors and well.
    Passage crack "a crack" is path between hall and shaft.
    Thing door "the low arch" on arch { Tries listening. }
    Company party "You" of 1 at doors.
    Person raiser "the man with the black candle" at hall {
      Role "a grave-robber". Ancestry human. Calling mage. Level 2. Temperament defensive. Lair hall. Pronouns he.
      Warns "A man stands up.", "'Go back up,' he says." said by raiser.
    }
    Objective head when true toward ${toward} "Find {${toward}}.". Goal false.`;
  for (const [toward, place, row] of [['well', 'the way back', 'place:came'], ['shaft', 'a way on', 'exit:t__shaft']] as const) {
    it(`is said on its one row, ${place}`, async () => {
      const t = await Tiny.start(halls(toward), { horizon: ['conflict', 'belongings', 'inhabitants', 'discovery', 'probing'], follow: 'head', unread: true });
      await t.perform('go(t__arch,t__hall)');
      const html = MenuCensus.html(await Glanced.of(t.session).frame());
      const said = html.split('<li ').filter(li => li.slice(0, li.indexOf('>')).includes('data-continues'));
      expect(said.map(li => /data-choice="([^"]*)"/.exec(li)?.[1])).toEqual([row]);
      expect(said[0]).toContain('--tone-gold');
    });
  }
});
// With no light and more to do than the page has rows for, no lens is drawn to hold the rest (Surfaces.rail), so the
// page turns to it itself (OR-10904).
describe('a place in the pitch dark', () => {
  const cellar = `
    Place town "Wold" is settlement.
    Place hall "the hall" is room within town indoors.
    Place cellar "the cellar" is room within town underground 1 down.
    Passage stair "a stair" is path between cellar and hall.
    Company party "You" of 1 at cellar. Initially Assert unlit(cellar).
    ${['cask', 'rope', 'sack', 'crock'].map(x => `Action feel_${x} "Feel for the ${x}" at cellar { Result "It is a ${x}, by the feel of it.". }`).join('\n')}
    Goal false.`;
  it('turns to what its four rows have not room for, no lens being drawn', async () => {
    const t = await Tiny.start(cellar, { horizon: ['belongings', 'inhabitants', 'discovery'] });
    const frame = await Glanced.of(t.session).frame();
    expect(frame.leaf.glance?.rail?.lenses).toEqual([]);
    expect(rows(frame).at(-1)).toBe('More…');
    // Nor is the dark waited for by whoever stands in it already.
    const waits = [...MenuCensus.presses(frame).keys()].filter(c => c.startsWith('wait'));
    expect(waits).toContain('wait_hour');
    expect(waits).not.toContain('wait_for_dark');
    expect(MenuCensus.undrawn(frame)).toEqual([]);
    expect(MenuCensus.crowded(frame)).toEqual([]);
  });
  // In no client: the page alone had left that wait out, and the terminal and the runner offered it (OR-11685).
  it('offers the dark to wait for to no one who stands in it, whatever draws the rows', async () => {
    const waits = (t: Tiny) => PlayerFrame.of(t.campaign).rows.map(r => r.choice.id).filter(c => c.startsWith('wait_for'));
    const t = await Tiny.start(cellar, { horizon: ['belongings', 'inhabitants', 'discovery'] });
    expect(waits(t)).toEqual([]);
    await t.perform('go(t__stair,t__hall)');
    expect(waits(t)).toEqual(['wait_for_dark']);
  });
  // Nor beside a danger every act on whom has its own row (OR-11679: in the hall of the bones, the banshees there, the
  // three ways on, a second light and the waits were on no page).
  it('turns to it beside a danger too, whose own acts all stand on the page', async () => {
    const t = await Tiny.start(cellar.replace('Goal false.', `Person beetles "the beetles in the spoil" at cellar {
      Role "beetles as long as a forearm". Species beetle. Numbers 1. Level 1. Temperament defensive. Lair cellar. }
      Goal false.`), { horizon: ['conflict', 'belongings', 'inhabitants', 'discovery'],
      party: [{ name: 'Wynn', raceId: 'human', classId: 'ranger', gear: ['candle', 'torch'] }] as never });
    const frame = await Glanced.of(t.session).frame(), first = MenuTree.question(frame, { kind: 'place', page: 0 }).place!.rows;
    expect(first.slice(0, 2).map(r => r.command)).toEqual(['light_item(t__party_1__torch)', 'attack(t__beetles)']);
    expect(rows(frame)).toContain('More…');
    expect([...MenuCensus.presses(frame).keys()]).toContain('light_item(t__party_1__candle)');
    expect([MenuCensus.undrawn(frame), MenuCensus.crowded(frame)]).toEqual([[], []]);
  });
  // Nor where every row of it stays, the light and two ways that the aim bears on (OR-10850: in the undercroft under
  // Porthalen the waits and whoever stood there were on no row): one of the two is turned to with the rest.
  it('turns to it though two ways that the aim bears on fill it beside the light', async () => {
    const t = await Tiny.start(`
      Place pit "the old quarry" is site.
      Place face "the working face" is room within pit underground 1 down.
      Place under "the undercroft" is room within pit underground 1 down.
      Place gallery "the long gallery" is room within pit underground 1 down.
      Place drain "the old drain" is room within pit underground 1 down.
      Passage arch "a low arch" is path between face and under.
      Passage along "a passage" is path between under and gallery.
      Passage mouth "the drain's mouth" is path between under and drain.
      Company party "You" of 1 at face. Initially Assert unlit(under).
      Discovery maul_found "The lost maul." { Found by searching gallery "It is here.". }
      Objective head when not knows(party, maul_found) toward under "Find what is under {under}.". Goal false.`,
    { horizon: ['belongings', 'inhabitants', 'discovery'] });
    await t.follow('head').perform('go(t__arch,t__under)');
    const frame = await Glanced.of(t.session).frame();
    expect(rows(frame)).toEqual(['Light a torch', 'To the long gallery', 'More…', 'Back to the working face']);
    expect(rows(frame, 1)).toContain('To the old drain');
    expect([MenuCensus.undrawn(frame), MenuCensus.crowded(frame)]).toEqual([[], []]);
  });
});
