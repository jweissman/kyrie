import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuCensus } from '../support/menu-census';
import { PageCensus } from '../support/page-census';
import { EngineHost } from '../../web/engine/engine-host';
import { PlaySession } from '../../src/session/play-session';
import { LensQuestion } from '../../src/frame/lens-question';
import { QuestionMenu } from '../../src/frame/question-menu';
import { RailMarks } from '../../src/frame/rail-marks';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';
import type { ReaderApp } from '../../web/reader/reader-app';
import { Explorer } from '../../web/reader/stage/explorer';
import { LensHeld } from '../../web/reader/stage/lens-held';

// A lens chosen stays chosen (OR-8539; the owner, 13 December: lens selections "are lost when the screen changes or an
// act is done; they are part of the HUD, not the scene"): the session's, as what is attended is, so that every frame
// says it, whatever is done and wherever the company goes, and a game taken up again; until the player puts it away.
const lane = `
  Place yard "the yard" is room outdoors.
  Place byre "the byre" is room.
  Place loft "the loft" is room.
  Passage gate "the gate" is path between yard and byre.
  Passage ladder "the ladder" is path between byre and loft.
  Company party "You" of 1 at yard.
  Thing cart "a cart" at yard { State laden "A cart stands laden.". State empty "The cart is empty.".
    Change unload "Unload the cart" from laden to empty. }
  Thing crib "a crib" at loft { State full "A crib of hay.". State bare "The crib is bare.".
    Change strew "Strew the hay" from full to bare. }
  Goal false.`;
const fell = `
  Place fell "the fell" is room outdoors. Place forge "the forge" is room. Place cellar "the cellar" is room.
  Passage track "the track" is path between fell and forge. Passage steps "the steps" is path between fell and cellar.
  Company party "You" of 1 at fell.
  Thing stone "the stone lying apart" at fell {
    Marvel. Tries listening. State still "One stone lies apart.". }
  Entity heard: fact "The stone hums low.".
  Observe hums near stone when tried(stone, listening) "With your ear on it, the stone hums low." teaches heard.
  Person smith "Marian Brook" at forge { Role "the smith". Ancestry human. Peaceable. }
  Entity hailed: fact "Marian Brook has something to ask.".
  Rule hails when at(party, forge) and not knows(party, hailed) says "'I have something to ask you,' says Marian Brook." said by smith teaches hailed { }
  Entity asked: fact "Marian Brook wants a lantern taken down.".
  Objective hear when knows(party, hailed) until knows(party, asked) toward smith "Hear what Marian Brook has to ask.".
  Topic asks with smith "Ask what it is" when knows(actor, hailed) once { Says "'Will you take a lantern down?'".
    On discuss { Assert knows(actor, asked). } }
  Goal false.`;
// The page over the engine's own host: the state a lens reads, each frame settled as the page settles it.
class Page {
  lens?: ReaderApp['lens'];
  state: Record<string, unknown> = { open: [], keyed: false, cursor: 0 };
  readonly engine: { request: (r: Parameters<EngineHost['handle']>[0]) => Promise<unknown> };
  constructor(private readonly host: EngineHost, frame: Frame) {
    this.engine = { request: this.host.handle.bind(this.host) };
    this.framed(frame);
  }
  get app(): ReaderApp { return this as unknown as ReaderApp; }
  get frame(): Frame { return this.state.frame as Frame; }
  get menu() { return QuestionMenu.drawn(this.frame, 'here', []); }
  get on(): unknown { return this.state.exploring; }
  setState(s: Record<string, unknown>) { this.state = { ...this.state, ...s }; }
  framed(frame: Frame) { this.setState({ frame, exploring: undefined, open: [] }); LensHeld.told(this.app); }
  async does(label: string) {
    const { place, resting } = this.frame.question!, all = [...place!.rows, ...MenuTree.opened(resting!, []).choices];
    const c = all.find(x => x.label.includes(label) && x.command)!;
    this.framed(await this.host.handle({ kind: 'perform', command: c.command! }) as Frame);
  }
}
const begun = async () => {
  const t = await Tiny.start(lane, { horizon: ['probing'] }), host = new EngineHost(() => undefined);
  return { t, page: new Page(host, host.adopt(t.session)) };
};
describe('a lens chosen', () => {
  it('stays chosen across an act, a walk and a game taken up again, till it is put away', async () => {
    const { t, page } = await begun();
    Explorer.open(page.app, 'go');
    expect([page.on, t.session.lens]).toEqual(['go', 'places']);
    await page.does('Unload the cart');
    expect([page.on, page.frame.question?.lens]).toEqual(['go', 'places']);
    await page.does('To the byre');
    expect([page.frame.screen.place.name, page.on]).toEqual(['the byre', 'go']);
    // Every client reads it on the rail as the engine lists it.
    expect(RailMarks.on(RailMarks.of(page.frame))).toBe('compass');
    const kept = JSON.parse(JSON.stringify(t.session.checkpoint())) as ReturnType<PlaySession['checkpoint']>;
    const host = new EngineHost(() => undefined), again = PlaySession.resume(kept);
    expect(new Page(host, host.adopt(again)).on).toBe('go');
    Explorer.open(page.app, undefined);
    expect([page.on, t.session.lens]).toEqual([undefined, undefined]);
    await page.does('To the loft');
    expect(page.on).toBeUndefined();
  });
  it('is drawn wherever it holds something, and is still the player\'s past a place where it holds nothing', async () => {
    const { t, page } = await begun();
    Explorer.open(page.app, 'look');
    await page.does('To the byre');
    expect([page.on, t.session.lens]).toEqual([undefined, 'things']);
    await page.does('To the loft');
    expect(page.on).toBe('look');
  });
  // Carried on by itself, it takes nothing from what is told of a place just come to: the place had been told by its
  // first paragraph alone and nobody said to be there, to whoever walked on by the compass (the nightly of 28 December:
  // the Withies told without Wick, the chart table without its millpond of glass). Turned on by the hand, over what has
  // been read, it still has the room.
  it('leaves a place just come to told whole, and takes the room only where the player turns it on there', async () => {
    const { page } = await begun(), told = () => {
      const question = { ...page.frame.question!, told: [{ kind: 'setting' as const, lines: ['A low byre.'],
        presence: ['Wat the carter sits on a pail.'], held: [] }] };
      return MenuCensus.html({ ...page.frame, question }, { exploring: 'go', open: [],
        ...page.state.carried ? { carried: true } : {} });
    };
    Explorer.open(page.app, 'go');
    expect(LensHeld.brief(page.app)).toBe(true);
    await page.does('To the byre');
    expect([page.on, LensHeld.brief(page.app)]).toEqual(['go', false]);
    expect(told()).toContain('Wat the carter sits');
    Explorer.open(page.app, undefined);
    Explorer.open(page.app, 'go');
    expect(LensHeld.brief(page.app)).toBe(true);
    expect(told()).not.toContain('Wat the carter sits');
  });
  // Two blind plays of 1 January (OR-14231): a stone listened at under Look left one row, a walk of two hours for a
  // light, the ways down and back gone; and no row answered a smith who had something to ask, until Escape.
  it('leaves the ways on the page when its last thing is done, and a word with who has just spoken', async () => {
    const t = await Tiny.start(fell, { horizon: ['probing'] });
    const host = new EngineHost(() => undefined), page = new Page(host, host.adopt(t.session));
    Explorer.open(page.app, 'look');
    await page.does('ear to the stone');
    // Left open over what was done in it, as the page leaves it where the company stays (ReaderApp.keeps).
    page.setState({ exploring: 'look' });
    Explorer.settle(page.app);
    expect([page.on, t.session.lens]).toEqual([undefined, 'things']);
    const kept = (lens: 'places' | 'things') => page.frame.question!.lenses![lens]!
      .levels[LensQuestion.first]!.rows.map(r => r.id);
    Explorer.open(page.app, 'go');
    await page.does('To the forge');
    expect([page.frame.screen.place.name, page.on]).toEqual(['the forge', 'go']);
    expect(kept('places')).toContain('t__smith#talk');
  });
  it('gives way to the place\'s own page turned to: one lens at a time', async () => {
    const { t, page } = await begun();
    Explorer.open(page.app, 'go');
    await t.session.command({ key: 'focus:page:1', quiet: true });
    expect(t.session.lens).toBeUndefined();
  });
  // The character opened from the person lens: its way back is to the scene, the lens put away behind it; it had come
  // to the lens's own page, "Your character" and Back, and a second Back (careful-reader-v3-11, P45).
  it('goes back to the scene itself from the character opened by Yourself', async () => {
    const t = await Tiny.start(lane, { horizon: ['probing'] }), host = new EngineHost(() => undefined);
    const first = host.adopt(t.session), lens = first.question!.place!.self!;
    const on = await host.handle({ kind: 'perform', command: lens.command! }) as Frame;
    expect(on.question!.place!.self!.on).toBe(true);
    const app = PageCensus.app(on), set: Promise<unknown>[] = [];
    Object.assign(app, { setState: (s: object) => { Object.assign(app.state, s); }, engine: { request: (r: never) => {
      const said = host.handle(r); set.push(said); return said; } } });
    expect(on.question!.place!.rows.map(r => r.command)).toContain('view:hero');
    app.show('hero');
    await Promise.all(set);
    await Promise.resolve();
    expect(app.state.view).toBe('hero');
    app.show('here');
    expect([app.state.view, app.state.frame!.question!.place!.self!.on]).toEqual(['here', false]);
    expect(app.state.frame!.question!.place!.rows.map(r => r.id)).toEqual(first.question!.place!.rows.map(r => r.id));
  });
});
