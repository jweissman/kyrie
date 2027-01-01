import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';
import { Undertakings } from '../../src/presentation/undertakings';
import { CompanyGoals } from '../../web/reader/company-goals';
import { QuestionMenu } from '../../src/frame/question-menu';
import { Pursuit } from '../../src/session/pursuit';

// The gold follows the job the player follows (OR-7985, OR-12955). On the cold round of 7 December Edith, following
// "Earn your living", asked Holgar about the rats in the corn-store and took the job; for the rest of the round the
// gold led back to the salt-house and every step of the job was "another aim", and her character page drew only the aim
// followed, so she could follow no other. A job asked for was followed from then, in place of the living; until the
// fourteenth careful reader, hiring a crew by her own choice, asked what work there was and was sent after a
// tally-stick (P58). What is followed is the player's: the job is said to be an aim, and its row follows it; the
// living is set aside then, and gone back to once the job is done.
const town = `
  Place field "Field" is wilderness.
  Place yard "the yard" is room within field outdoors.
  Place shop "the salt-house" is room within field indoors.
  Place store "the corn-store" is room within field indoors.
  Passage door "the salt-house door" is door between yard and shop.
  Passage hatch "the corn-store's door" is door between yard and store.
  Company party "You" of 1 at yard.
  Person holgar "Holgar" at yard { Role "the salter". Ancestry human. Peaceable. Pronouns he. }
  Measure wages(group). Relation given(group). Relation cleared(group). Relation heard(group).
  Topic rats_job_ask with holgar "Ask Holgar about the rats in the corn-store" when not given(actor) once {
    Says "'Kill them,' says Holgar. 'Ten coin.'". On discuss { Assert given(actor). } }
  Topic holgar_news with holgar "Ask Holgar for news" when not heard(actor) once {
    Says "'A light at the mill, and a ford gone,' says Holgar.". On discuss { Assert heard(actor). } }
  Action clear(actor: group, site: place) "Clear the rats out" {
    Requires able(actor) and at(actor, site) and at(actor, store) and given(actor) and not cleared(actor).
    On success { Assert cleared(actor). }
  }
  Entity stone_story: fact "a stone in the old halls". Relation raised(group).
  Topic old_halls_rumour with holgar "Ask Holgar what is in the old halls" when not knows(actor, stone_story) once {
    Says "'A stone that hums,' says Holgar.". On discuss { Assert knows(actor, stone_story). } }
  Objective old_halls_bring when knows(party, stone_story) and not raised(party) toward store "Bring up the stone.".
  Objective living when wages(party) < 20 toward shop "Earn your living at the salt-house.".
  Objective rats_job_aim when given(party) and not cleared(party) toward store "Clear the rats out of the corn-store.".
  Objective mill when heard(party) toward yard "Look into the light at the mill.".
  Objective ford when heard(party) toward yard "Look into the ford.".
  Goal false.`;
// Written as a standing's module (data/standing/commoner), so that its living is the life's own errand.
const start = () => Tiny.start(`Module standing "A standing" { ${town} }`, { horizon: [], seed: 'job',
  party: [{ name: 'Edith', raceId: 'human', classId: 'warrior' }] });
const told = (t: Tiny) => (t.leaf.exchange?.lines ?? []).map(l => l.text);
describe('a job taken up', () => {
  it('is said to be an aim, and never followed for the asking: its row on the page follows it', async () => {
    const t = await start(), c = t.campaign;
    Pursuit.follow(t.campaign, 'standing__living'); t.look();
    await t.play('Talk to Holgar');
    await t.perform('standing__rats_job_ask');
    expect(Undertakings.followed(c)?.id).toBe('standing__living');
    expect(told(t)).toContain('An aim to take up: Clear the rats out of the corn-store.');
    await t.play('Take your leave');
    // Among the four, so that the job said is never one to be looked for (OR-8026).
    expect(t.glance.acts.slice(0, 4).map(a => a.command)).toContain('follow:standing__rats_job_aim');
  }, 30000);
  it('is followed, the gold on its way, and the aim it was taken over is followed again once it is done', async () => {
    const t = await start(), c = t.campaign;
    Pursuit.follow(t.campaign, 'standing__living'); t.look();
    await t.play('Talk to Holgar', 'about the rats in the corn-store', 'Take your leave');
    Pursuit.follow(t.campaign, 'standing__rats_job_aim'); t.look();
    expect(t.gold.map(a => a.label)).toEqual(["To the corn-store"]);
    await t.play('To the corn-store', 'Clear the rats out');
    expect(Undertakings.followed(c)?.id).toBe('standing__living');
  }, 30000);
  // Nor over a story's aim the player follows (a lead, an opening's drama): the monk following Captain Morrow, asked
  // for work at Finnan's, had gone round between the stair and the stones (World › The first level led on).
  it('is not followed over an aim of a story the player follows', async () => {
    const t = await Tiny.start(town, { horizon: [], seed: 'job', party: [{ name: 'Edith', raceId: 'human', classId: 'warrior' }] });
    Pursuit.follow(t.campaign, 't__living'); t.look();
    await t.play('Talk to Holgar', 'about the rats in the corn-store');
    expect(Undertakings.followed(t.campaign)?.id).toBe('t__living');
  }, 30000);
  // His takings fetched out of a toll-house, his rats there still to be smoked out, a warrior had been led by nothing
  // for forty pages (OR-13140). Which part is the next step is its author's to say, and never read off a name.
  it('leads on, once done, to its next step taken on meanwhile, as its author says, and to nothing where none is said', async () => {
    const done = async (hatch: string) => {
      const kyr = town.replace('Goal false.', `Objective rats_job_floor when heard(party) toward shop "See to the floor.".
        Objective ${hatch} when heard(party) toward shop "See to the hatch.".\n  Goal false.`);
      const t = await Tiny.start(kyr, { horizon: [], seed: 'job', party: [{ name: 'Edith', raceId: 'human', classId: 'warrior' }], unread: true });
      await t.play('Talk to Holgar', 'about the rats in the corn-store', 'for news', 'Take your leave');
      Pursuit.follow(t.campaign, 't__rats_job_aim'); t.look();
      await t.play('To the corn-store', 'Clear the rats out');
      return Undertakings.followed(t.campaign)?.id;
    };
    expect([await done('hatch after rats_job_aim'), await done('rats_job_hatch')]).toEqual(['t__hatch', undefined]);
  }, 30000);
  // Osmund's Out learned, an aim to Tamsen and an aim to the fell arose by that one answer, and the page went off to
  // the work set aside (OR-13243).
  it('leads on to the one of two parts its author says is next, both arisen by one act, before what was set aside', async () => {
    const done = async (hatch: string) => {
      const kyr = town.replace('Goal false.', `Objective rats_job_floor when cleared(party) toward shop "See to the floor.".
        Objective ${hatch} when cleared(party) toward shop "See to the hatch.".\n  Goal false.`);
      const t = await Tiny.start(kyr, { horizon: [], seed: 'job', party: [{ name: 'Edith', raceId: 'human', classId: 'warrior' }] });
      Pursuit.follow(t.campaign, 't__living'); t.look();
      await t.play('Talk to Holgar', 'about the rats in the corn-store', 'Take your leave');
      Pursuit.follow(t.campaign, 't__rats_job_aim'); t.look();
      await t.play('To the corn-store', 'Clear the rats out');
      return Undertakings.followed(t.campaign)?.id;
    };
    expect([await done('hatch after rats_job_aim'), await done('rats_job_hatch')]).toEqual(['t__hatch', 't__living']);
  }, 30000);
  it('is not a rumour among several that a question gave rise to', async () => {
    const t = await start(), c = t.campaign;
    Pursuit.follow(t.campaign, 'standing__living'); t.look();
    await t.play('Talk to Holgar', 'for news');
    expect(Undertakings.followed(c)?.id).toBe('standing__living');
  }, 30000);
  // Asked in passing, and the gold went off the aim followed (careful-reader-v3-13, P73; OR-12768): the two ids are
  // alike, as a job's are, but nothing was taken on.
  it('is not a rumour told alone either, whatever its id: that is held, and offered to be followed', async () => {
    const t = await start(), c = t.campaign;
    Pursuit.follow(t.campaign, 'standing__living'); t.look();
    await t.play('Talk to Holgar');
    await t.perform('standing__old_halls_rumour');
    expect(told(t)).not.toContainEqual(expect.stringMatching(/^An aim to take up/));
    expect(Undertakings.held(c).map(o => o.id)).toContain('standing__old_halls_bring');
    expect(Undertakings.followed(c)?.id).toBe('standing__living');
  }, 30000);
  it('can be set aside for any aim held, by the Follow rows of the company\'s menu', async () => {
    const t = await start();
    Pursuit.follow(t.campaign, 'standing__living'); t.look();
    await t.play('Talk to Holgar', 'about the rats in the corn-store', 'Take your leave');
    Pursuit.follow(t.campaign, 'standing__rats_job_aim'); t.look();
    const frame = Glanced.of(t.session).frame();
    const page = renderToStaticMarkup(createElement(CompanyGoals.View, { frame }));
    expect(page).toMatch(/aim-card followed">Clear the rats out of the corn-store/);
    // The rows are the frame's menu's, on a page of it (SheetMenu, OR-8545): what is followed is no row to press.
    const rows = ['aims', 'else>aims'].map(at => QuestionMenu.drawn(frame, 'company', [], { page: at }).page!)
      .find(p => p.id.endsWith('aims'))!.rows;
    expect(rows.map(r => r.command)).toContain('follow:standing__living');
    expect(rows.map(r => r.label)).not.toContainEqual(expect.stringMatching(/^Following/));
  }, 30000);
});
