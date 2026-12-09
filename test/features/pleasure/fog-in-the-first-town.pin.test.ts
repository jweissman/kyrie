import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Presence } from '../../../src/presentation/presence';
import { Runner, type Said } from '../../../src/cli/runner';
import { ScreenModel } from '../../../src/ui/screen-model';
import { RunnerFind } from '../../support/runner-find';
import { Glanced } from '../../support/glanced';
import { MenuTree } from '../../../src/frame/menu-tree';
import { EngagedRows } from '../../support/engaged-rows';
import { ModuleWriter } from 'kyr-lang';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Pleasure › Fog in the first town (the arcana's first
// proof: "one table at the first town's inn"; register OR-2582; doc/design/arcana-2026-11-29.md). In the reference
// game (s0), the first town has no inn: whoever comes out of the woods comes first to Trader 2's house, to the fire,
// and Morwen Ashlock deals there (ReferenceSettlement.table). Sat down to, the hand is the whole frame, the engine
// saying the table as it stands for every client to draw. A whole world: CI's suite, away from the push lane.
const rows = (s: Said) => [...s.offer.primary, ...s.offer.rest].flatMap(o => [o, ...o.opens ?? []]).map(o => o.label);
describe('Pleasure › Fog in the first town', () => {
  it('is dealt at the fire in the house where the woods\' finds are sold, through the four', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/thief/Wenna']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    let s = await RunnerFind.act(r, r.said(), /^To Finnan's house/);
    expect(rows(s).some(l => /^Sit down across from Morwen Ashlock/.test(l))).toBe(true);
    // The reading is offered once a hand has been sat out: the first visit offers the hand alone.
    expect(rows(s).some(l => /^Ask Morwen Ashlock to read the old cards/.test(l))).toBe(false);
    s = await RunnerFind.act(r, s, /^Sit down across from Morwen Ashlock/);
    expect(ScreenModel.build(c).engaged?.table).toEqual({ mine: 0, hers: 0, theirs: 'magician', carried: [] });
    expect(rows(s).filter(l => /^(Play the trick|Watch her hands|Cheat back|Lay your cards)/.test(l))).toHaveLength(4);
  }, 120000);
  // OR-6160 (the owner's play, 1 December: a soft-lock at the table): the four had been "the cards on the window
  // table", the way to the landing and the character, none of the hand's moves among them, and the Spectrum's table
  // drew those rows and nothing they opened. Sat down to, the hand's moves are the four, by their commands, for every
  // client; no row of the question does nothing; the way out is a deliberate page further, and walks out on the hand
  // to where it says.
  it('is played from the four, every row doing something, and left where the way out says (OR-6160)', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/thief/Wenna']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    let s = await RunnerFind.act(r, r.said(), /^To Finnan's house/);
    s = await RunnerFind.act(r, s, /^Sit down across from Morwen Ashlock/);
    expect(s.offer.primary.map(o => o.label).filter(l => /^(Play the trick|Watch her hands|Cheat back|Lay your cards)/
      .test(l))).toHaveLength(4);
    const frame = Glanced.of(journey.session).frame(), first = MenuTree.question(frame, journey.session.focus).place!;
    expect(first.rows.slice(0, 4).every(x => /_cards_(straight|watch|cheat|lay)\(/.test(x.command ?? ''))).toBe(true);
    expect(EngagedRows.idle(frame)).toEqual([]);
    const later = MenuTree.question(frame, { kind: 'place', page: 1 }).place!;
    expect(later.rows.map(x => x.label)).toContain('To the landing at Oakhythe');
    s = await RunnerFind.act(r, s, /^To the landing at Oakhythe/);
    expect(ScreenModel.build(c).engaged).toBeUndefined();
    expect(ScreenModel.build(c).place.id).toBe('region__s1_green');
  }, 120000);
});
// The owner's town encounters of 6 December (uneasy.kyrt; doc/design/teleplays/town-antlers.md),
// played in the same first town by the rows a player sees: each found by noticing or asking, each ending in a change
// the world keeps. A whole world each, so here beside the table's, in CI's suite.
const said = (r: Runner) => r.said() as Said;
const text = (s: Said) => s.scene.lines.join(' ').replace(/[‘’]/g, "'");
describe('Pleasure › The antler tavern (a Fun Friday)', () => {
  it('asks the room made over one way, keeps it, and takes the company after the elk next morning', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/ranger/Wenna']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    let s = await RunnerFind.act(r, said(r), /^To Finnan's house/);
    // Asked by its row, or by his talk where it is one of the four led for it, which asks it at one press (FourAsks,
    // OR-2324): since the aim to ask Finnan folds into his talk (OR-8069), Oswy's talk is one of the four.
    s = await RunnerFind.act(r, s, /^(Ask Oswy Hart about the antlers|Talk to Oswy Hart$)/);
    expect(text(s)).toContain("The seventeenth isn't delighting nobody.");
    s = await RunnerFind.act(r, s, /^To the bare room over the taproom/);
    s = await RunnerFind.act(r, s, /^Ask Bet Hart what the room should be/);
    expect(text(s)).toContain('A room, not a forest!');
    s = await RunnerFind.act(r, s, /^Wash the walls green/);
    expect(c.world.one('state', 'region__s1_ant_room')).toMatch(/greenwood$/);
    // No hunt before the morning after (re-premised 6 December, town-1210: asked of Oswy in the taproom from first
    // light, no rule moving him to the woods' edge, which the golden walk's reads had paid for on every turn).
    s = await RunnerFind.act(r, s, /^Out to Finnan's house/);
    expect(rows(s).some(l => /^Go after the elk/.test(l))).toBe(false);
    s = await RunnerFind.act(r, s, /^Wait until dark/);
    s = await RunnerFind.act(r, s, /^Wait until first light/);
    const food = () => c.world.number(ModuleWriter.call('quantity', 'party', 'rations'));
    const before = food();
    s = await RunnerFind.act(r, s, /^Go after the elk with Oswy Hart/);
    const got = text(s);
    expect(got.includes('four days of smoked venison') ? food() - before : 4).toBe(4);
    expect(/smoked venison|Twig!/.test(got)).toBe(true);
  }, 180000);
});
describe('World › The fading folk hero', () => {
  it('is found by asking, and the secret kept once the wolves are down pays and shows on the green', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Aud']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    const coin = () => c.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    let s = await RunnerFind.act(r, said(r), /^To Finnan's house/);
    // Finnan is asked once Garrick has told his own tale (6 December, town-1210).
    s = await RunnerFind.act(r, s, /^Ask Garrick Thorne about the Blackwater wolf/);
    s = await RunnerFind.act(r, s, /^Ask Finnan about Garrick Thorne/);
    expect(text(s)).toContain('His fingers shake so, he drinks with two.');
    s = await RunnerFind.act(r, s, /^Ask Garrick Thorne about his hand/);
    expect(text(s)).toContain('Twelve coin, and not a word to the children.');
    c.commitWorld(c.world.apply([{ kind: 'retract', call: ModuleWriter.call('able', 'region__s1_th_wolves') }]));
    const before = coin();
    s = await RunnerFind.act(r, said(r), /^Give Garrick Thorne the pelts/);
    expect(coin()).toBe(before + 12);
    // And Time, a card of the lesser arcana (OR-8179), laid on the coins.
    expect(c.world.test(ModuleWriter.call('holding', 'party', 'lesser_time'))).toBe(true);
    s = await RunnerFind.act(r, s, /^To the landing/);
    expect(text(r.said('look') as Said)).toContain("Two wolf pelts hang on Garrick Thorne's door");
  }, 180000);
  // Told, the legend is shaken by belief's own law, not a flag of the encounter's: the children heard that his hand
  // shakes (the corpus thread, doc/design/worked-example-2026-12-10-fading-hero.md), and the bargain is broken unpaid.
  it('told, shakes the children\'s legend by what they heard, and pays nothing', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Aud']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    const coin = () => c.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    let s = await RunnerFind.act(r, said(r), /^To Finnan's house/);
    s = await RunnerFind.act(r, s, /^Ask Garrick Thorne about the Blackwater wolf/);
    s = await RunnerFind.act(r, s, /^Ask Finnan about Garrick Thorne/);
    s = await RunnerFind.act(r, s, /^Ask Garrick Thorne about his hand/);
    s = await RunnerFind.act(r, s, /^To the landing/);
    c.commitWorld(c.world.apply([{ kind: 'retract', call: ModuleWriter.call('able', 'region__s1_th_wolves') }]));
    const before = coin();
    s = await RunnerFind.act(r, said(r), /^Tell the children on the green the truth/);
    expect(text(s)).toContain("'It wasn't Garrick?' says Wat");
    expect(c.world.number(ModuleWriter.call('conviction', 'region__s1_th_wat', 'region__s1_th_hero'))).toBe(1);
    expect(c.world.test(ModuleWriter.call('reasoned', 'region__s1_th_wat', 'region__s1_th_hero'))).toBe(true);
    expect(coin()).toBe(before);
    // The green shows it: the door shut, the wolf game no longer played (what is sensed there, whether or not the
    // look has room to say it).
    const sensed = Presence.sensed(Presence.stand(c, 'party')).map(o => o.id);
    expect(sensed).toContain('region__s1_th_truth');
    expect(sensed).not.toContain('region__s1_th_play');
  }, 180000);
});
describe('World › The Wizard of the Wicks', () => {
  it('is found by the wax under his door, and cleaning his waxworks gives the Wick, which lends augury', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Aud']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    let s = await RunnerFind.act(r, said(r), /^To the landing/);
    s = await RunnerFind.act(r, s, /^To the Wizard of the Wicks' shop/);
    s = await RunnerFind.act(r, s, /^Offer the Wizard of the Wicks a hand/);
    s = await RunnerFind.act(r, s, /^Stoke the stove/);
    for (let i = 0; i < 8 && rows(s).some(l => /^Scrape the soft wax/.test(l)); i++) {
      s = await RunnerFind.act(r, s, /^Scrape the soft wax/);
    }
    for (let i = 0; i < 8 && rows(s).some(l => /^Search the cabinets/.test(l)); i++) {
      s = await RunnerFind.act(r, s, /^Search the cabinets/);
    }
    expect(text(s)).toContain('the mother of them all');
    expect(c.world.test(ModuleWriter.call('holding', 'party', 'the_wick'))).toBe(true);
  }, 180000);
});
