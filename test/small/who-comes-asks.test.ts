import { describe, expect, it } from 'bun:test';
import { QuestionAsked } from '../../src/frame/question-asked';
import { MenuTree } from '../../src/frame/menu-tree';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';

// Whoever comes to where the company stands, by no act of its own, with something to ask it, asks it, and the page is
// their talk until they are answered or left (Comers; Focusing.after; OR-11080). Nothing in the module says they are
// met: only that they come, and that they have a question.
const mill = `
  Place loft "the loft" is room indoors.
  Place yard "the yard" is room outdoors.
  Passage steps "the loft steps" is stair between loft and yard.
  Company party "You" of 1 at loft.
  Person hob "Hob Tarrow" at yard { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
  Relation whistled(group). Relation told(group). Relation lit(group).
  Action whistle(actor: group) "Whistle" { Requires at(actor, loft) and not whistled(actor). Time 1 minute.
    On success { Assert whistled(actor). } Result "You whistle once.". }
  Rule hob_comes when whistled(party) and at(party, loft) and at(hob, yard) and not told(party)
    { Retract at(hob, yard). Assert at(hob, loft). }
  Topic hob_asks with hob "Hob asks who is up there" when addressed(hob, actor) once {
    Says "'Who's up there?' Hob asks.".
  }
  Topic hob_true with hob "Say you are a guest" answering hob_asks when true {
    Says "'Then come down and pay,' says Hob.".
    On discuss { Assert told(actor). }
  }
  Topic hob_weather with hob "Ask Hob about the weather" when told(actor) { Says "'Wet,' says Hob.". }
  Goal false.`;
const asked = (t: Tiny) => QuestionAsked.settle(t.session, MenuTree.framed({ screen: t.screen, leaf: t.leaf }));
const talked = (t: Tiny) => (t.session.conversation?.lines ?? []).map(l => l.text);
const command = (t: Tiny, label: string) => t.journey.find(label)!.command!;

describe('whoever comes with a question', () => {
  it('asks it of a company that stood where they came, and the page is their talk', async () => {
    const t = await Tiny.start(mill, { horizon: ['people'] });
    await t.perform(command(t, 'Whistle'));
    const page = asked(t);
    expect(t.session.focus).toMatchObject({ kind: 'talk', with: 't__hob' });
    expect(talked(t).join(' ')).toContain('Who’s up there?');
    expect(page.talk?.rows.map(r => r.label)).toContain('Say you are a guest');
    // The whistle told him nothing: his question stands until it is answered, or he is left.
    expect(t.journey.holds('asks', 't__hob', 'party')).toBe(true);
    await t.perform(command(t, 'Say you are a guest'));
    expect(t.journey.holds('asks', 't__hob', 'party')).toBe(false);
  });
  it('says nothing first to a company that comes to them', async () => {
    const t = await Tiny.start(mill, { horizon: ['people'], unread: true });
    await t.play('To the yard');
    expect(t.session.focus.kind).toBe('place');
    expect(t.journey.holds('asks', 't__hob', 'party')).toBe(false);
  });
  // Spoken to by a word of another installation (an origin's "Ask Finnan about the crypt"), they put it as by any of
  // their own (Comers.greeted, OR-13434; 29 December): it had begun no talk, and what he had asked of a company come
  // back with his herb was told it nowhere. Put as they are next spoken with, never in the breath of an answer
  // (OR-14094).
  it('asks it as well when another installation has the word that is said to them', async () => {
    const t = await Tiny.start(mill, { horizon: ['people'] });
    const song = `Module song "A song" {
      Entity party: group "You". Entity hob: group "Someone".
      Topic hob_song with hob "Ask Hob for a song" when true once { Says "'I have none,' says Hob.". } Goal false. }`;
    t.campaign.installations[0]!.exports!.hob = 't__hob';
    await t.campaign.install({ id: 'song', bundle: 'song/module.json', imports: { hob: 't.hob', party: 't.party' } },
      new OverlayBundleSource(NodeBundleSource.shared, { 'song/song.kyr': song, 'song/module.json': JSON.stringify({
        version: 1, source: 'song.kyr', rules: ['world'], globals: ['party'], imports: ['party', 'hob'],
        roles: { party: { type: 'group' }, hob: { type: 'group' } } }) }));
    await t.play('To the yard');
    await t.perform('song__hob_song');
    expect(t.leaf.exchange!.lines.map(l => l.text)).toEqual(['‘I have none,’ says Hob.']);
    await t.play('Take your leave');
    await t.perform('talk_to(t__hob)');
    expect(t.leaf.exchange!.lines.map(l => l.text).join(' ')).toContain('Who’s up there?');
    expect(t.journey.holds('asks', 't__hob', 'party')).toBe(true);
  });
});

// Giles had asked for an hour at a wall; two hours on, his talk opened on two answers and what he looks like, and said
// nowhere what was asked (impatient-presser-v3-11, P81; OR-13342).
const wall = `
  Place bones "the bone-house" is room indoors.
  Place porch "the porch" is room indoors.
  Passage stair "the stair" is path between bones and porch taking 10 minutes.
  Company party "You" of 1 at porch.
  Person hob "Hob Ware" at porch { Role "a drover". Ancestry human. Peaceable. Pronouns he. }
  Initially Assert travelsWith(hob, party).
  Stage favour "a favour" of hares-in-the-wall at ?here when at(party, ?here) and at(party, bones)
    and travelsWith(?who, party) { asker bound to ?who. }
  Goal false.`;
describe('one of the company who waits for an answer', () => {
  it('says again what they asked, as they are turned to', async () => {
    const t = await Tiny.start(wall, { horizon: ['bonds', 'conflict', 'inhabitants', 'belongings', 'care', 'probing'], unread: true });
    await t.play('To the bone-house', 'To the porch', 'Wait an hour');
    await Played.perform(t.session, 'focus:talk:t__hob');
    asked(t);
    expect(talked(t)).toEqual(['Hob Ware asked you at the bone-house, an hour ago: ‘My father cut hares on everything. '
      + 'He told us he was two days in here. Give me an hour with it.’']);
  });
});
