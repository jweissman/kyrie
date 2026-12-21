import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { ScreenModel } from '../../src/ui/screen-model';
import { SceneModel } from '../../src/presentation/scene';
import { Attending } from '../../src/presentation/attending';
import { TalkStage } from '../../web/reader/stage/talk-stage';
import { Attested_ } from '../support/attested';

// A likeness marked for knowledge has a reply drawn so (the owner's player report, 12 November: a blue pip on a
// person, and no blue reply among what could be said): what would tell the company something is typed by what its
// action makes so, that the company knows a fact; the reply the glance found it in carries knowledge's mark, and one
// it did not is plain (E185: a salter with no pip had had every reply blue). test/signal-inside holds the chain. A
// merchant who sells a lantern and has heard where the old quarry's key is (OR-7494: kahitude's merchant had drawn
// a whole country for it).
const shop = `
  Place shop "the store" is room at 0, 0.
  Person tuck "Tuck" at shop { Role "a merchant". Ancestry human. Peaceable. Pronouns he.
    Sells lantern for 7 coin from 2. }
  Entity key_where: fact "The quarry key hangs in the corn-store.".
  Entity key_talk: source "the quarry key".
  Initially Assert knows(tuck, key_where). Initially Assert testimony(tuck, key_talk).
  Initially Assert reveals(key_talk, key_where). Initially Assert noticeable(key_talk). Initially Assert at(key_talk, shop).
  Initially Assert established(key_where).
  Company party "You" of 1 at shop.
  Goal false.`;
describe('what someone would tell', () => {
  it('asks for news by the source of the testimony and learns the fact it reveals', async () => {
    const t = await Tiny.start(shop + ' Initially Assert hearsay(key_talk).', { horizon: ['services', 'discovery'] });
    const tuck = SceneModel.build(t.screen).subjects.find(x => x.id === 't__tuck')!;
    const ask = Attending.all(tuck.choices).find(c => c.does === 'ask')!;
    expect(ask.label).toBe('Ask for news');
    expect(ask.binds?.topic).toBe('t__key_talk');
    await t.perform(ask.command!);
    expect(t.campaign.world.related('knows', 'party').some(f => f.args[1] === 't__key_where')).toBe(true);
  });
  it('is typed by what it teaches, and drawn so among the replies', async () => {
    const t = await Tiny.start(shop, { horizon: ['services', 'discovery'] });
    const tuck = SceneModel.build(ScreenModel.build(t.campaign)).subjects.find(x => x.id === 't__tuck')!;
    const all = Attending.all(tuck.choices);
    const asks = all.filter(c => /^ask\(/.test(c.command ?? ''));
    expect(asks.length).toBeGreaterThan(0);
    expect(asks.every(c => c.teaches)).toBe(true);
    // And a trade with him, which tells the company nothing, is not (his wares, haggled over: no coin, no buying).
    const buy = all.find(c => /^(?:buy_item|haggle_wares)\(/.test(c.command ?? ''));
    expect(buy).toBeDefined();
    expect(buy?.teaches).toBeUndefined();
    const draw = { index: new Map(), open: new Set(), app: { state: {}, numbered: new Map() } } as unknown as Parameters<typeof TalkStage.Reply>[0]['draw'];
    const marked = renderToStaticMarkup(createElement(TalkStage.Reply, { choice: asks[0]!, draw, leaves: Attested_.leaves(['knowledge']) }));
    expect(marked).toContain('data-aspects="knowledge"');
    expect(marked).toContain('var(--tone-blue)');
    // One the atlas does not mark carries no tone: its indicator is the neutral line every row has (OR-188).
    const plain = renderToStaticMarkup(createElement(TalkStage.Reply, { choice: asks[0]!, draw }));
    expect(plain).not.toContain('var(--tone-');
    expect(plain).toContain('row-mark neutral');
  });
});
