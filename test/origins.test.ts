import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { Undertakings } from '../src/presentation/undertakings';
import { PlayerView } from '../src/presentation/player-view';
import { ModuleWriter, type Change, type World } from 'kyr-lang';
import { ScreenModel } from '../src/ui/screen-model';
import { Narrator } from '../src/presentation/narrator';
import { ActionFeedbackView } from '../src/presentation/action-feedback';
import { Origins } from '../src/world/origins';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { SettlementWriter } from '../src/world/settlement-writer';
import type { CombatEvent } from '../src/model';
import type { CreatureStore } from '../src/creature-store';
import { Played } from './support/played';
import { Called } from './support/called';

// One person comes into a generated country with a reason of their own, and the country knows them by it. a1 holds
// the drover who did not come home, so a protagonist may be his child: his wife is their mother, his son their brother,
// and they say other things to one of their own. A protagonist may instead owe a merchant fifty coin by market day,
// and be refused when the day passes; or carry a letter to a priest.
class Opening {
  static readonly fever = 'test/fixtures/fever/library.json';
  static readonly wenna = { name: 'Wenna', raceId: 'human' as const, classId: 'warrior' as const };
  // library: where a test is of one going-on, a library that holds it (test/fixtures; OR-10361).
  static async start(origin: string, seed = 'a1', library?: string) {
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared,
      { origin, party: [this.wenna], ...library ? { library } : {} });
    return PlaySession.start(w.path, seed, w.source);
  }
  static async world(origin: string, backgroundId: string): Promise<[string, string, NodeBundleSource]> {
    const w = await WorldAssembler.assemble('a1', NodeBundleSource.shared, { origin, party: [{ ...this.wenna, backgroundId }] });
    return [w.path, 'a1', w.source as NodeBundleSource];
  }
  // Coin in the protagonist's purse, as the world reads it after a moment.
  static async purse(s: PlaySession, gold: number) {
    const store = (s.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire(s.campaign.state.partyIds);
    try { lease.creatures[0]!.state.gold = gold; lease.commit(lease.creatures); } finally { lease.release(); }
    await Played.leg(s, 'wait');
  }
  // What the world now holds besides (a fact learnt elsewhere).
  static grant(s: PlaySession, changes: Change[]) {
    const c = s.campaign as unknown as { world: World; commit(w: World): void };
    c.commit(c.world.apply(changes));
  }
  // The experience a choice gave, by what it was for, once over the company.
  static seen(event: { combat: CombatEvent[] }): string[] {
    return [...new Set(event.combat.filter(e => e.type === 'gain' && e.detail.startsWith('experience: '))
      .map(e => (e as { detail: string }).detail))];
  }
  // A choice by its words or its command (the way into a settlement is go(…, …_green) whatever its heart is called).
  static async take(s: PlaySession, pattern: RegExp) {
    const c = PlayerView.choices(s.campaign).find(x => pattern.test(x.choice.name) || pattern.test(x.choice.id));
    if (!c) { throw new Error(`No choice like ${pattern}`); }
    return Played.leg(s, c.choice.id);
  }
}

// OR-8722, 19 December: the first country's places named in Common, its names re-pinned on purpose (Lowmouth is
// Riverview).
describe('an origin', () => {
  it('is offered only where the country holds what it needs', async () => {
    const w = await WorldAssembler.assemble('a1', NodeBundleSource.shared);
    const offered = Origins.choices(await Origins.load(NodeBundleSource.shared), w.report.region, w.report.placements,
      CanonVocabulary.context());
    // a1 holds the fever since OR-10361's keyed draw (the quarrel before it), and so the herb-wife's errand.
    expect(offered.map(o => o.id)).toEqual(['kin', 'order', 'debt', 'herbs', 'wanderer', 'map', 'lost', 'wager', 'courier']);
    // The drover's family lives where the drover's story is set: a settlement with an inn to mourn him in.
    const home = w.report.region.settlements.find(t => t.id === w.report.placements.find(p => p.scenario === 'drover')!.bindings.town)!;
    expect(offered[0]!.choice).toContain(`Your father, a drover of ${home.name}`);
    // The letter's card calls the one it goes to by their trade there, as the town has them: "the merchant at
    // Shaykhafar" had been a herb-wife (BL-06).
    const roles = w.report.region.settlements.map(t => `the ${SettlementWriter.trade(t).role} at ${t.name},`);
    expect(roles.some(r => offered.find(o => o.id === 'courier')!.choice.includes(r))).toBe(true);
  }, 60000);
  // The trade chosen at creation is the one set out with, whatever the origin (the owner, 3 November: an aphorist
  // chosen had set out a trader); an origin's own is its default, for a protagonist who chose none.
  it('makes the protagonist what its story says they are, but for the trade they chose, which they keep', async () => {
    const w = await WorldAssembler.assemble('a1', NodeBundleSource.shared);
    const offered = Origins.choices(await Origins.load(NodeBundleSource.shared), w.report.region, w.report.placements,
      CanonVocabulary.context());
    expect(Object.fromEntries(offered.map(o => [o.id, o.background]))).toEqual(
      { kin: 'herdsman', order: 'scribe', debt: 'trader', herbs: 'apothecary', wanderer: undefined, map: 'drifter',
        lost: 'prospector', wager: 'drifter', courier: 'messenger' });
    const as = async (origin: string) => {
      const s = await PlaySession.start(...await Opening.world(origin, 'mercenary'));
      return s.campaign.readout.creatures.find(c => s.campaign.readout.partyIds.includes(c.id))!.backgroundId;
    };
    expect([await as('order'), await as('wanderer')]).toEqual(['mercenary', 'mercenary']);
  }, 60000);
  it('over the hills, arrives as the town\'s own trouble is happening, and so knows of it', async () => {
    const s = await Opening.start('wanderer', 'wren', Opening.fever), first = PlayerView.observe(s.campaign).observations.map(o => o.text);
    expect(first.some(t => /.Have you any herbs\?. she says\. .My child has had a fever/.test(t))).toBe(true);
    expect(s.campaign.world.test(ModuleWriter.call('knows', 'party', 'fever__sick'))).toBe(true);
    // It is the arrival, and is not there once the company is about its business.
    await Opening.take(s, /^Wait a while$/);
    expect(PlayerView.observe(s.campaign).observations.some(o => /Have you any herbs/.test(o.text))).toBe(false);
  }, 60000);
  // The herb-wife's feverwort is feverwort, not "healing herbs" (NAR-15), and the sick child's mother takes it.
  it('brings the feverwort as itself, and it breaks the fever', async () => {
    const s = await Opening.start('herbs', 'wren', Opening.fever), c = s.campaign;
    const carried = ScreenModel.build(c).items.map(i => i.name);
    expect(carried.some(n => /feverwort/i.test(n))).toBe(true);
    await Opening.take(s, /green/i);
    // She knows what the company carries, and speaks of nothing run out (the play-structure investigation's PT-30).
    const asked = (await Opening.take(s, /^Ask .* about the child$/)).response ?? '';
    expect(asked).toContain('The herb-wife sent you');
    expect(asked).not.toMatch(/nothing left|willow/i);
    await Opening.take(s, /^Give .*feverwort/i);
    // It is taken a cup every hour until it breaks, and someone must keep the cups (M17-21): the company sits with
    // the child through the worst of it.
    expect(c.world.test(ModuleWriter.call('fever__mended', 'fever__mother'))).toBe(false);
    expect((await Opening.take(s, /^Ask .* how the child is$/)).response).toMatch(/^'Hotter,'/);
    await Opening.take(s, /^Sit with the child/);
    expect(c.world.test(ModuleWriter.call('fever__mended', 'fever__mother'))).toBe(true);
    expect(c.world.test(ModuleWriter.call('stale', 'fever__bark_lore'))).toBe(true);
    // The night sat through, she sleeps; she sat up and asked for bread the next morning, not minutes after (play 9).
    expect((await Opening.take(s, /^Ask .* how the child is$/)).response).toMatch(/^'(Asleep|She sat up this morning)/);
  }, 60000);
  // Left to the mother, who falls asleep, the feverwort is spent and the fever comes back; what an apothecary carries
  // of their own is what is left to give.
  it('has the apothecary\'s own herbs to give when the feverwort is spent', async () => {
    const s = await Opening.start('herbs', 'wren', Opening.fever), c = s.campaign;
    await Opening.take(s, /green/i);
    await Opening.take(s, /^Give .*feverwort/i);
    // Given, it is not awaited: she does not see it in your hands again, nor is the aim to bring it (OWN-54).
    const aims = () => ScreenModel.build(c).objectives.join(' ');
    expect(PlayerView.choices(c).some(x => /^Ask .* about the child$/.test(x.choice.name))).toBe(false);
    expect(aims()).not.toContain('feverwort you carry');
    for (let h = 0; h < 9; h++) { await Played.leg(s, 'wait_hour'); }
    expect(c.world.test(ModuleWriter.call('fever__dosed', 'fever__mother'))).toBe(false);
    expect(aims()).toContain('Find herbs again for the child');
    expect(aims()).not.toContain('feverwort you carry');
    expect((await Opening.take(s, /^Ask .* how the child is$/)).response).toMatch(/^'It came back,'/);
    await Opening.take(s, /^Give healing herbs/i);
    expect(c.world.test(ModuleWriter.call('fever__dosed', 'fever__mother'))).toBe(true);
    await Opening.take(s, /^Sit with the child/);
    expect(c.world.test(ModuleWriter.call('fever__mended', 'fever__mother'))).toBe(true);
  }, 90000);
  it('begins with one person, on the way in, told who they are and why they came', async () => {
    const s = await Opening.start('kin'), screen = ScreenModel.build(s.campaign);
    const brother = s.campaign.module.entities.find(e => e.id === 'drover__son')!;
    const family = brother.name.split(',')[0]!.split(' ').slice(1).join(' ');
    expect(family).not.toBe('');
    expect(screen.party.map(m => m.name)).toEqual([`Wenna ${family}`]);
    expect(screen.place.name).toMatch(/^the causeway into /);
    expect(Narrator.leaf(s.campaign, screen).situation.join(' ')).toContain('Your father went out on the road with his cart');
  }, 60000);
  it('makes the drover\'s family the protagonist\'s own', async () => {
    const s = await Opening.start('kin');
    await Opening.take(s, /_green\)$/);
    const screen = ScreenModel.build(s.campaign);
    const son = screen.people.find(p => p.id === 'drover__son')!, name = son.name.split(',')[0]!;
    expect(son.says?.join(' ')).toContain('Your brother is sitting on a rail');
    expect(PlayerView.choices(s.campaign).some(c => new RegExp(`^Ask ${name} about his father`).test(c.choice.name))).toBe(false);
    const told = await Opening.take(s, new RegExp(`^Ask ${name} what he means to do`));
    expect(told.response).toContain('If you are going, I am coming with you');
    expect(s.campaign.world.test(ModuleWriter.call('willing', 'drover__son', 'party'))).toBe(true);
  }, 60000);
  // Found playing cov11 as the drover's child: telling the mother was "Ian does not sit down", by the name the
  // company was never told her by, and what it was worth was named twice over.
  it('has the protagonist tell their mother as their mother, and says once what was seen through', async () => {
    const s = await Opening.start('kin');
    await Opening.take(s, /_green\)$/);
    const c = s.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('knows', 'party', 'drover__found_cart') }]));
    await Opening.take(s, /_taproom\)$/);
    const told = await Opening.take(s, /^Tell your mother what you found on the road$/);
    expect(told.response).toStartWith('Your mother does not sit down.');
    expect(told.combat.filter(e => e.type === 'gain').map(e => e.type === 'gain' && e.detail))
      .toContain('experience: the drover who did not come home, seen through');
    // And the notes keep it (the follow-up review found only "Nothing is asked of you yet" once it was done).
    expect(ScreenModel.build(s.campaign).done)
      .toEqual([expect.stringMatching(/^The drover who did not come home — Day 1, /)]);
  }, 60000);
  // The follow-up review: the brother knelt by the cart, and then was to be told what was found there.
  it('does not have the brother told what he knelt beside', async () => {
    const w = await WorldAssembler.assemble('a1', NodeBundleSource.shared, { origin: 'kin', party: [Opening.wenna] });
    const s = await PlaySession.start(w.path, 'a1', w.source);
    const road = w.report.placements.find(p => p.scenario === 'drover')!.bindings.road!;
    await Opening.take(s, /_green\)$/);
    const name = ScreenModel.build(s.campaign).people.find(p => p.id === 'drover__son')!.name.split(',')[0]!;
    await Opening.take(s, new RegExp(`^Ask ${name} what he means to do`));
    await Opening.take(s, new RegExp(`^Ask ${name} to join`));
    const c = s.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', `region__${road}`) }]));
    await Played.leg(s, 'wait');
    const before = PlayerView.observe(s.campaign), found = await Opening.take(s, /^Search/);
    // To the drover's child he is their father, and the brother's kneeling is seen, not filed as something known
    // (the M16 free play read "a man under it", and "Kildrak knelt by the cart" under what it knew).
    const told = Narrator.leaf(s.campaign, ScreenModel.build(s.campaign),
      { event: found, feedback: ActionFeedbackView.read(s.campaign, found, before), moved: false }).exchange!;
    // (What is seen of the ruts then is told in the same moment, after: GTR-23, what is learned answered at once.)
    const said = told.lines.map(l => l.text.split('.')[0]), at = said.indexOf('It is your father');
    expect(said.slice(at, at + 2))
      .toEqual(['It is your father', `${name} goes down the bank to the cart before anyone can stop him, and kneels there a long time`]);
    expect(told.notes.some(n => /knelt|father/.test(n))).toBe(false);
    expect(s.campaign.world.test(ModuleWriter.call('knows', 'party', 'drover__son_knelt'))).toBe(true);
    expect(PlayerView.choices(s.campaign).some(x => /what you found/.test(x.choice.name))).toBe(false);
  }, 60000);
  // The follow-up review: the brother's portrait became an initial as he joined the company.
  it('keeps the brother\'s face when he joins the company', async () => {
    const w = await WorldAssembler.assemble('cov11', NodeBundleSource.shared, { origin: 'kin', party: [Opening.wenna] });
    const s = await PlaySession.start(w.path, 'cov11', w.source);
    await Opening.take(s, /^Take the road to the landing/);
    const brother = () => ScreenModel.build(s.campaign).people.find(p => p.id === 'drover__son')!;
    const met = brother(), name = met.name.split(',')[0]!;
    expect(met.portrait).toBeDefined();
    await Opening.take(s, new RegExp(`^Ask ${name} what he means to do`));
    await Opening.take(s, new RegExp(`^Ask ${name} to join`));
    expect(brother().companion).toBe(true);
    expect(brother().portrait?.src).toBe(met.portrait!.src);
  }, 60000);
  // The creditor is whoever keeps the shop, so is never said as he or she: the follow-up review's herb-wife, painted
  // as a woman, smiled as "he".
  it('says the creditor as whoever keeps the shop', async () => {
    const source = await Bun.file(`${import.meta.dir}/../data/origins/debt/origin.kyr`).text();
    expect(source.match(/\b(he|him|his|she|her)\b/gi) ?? []).toEqual([]);
  });
  // The follow-up review asked for more time and found it owed five coin more: the terms are said, then taken or not.
  it('says the terms of more time before they are taken', async () => {
    const s = await Opening.start('debt');
    const owed = () => s.campaign.world.number(ModuleWriter.call('origin__owed', 'origin__loan'));
    const before = owed();
    const asked = await Opening.take(s, /^Ask .* for five days more$/);
    expect(asked.response ?? '').toContain('five coin more');
    expect(owed()).toBe(before);
    await Opening.take(s, /^Take the five days, for five coin more$/);
    expect(owed()).toBe(before + 5);
  }, 60000);
  it('holds a debt that comes due', async () => {
    const s = await Opening.start('debt');
    // Whom an aim sends the company to is said with the room they keep (4bcc957a), so the creditor is the salter at
    // the salt-house.
    expect(ScreenModel.build(s.campaign).objectives.join(' ')).toContain(Called.town(s).say('50 coin by market day, owed to {merchant}, salter at Riverview'));
    // Waited out by the page's own waits until it is called in, ten days on: a wait until dark or light is cut short by
    // what the town is told (the players' going, WM-09, is said there now), so the waits are counted to the day, not
    // to thirty of them.
    for (let n = 0; n < 80 && !s.campaign.world.test(ModuleWriter.call('origin__called', 'party')); n++) {
      const until = PlayerView.choices(s.campaign).find(c => ['wait_for_dark', 'wait_for_light'].includes(c.choice.id));
      await Played.leg(s, until?.choice.id ?? 'wait_hour');
    }
    expect(s.campaign.world.test(ModuleWriter.call('refusesService', 'region__s1_merchant', 'party'))).toBe(true);
    // Nor will anyone who wants the custom (OB-08): the keeper the creditor sent the company to refuses as well.
    expect(s.campaign.world.related('refusesService').filter(r => r.args[1] === 'party').length).toBeGreaterThan(1);
  }, 120000);
  // A debt paid and the copies shown were seen through by no one and worth nothing (the play-structure
  // investigation's PT-04): each is the origin seen through now, and worth experience.
  it('is seen through when the debt is paid, and is worth experience', async () => {
    const s = await Opening.start('debt');
    await Opening.purse(s, 60);
    expect(Opening.seen(await Opening.take(s, /^Pay .* your debt( · \d+ coins?)?$/))).toEqual(['experience: what is owed, seen through']);
  }, 60000);
});
// The brothers' errand, seen through only by the copying at the work itself (the cold playtest, CO-01).
describe('the order\'s errand', () => {
  it('is seen through when the copies are shown, and is worth experience', async () => {
    const s = await Opening.start('order');
    await Opening.take(s, /^Give .* the brothers' letter$/);
    // Known from elsewhere (a scholar at the inn) it is not seen through (CO-01); set down at the work, it is.
    const copy = s.campaign.module.actions.find(a => a.id === 'origin__set_down')!;
    const history = /"name":"readIn","args":\["actor","([^"]+)"\]/.exec(JSON.stringify(copy.requires))![1]!;
    Opening.grant(s, [{ kind: 'assert', call: ModuleWriter.call('knows', 'party', history) }]);
    expect([PlayerView.choices(s.campaign).some(c => /^Show .* your copy of the writing at /.test(c.choice.name)),
      Undertakings.held(s.campaign).some(o => o.id === 'origin__errand_known')]).toEqual([false, true]);
    Opening.grant(s, [{ kind: 'assert', call: ModuleWriter.call('origin__setDown', 'party') }]);
    expect(Opening.seen(await Opening.take(s, /^Show .* your copy of the writing at /))).toEqual(['experience: the brothers\' errand, seen through']);
  }, 60000);
});
