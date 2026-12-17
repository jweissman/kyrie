import { beforeAll, describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { Pursuit } from '../src/session/pursuit';
import { QuestionMenu } from '../src/frame/question-menu';
import { Act } from '../web/reader/stage/act';
import { Wayfinder } from '../web/reader/stage/wayfinder';
import type { AppState, ReaderApp } from '../web/reader/reader-app';
import { Glanced } from './support/glanced';
import { DrawnWorld } from '../src/composition/drawn-world';
import { Journey } from '../src/session/journey';
import { Played } from './support/played';

// The page as Go… sees it, where the company stands now.
class Page {
  constructor(public state: AppState) {}
  static at(g: Glanced): Page {
    return new Page({ frame: g.frame(), view: 'here', open: [], cursor: 0, member: '' } as unknown as AppState);
  }
  get menu() { return QuestionMenu.drawn(this.state.frame, 'here', this.state.open); }
  get app(): ReaderApp { return this as unknown as ReaderApp; }
  ways() { return Wayfinder.ways(this.app); }
  chosen() { return Wayfinder.chosen(this.app, this.ways()); }
  // What the sheet says of the way chosen: what it is to your aims, and its name.
  said(): string[] {
    const html = renderToStaticMarkup(createElement(Wayfinder.View, { app: this.app, draw: Act.draw(this.app) }));
    const preview = /<aside class="wf-preview"[\s\S]*?<\/aside>/.exec(html)?.[0] ?? '';
    return [/class="wf-aim[^"]*">([^<]*)</.exec(preview)?.[1] ?? '', /<h3>([^<]*)<\/h3>/.exec(preview)?.[1] ?? ''];
  }
}

// The fresh playtest of 7 November, in Karir: the priest's crypt job named the crypt under the churchyard, and Go…
// never named the churchyard (it sat in the waterside quarter, folded into the quarter's one row, unmarked); from the
// shrine the aim's mark led to the landing, the first leg of the way round, and at the landing nothing was marked; and
// in the chandlery the corn-store of another aim stood alone as "your aim" under "Following: the crypt". A place an
// aim names is findable from Go…: listed by its own name where it lies in another quarter, the aim followed's way
// chosen first and called your aim, another aim's called so.
// The priest's job taken in kite and followed, by Sable the cleric at the level given.
async function taken(level: number): Promise<Glanced> {
  const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared,
    { origin: 'wanderer', party: [{ name: 'Sable', raceId: 'catfolk', classId: 'cleric', level } as never] });
  const g = Glanced.of(await PlaySession.start(w.path, 'kite', w.source));
  // About the town first, as a newcomer would go, so that its ways are known: the market, the waterside, the edge.
  for (const p of ['s1_chandlery', 's1_reedbeds', 's1_fields', 's1_scriv']) { await g.to(`region__${p}`); }
  // Then the priest's job taken, as a player takes it: the churchyard seen for oneself, and the priest asked
  // (OR-370: a job is asked after only by one who has heard of it, or seen its trouble); the crypt key, and the aim
  // (kite's churchyard has the bone-pickers). Not by the notice here: read, its other jobs are leads to their
  // givers, on the market-place, and this spec is of the one aim's ways.
  await g.to('region__s1_u_yard');
  await g.to(g.s.campaign.world.one('at', 'region__s1_priest')!);
  await Played.leg(g.s, 'region__s1_u_pickers_job_ask');
  await g.to('region__s1_chandlery');
  // Followed, as the playtester followed it in the Notes.
  Pursuit.follow(g.s.campaign, 'region__s1_u_pickers_job_aim');
  return g;
}

// Re-premised 7 December: since OR-7700 (where help is the aim's step, the help alone is gold), Sable alone at level 1
// reckons the bone-pickers beyond her and the gold goes to Ide Godsell, not the churchyard; the contract here is the
// aim's place found and chosen from Go… where help is not the step, so Sable comes at level 3, the fight within reach.
describe('Go… and the places the aims name', () => {
  let g: Glanced;
  beforeAll(async () => { g = await taken(3); }, 120000);

  it('from the shrine, lists the churchyard itself and chooses it, not a first leg toward it', async () => {
    await g.to('region__s1_shrine');
    const page = Page.at(g), yard = page.ways().find(w => w.name === 'the churchyard');
    // The churchyard is the market-place's own, as the shrine is (ways follow topology, OR-8098: a churchyard by its
    // shrine, not the waterside's), so it is listed among the places of the quarter the company stands in.
    expect(yard?.group).toMatch(/^In /);
    expect([yard?.aim, page.chosen()?.name]).toEqual(['followed', 'the churchyard']);
    expect(page.ways().find(w => w.name === 'the waterside')?.holds ?? []).not.toContain('region__s1_u_yard');
    // The aim followed goes by the walk to the churchyard, and by nothing else.
    expect(g.glance.following).toEqual(['travel:region__s1_u_yard']);
    expect(page.said()).toEqual(['Your aim', 'The churchyard']);
  }, 60000);

  it('from the market-place, marks the churchyard\'s own way, not only its quarter', async () => {
    await g.to('region__s1_green');
    const page = Page.at(g);
    expect(page.ways().filter(w => w.aim).map(w => [w.name, w.aim])).toEqual([['the churchyard', 'followed']]);
    expect(page.chosen()?.c.command).toMatch(/^go\(.*region__s1_u_yard\)$/);
  }, 60000);

  // The shops are off the market street now, in its quarter (ways follow topology, OR-8098), and the market-place,
  // where another aim's giver is, is listed by its quarter's name among the town's further places.
  it('in a shop off the market-place, says your aim of the crypt\'s way and another aim of another\'s', async () => {
    await g.to('region__s1_chandlery');
    const page = Page.at(g), aimed = page.ways().filter(w => w.aim);
    expect(aimed.map(w => [w.name, w.aim])).toEqual([['the churchyard', 'followed'], ['the market-place', 'held']]);
    expect(page.said()).toEqual(['Your aim', 'The churchyard']);
    page.state = { ...page.state, hovered: aimed[1]!.c.id };
    expect(page.said()[0]).toBe('Another aim');
  }, 60000);

});

// The old premise, a lone cleric at level 1: the bone-pickers' fight is beyond her, the help is the step, and on the
// market-place the one gold row is Ide Godsell's, no way toward the churchyard gilded beside it (OR-7700).
describe('Go… where help is the aim\'s step', () => {
  it('on the market-place, gilds the talk with Ide Godsell alone, not the churchyard\'s way', async () => {
    const g = await taken(1);
    await g.to('region__s1_green');
    const c = g.glance.continuance;
    expect(c && 'witness' in c ? c.witness : undefined).toBe('region__s1_u_hand#talk');
    expect([g.glance.following, Page.at(g).ways().filter(w => w.aim === 'followed')]).toEqual([undefined, []]);
  }, 120000);
});

// A place an aim names, followed or not: the old quarry pit, given with its key and its job at the inn, sat folded in
// the edge of town's one row until its aim was followed from the Notes (Mission 20's fourth round, F 43).
describe('Go… and a place an aim names, not followed', () => {
  it('lists the old quarry pit by its own name once its job is given', async () => {
    const j = Journey.of(await DrawnWorld.start('kahitude', { origin: 'wanderer',
      party: [{ name: 'Rangrim', raceId: 'dwarf', classId: 'warrior' }] }, NodeBundleSource.shared));
    // The notice read first: the job is asked after only by one who has heard of it (OR-370).
    await j.play('>s1_green', 'Read the notice', '>s1_taproom', 'about the old quarry');
    expect(Page.at(Glanced.of(j.session)).ways().map(w => w.name)).toContain('the old quarry pit');
  }, 120000);
});
