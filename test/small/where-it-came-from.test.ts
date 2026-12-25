import { describe, expect, it } from 'bun:test';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';
import { KnownNames } from '../../src/presentation/known-names';
import { PlayerView } from '../../src/presentation/player-view';
import { TopicGrounds } from '../../src/ui/topic-grounds';
import { Tiny } from '../support/tiny';
import { KyrTemplates } from '../../src/world/kyr-template';
import notices from '../../data/generation/town/notice.kyrt' with { type: 'text' };

// A question's ground names who or what gave it (OR-10877; careful-reader-v3-8, #28-#30, #105): what someone said in
// the dark on a life's first page is their word, though the first act changed what stood there, and a thing seen is
// told on the page before a question says it was "seen for yourself".
const pit = `
  Place pit "the pit" is room at 0, 0 indoors.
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
  Place lane "the lane" is room at 0, 0 indoors.
  Place taproom "the taproom" is room at 0, 1 indoors.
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
  Place oak_green "the green" is room at 0, 0 outdoors.
  Company party "You" of 1 at oak_green.
  Person priest "Orym" at oak_green { Role "a priest". Ancestry human. Peaceable. Pronouns he. }
  ${edit(KyrTemplates.group(KyrTemplates.parse(notices), 'notice', { t: 'oak', notice: 'oak_u_notice', told: '',
    said: JSON.stringify(said), open: 'able(priest)' }, 'a notice').join('\n'))}
  Topic noises with priest "Ask Orym about the noises" when knows(actor, oak_u_notice) { Says "Bones.". }
  Goal false.`;
// What the page says a question rests on, as its row draws it.
const ground = (t: Tiny, topic: string) => TopicGrounds.said(PlayerView.observe(t.campaign), new KnownNames(t.campaign),
  'party', t.campaign.module.actions.find(a => a.id === topic)!);
describe('where what is known came from', () => {
  it('is whoever said it on the first page, not the light struck after', async () => {
    const t = await Tiny.start(pit, { pages: true, horizon: [] });
    await t.play('Strike a match');
    expect(ground(t, 't__silver')).toBe('Wenna Hale told you');
  });
  it('is on the page, where it was seen', async () => {
    const t = await Tiny.start(house, { pages: true, horizon: [] });
    const c = t.campaign, snapshot = PlayerView.observe(c);
    await t.play('To the taproom');
    const event = c.history.at(-1)!, feedback = ActionFeedbackView.read(c, event, snapshot);
    const drawn = Narrator.leaf(c, ScreenModel.build(c), { event, feedback, moved: true }).glanced!.situation.join(' ');
    expect([ground(t, 't__whose'), /boots stands at the stair-foot/.test(drawn)]).toEqual(['seen for yourself', true]);
  });
  // OR-8009: read, never seen: nothing under the churchyard had been, nor the churchyard come to.
  it('is the notice, where a notice was read', async () => {
    const asked = async (edit?: (kyr: string) => string) => {
      const t = await Tiny.start(green(edit), { pages: true, horizon: ['probing'] });
      await t.play('Read the notice on the well-post');
      return [ground(t, 't__noises'), t.screen.knowledge.find(k => k.text.includes('Noises'))?.how.split(',')[0]];
    };
    expect(await asked()).toEqual(['read in the notice', 'as the notice on the well-post has it']);
    // Broken: the reading not said to be one, the notice is the company's own eyes again.
    expect(await asked(kyr => kyr.replace(' Assert readIn(actor, oak_u_notice).', ''))).toEqual(['seen for yourself', 'you saw it']);
  });
  it('is the letter, where a letter carried was read', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room at 0, 0 outdoors.
      Company party "You" of 1 at yard.
      Entity debt: fact "Ida owes the mill nine coin.".
      Kind bill "a miller's letter" is gear worth 1 weighing 0 described "A letter, folded small.".
      Initially Assert kindTeaches(bill, debt).
      Item paper "the miller's letter" is bill at yard.
      Person ida "Ida" at yard { Role "a widow". Ancestry human. Peaceable. Pronouns she. }
      Topic owed with ida "Ask Ida what she owes" when knows(actor, debt) { Says "Nine.". }
      Goal false.`, { pages: true, horizon: ['belongings'] });
    await t.play('^Take', "the miller's letter: Read");
    expect(ground(t, 't__owed')).toBe("read in the miller's letter");
  });
});
