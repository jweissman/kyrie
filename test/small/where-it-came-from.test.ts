import { describe, expect, it } from 'bun:test';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';
import { KnownNames } from '../../src/presentation/known-names';
import { PlayerView } from '../../src/presentation/player-view';
import { GroundRules } from '../../src/presentation/ground-rules';
import { TopicGrounds } from '../../src/ui/topic-grounds';
import { Tiny } from '../support/tiny';
import { KyrTemplates } from '../../src/world/kyr-template';
import notices from '../../data/generation/town/notice.kyrt' with { type: 'text' };

// A question's ground names who or what gave it (OR-10877; careful-reader-v3-8, #28-#30, #105): what someone said in
// the dark on a life's first page is their word, though the first act changed what stood there, and a thing seen is
// told on the page before a question says it was "seen for yourself".
const pit = `
  Place pit "the pit" is room indoors.
  Company party "You" of 1 at pit.
  Person wenna "Wenna Hale" at pit { Role "a miller's daughter". Ancestry human. Peaceable. Pronouns she. }
  Entity threat: fact "Morrow hangs the miller at noon.".
  Relation struck(group).
  Observe whisper at pit of wenna as sound when not struck(party) "'Morrow hangs my father at noon,' says Wenna." teaches threat.
  Observe walls at pit when struck(party) "A bottle-shaped pit of wet stone." teaches threat.
  Action strike(actor: group) "Strike a match" { Requires company(actor) and not struck(actor). On success { Assert struck(actor). } }
  Topic silver with wenna "Ask Wenna about the silver" when knows(actor, threat) { Says "Under the floor.". }
  Goal false.`;
const house = `
  Place lane "the lane" is room indoors.
  Place taproom "the taproom" is room indoors.
  Passage door "the door" is door between lane and taproom.
  Company party "You" of 1 at lane.
  Person keeper "Arannis" at taproom { Role "an innkeeper". Ancestry human. Peaceable. }
  Entity boots: fact "A pair of boots stands at the stair-foot.".
  Observe floor at taproom as fixture when true "A fire in the middle of the floor. The smoke goes up through the thatch. Benches stand along the wall.".
  Observe pots at taproom as fixture when true "Pots hang over the fire. A cat sleeps under them.".
  Observe stair at taproom as fixture when true "A pair of boots stands at the stair-foot, grey with dust." teaches boots.
  Topic whose with keeper "Ask Arannis whose boots stand at the stair" when knows(actor, boots) { Says "A lodger's.". }
  Goal false.`;
// The notice on a town's well-post, as its own template writes it, and the priest whose noises it tells of.
const said = "'Noises under the churchyard. Ask at the shrine.'";
const green = (edit: (kyr: string) => string = x => x) => `
  Place oak_green "the green" is room outdoors.
  Company party "You" of 1 at oak_green.
  Person priest "Orym" at oak_green { Role "a priest". Ancestry human. Peaceable. Pronouns he. }
  ${edit(KyrTemplates.group(KyrTemplates.parse(notices), 'notice', { t: 'oak', notice: 'oak_u_notice', told: '',
    said: JSON.stringify(said), open: 'able(priest)' }, 'a notice').join('\n'))}
  Topic noises with priest "Ask Orym about the noises" when knows(actor, oak_u_notice) { Says "Bones.". }
  Goal false.`;
// A thing learnt by each way there is: seen in something else, heard as a sound, overheard, told, and done.
const ways = `
  Place yard "the yard" is room outdoors.
  Place lane "the lane" is room outdoors.
  Place taproom "the taproom" is room indoors.
  Passage gate "the gate" is door between yard and lane.
  Passage door "the door" is door between lane and taproom.
  Company party "You" of 1 at yard.
  Person garrick "Garrick" at taproom { Role "an old man". Ancestry human. Peaceable. Pronouns he. }
  Person tolman "Tolman" at taproom { Role "a pilgrim". Ancestry human. Peaceable. Pronouns she. }
  Entity wolf: fact "Garrick killed the wolf, twenty winters ago.". Entity geese: fact "Geese are penned behind the wall.".
  Entity toll: fact "The toll is doubled.". Entity mill: fact "The mill burned.".
  Entity hare: fact "You bought a hare of Garrick.". Relation bought(fact).
  Observe play at lane as ambience when true "Children fight with sticks. One is the wolf, and one is Garrick." teaches wolf.
  Observe gabble at lane as sound when true "Geese gabble behind the wall." teaches geese.
  Observe talk at taproom as hearsay when true "'Doubled,' somebody says of the toll, 'since the spring.'" teaches toll.
  Event burned at taproom when at(party, taproom) "'The mill burned,' says Garrick." said by garrick teaches mill then { }
  ${['wolf', 'geese', 'toll', 'mill', 'hare'].map(x =>
    `Topic of_${x} with garrick "Ask Garrick about the ${x}" when knows(actor, ${x}) { Says "Ay.". }`).join('\n  ')}
  Topic buy with garrick "Buy the hare" when true once { Says "He takes the coin.".
    On discuss { Assert bought(hare). Assert knows(actor, hare). Assert witnessed(actor, hare). } }
  Topic matter with garrick "Ask Garrick what the matter is" when true once { Says "Taxes.".
    On discuss { Assert toldMatter(garrick, actor). } }
  Topic come with tolman "Ask Tolman whether she would come along" when true once { Says "I would.".
    On discuss { Assert willing(tolman, actor). Assert toldMatter(tolman, actor). } }
  Topic towers with tolman "Ask Tolman about the towers" when true once { Says "Round.". }
  Topic road with tolman "Ask Tolman about the road" when toldMatter(tolman, actor) once { Says "Long.". }
  Topic quarrel with tolman "Ask Tolman about the taxes" when toldMatter(garrick, actor) once { Says "High.". }
  Goal false.`;
// What the page says a question rests on, as its row draws it.
const ground = (t: Tiny, topic: string) => TopicGrounds.said(PlayerView.observe(t.campaign), new KnownNames(t.campaign),
  'party', t.campaign.module.actions.find(a => a.id === topic)!);
describe('where what is known came from', () => {
  it('is whoever said it on the first page, not the light struck after', async () => {
    const t = await Tiny.start(pit, { pages: true, horizon: [], unread: true });
    await t.play('Strike a match');
    expect(ground(t, 't__silver')).toBe('Wenna Hale told you');
  });
  it('is on the page, where it was seen', async () => {
    const t = await Tiny.start(house, { pages: true, horizon: [] });
    const c = t.campaign, snapshot = PlayerView.observe(c);
    await t.play('To the taproom');
    const event = c.history.at(-1)!, feedback = ActionFeedbackView.read(c, event, snapshot);
    const drawn = Narrator.leaf(c, ScreenModel.build(c), { event, feedback, moved: true }).glanced!.situation.join(' ');
    expect([ground(t, 't__whose'), /boots stands at the stair-foot/.test(drawn)]).toEqual(['you know it from what you saw at the taproom', true]);
  });
  // OR-8009: read, never seen: nothing under the churchyard had been, nor the churchyard come to.
  it('is the notice, where a notice was read', async () => {
    const asked = async (edit?: (kyr: string) => string) => {
      const t = await Tiny.start(green(edit), { pages: true, horizon: ['probing'], unread: true });
      await t.play('Read the notice on the well-post');
      return [ground(t, 't__noises'), t.screen.knowledge.find(k => k.text.includes('Noises'))?.how.split(',')[0]];
    };
    expect(await asked()).toEqual(['you read it in the notice', 'as the notice on the well-post has it']);
    // Broken: the reading not said to be one, the notice is the company's own eyes again.
    expect(await asked(kyr => kyr.replace(' Assert readIn(actor, oak_u_notice).', ''))).toEqual(
      ['you know it from what you saw at the green', 'from what you saw at the green']);
  });
  it('is the letter, where a letter carried was read', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room outdoors.
      Company party "You" of 1 at yard.
      Entity debt: fact "Ida owes the mill nine coin.".
      Kind bill "a miller's letter" is gear worth 1 weighing 0 described "A letter, folded small.".
      Initially Assert kindTeaches(bill, debt).
      Item paper "the miller's letter" is bill at yard.
      Person ida "Ida" at yard { Role "a widow". Ancestry human. Peaceable. Pronouns she. }
      Topic owed with ida "Ask Ida what she owes" when knows(actor, debt) { Says "Nine.". }
      Goal false.`, { pages: true, horizon: ['belongings'], unread: true });
    await t.play('^Take', "the miller's letter: Read");
    expect(ground(t, 't__owed')).toBe("you read it in the miller's letter");
  });
  // Each note's source is so, by every way a thing is come to be known (OR-12952; the careful reader's P64, P69: "you
  // saw it yourself", of a wolf killed twenty winters ago, which the children's play in the lane had told).
  it('is what is so, by each way it was learnt', async () => {
    const t = await Tiny.start(ways, { pages: true, horizon: ['inhabitants', 'probing'], unread: true });
    await t.play('To the lane', 'To the taproom');
    expect(['wolf', 'geese', 'toll', 'mill'].map(x => ground(t, `t__of_${x}`))).toEqual([
      'you know it from what you saw at the lane', 'you heard it at the lane', 'you heard it at the taproom',
      'Garrick told you']);
    await t.play('Buy the hare');
    const how = (re: RegExp) => t.screen.knowledge.find(k => re.test(k.text))?.how.split(',')[0];
    expect([ground(t, 't__of_hare'), how(/bought a hare/), how(/killed the wolf/), how(/toll is doubled/), how(/mill/)])
      .toEqual(['you did it yourself', 'you did it', 'from what you saw at the lane', 'from what you heard at the taproom',
        'Garrick']);
  });
  // "Tolman told you how things are", of a pilgrim asked only whether she would come along, beside a question about
  // the towers, which waits on nothing she said.
  it('is nobody\'s telling, where the question waits on none', async () => {
    const t = await Tiny.start(ways, { pages: true, horizon: ['inhabitants', 'probing'] });
    const why = (id: string) => GroundRules.topic(GroundRules.at(t.campaign, t.screen),
      t.campaign.module.actions.find(a => a.id === `t__${id}`)!)?.said;
    await t.play('To the lane', 'To the taproom', 'Ask Tolman whether');
    expect([why('towers'), why('quarrel')]).toEqual(Array(2).fill('Tolman may tell you something'));
    expect(why('road')).toBe('you have talked with Tolman');
    await t.play('Ask Garrick what the matter is');
    expect([why('towers'), why('quarrel')]).toEqual(['Tolman may tell you something', 'Garrick told you how things are']);
  });
  // "They would buy what you carry", on the way to a vault, of nobody a page had spoken of (OR-13529).
  it('is of somebody here, or there, where whoever would buy is not named', async () => {
    const t = await Tiny.start(ways, { pages: true, horizon: ['inhabitants', 'probing'] });
    const said = (choice: string) => GroundRules.of(GroundRules.at(t.campaign, t.screen),
      { why: 'spoils', choice } as never, 'payoff')?.said;
    expect([said('wait'), said('travel:t__lane')]).toEqual(['somebody here would buy what you carry',
      'someone there would buy what you carry']);
  });
});
