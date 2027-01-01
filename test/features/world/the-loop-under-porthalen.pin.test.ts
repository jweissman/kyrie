import { describe, expect, it } from 'bun:test';
import { Runner, type Said } from '../../../src/cli/runner';
import { RunnerFight } from '../../../src/cli/runner-fight';
import { ModuleWriter, Situations } from 'kyr-lang';
import { ScreenModel } from '../../../src/ui/screen-model';
import { AsMeant } from '../../support/as-meant';
import type { CreatureStore } from '../../../src/creature-store';
import { GoldenWalk } from '../../support/golden-walk';
import { TalkWay } from '../../support/talk-way';
import { Gauntlet } from '../../support/gauntlet';
import { Wounded } from '../../support/wounded';
import { Beside } from '../../../src/campaign/beside';
import { Kept } from '../../support/kept';
import { Called } from '../../support/called';

// The brief's reference journey (BRIEF §3.2; sprint 3), in the supported fixture: Porthalen, Iscoed's first town, and
// the dungeon under it, grown from its undertown (three ways down, by the corn-store, the churchyard and the quarry,
// to an undercroft, a sealed vault and the old workings beyond). A new life as creation begins one (the adit), then:
// establish oneself (the notice, the salter's job and his key), prepare (a torch, a ration), enter and meet danger (the
// rats under the corn-store, the old buck in their nest), withdraw and be paid, recover (a bed at the Stone Horn), see
// the town answer (the salter's prices fall to a friend), and go down again another way. Every act by the rows the
// runner offers, found by their words; at every turn, nothing refused and something to do. The descent is a ladder
// (the lead's call, OR-198): the three ways down, gone all the way, bring a careful first life to the vault's door at
// its second level; the vault's keeper is said to be grave before it is fought, and fought it is deadly; and the
// raiser's book of the dead, carried to its chair, opens a way past it for a price.
type Row = { id: string; label: string; aside?: string; opens?: Row[] };
const flat = (rs: Row[]): Row[] => rs.flatMap(r => [r, ...flat(r.opens ?? [])]);
const rows = (s: Said): Row[] => flat([...s.offer?.primary ?? [], ...s.offer?.rest ?? [],
  ...Object.values(s.offer?.lenses ?? {}).flat()] as Row[]);
const established = ['~Read the notice on the well-post', "~To {merchant}'s salt-house",
  '~{merchant}: the rats in the corn-store', '~Buy a torch', '~Buy one ration from {merchant}',
  '~To the old corn-store', '~Light a torch', '~Down to the corn-store cellar', '~To the rat-runs', '~Attack the rats',
  'through', '~Down to the nest', '~Attack the old buck rat', 'through', '~Light a candle', '~Search here',
  // Up and out by the corn-store's door, on the market street now (ways follow topology, OR-8098).
  '~Out to the market street', "~To {merchant}'s salt-house", '~Tell {merchant} the rats under the corn-store are dead',
  '~market street', '~To the landing at Porthalen', '~Into the Stone Horn', '~Talk to {innkeeper}', '~Take a bed and supper', '~Out to the landing at Porthalen',
  "~To {merchant}'s salt-house", '~Fill a lantern', '~To the landing at Porthalen'];
// The second way down, by the churchyard, to the vault's door.
const churchyard = ['~To the churchyard', '~Set your shoulder to the stone door', '~crypt', '~ossuary',
  '~Attack the man with the black candle', 'through', '~Search here', '~Down to the charnel passage',
  '~Attack the dead in the charnel passage', 'through', '~To the undercroft', '~Rest six hours',
  '~Press the three deep-cut letters', '~sealed vault'];
// The careful way: the quarry's spiders and their mother too, the dead from below, the raiser's book taken.
const careful = ['~To the old quarry pit', '~^(?!Resolve).*quarry adit', '~cut gallery', '~Attack the spider',
  'through', '~To the brood-chamber', "~Attack the spiders' mother", 'through', '~Search here', '~To the cut gallery',
  '~Down to the old working face', '~undercroft', '~Rest six hours', '~To the charnel passage',
  '~Attack the dead in the charnel passage', 'through', '~ossuary', '~Attack the man with the black candle', 'through',
  '~Collect a book of the dead', '~Down to the charnel passage', '~To the undercroft', '~Rest six hours',
  '~Press the three deep-cut letters', '~sealed vault'];
// The workings' first stretch, and back up to the salter's by the churchyard (its stone door shouldered open from
// below). Which rooms its ore, its chief and its snare have is the world's own draw (OR-11175; here since 25 December).
const workings = ['~To the adit$', '~crossing', '~Look closely at the carved wall', '~Push the switch in with the pole',
  '~To the old stope', '~Search here', '~Collect a lump of star-iron', '~To the crossing', '~To the spring',
  '~Attack the goblin chief', 'through'];
const homeward = ['~To the crossing', '~To the adit$', '~adit mouth', '~stair below the vault',
  '~sealed vault', '~Up to the undercroft', '~charnel', '~ossuary', '~crypt', '~Set your shoulder', '~Up to the churchyard',
  '~landing at Porthalen', "~To {merchant}'s salt-house"];
// The second expedition: down by the churchyard, through the vault to the shaft head and the cage. The workings' mouth
// is named by the workings once the company has been through them (as the opening's longer beats left it, OR-441).
const again = ['~To the landing at Porthalen', '~To the churchyard', '~crypt', '~ossuary', '~charnel', '~undercroft',
  '~sealed vault', '~stair below the vault', '~adit mouth|old workings under Porthalen by the way in', '~To the adit$', '~crossing', '~To the old stope',
  '~To the shaft head', '~Press the word .Egg', '~Work the seized wheel free', '~Down to the shaft bottom'];
class Walk {
  s!: Said;
  readonly log: string[] = [];
  fights = 0;
  readonly called: Called;
  private constructor(readonly r: Runner, readonly session: Runner['session']) { this.called = Called.town(session); }
  static async begun(): Promise<Walk> {
    const journey = await Kept.asked(GoldenWalk.args());
    const walk = new Walk(new Runner(journey.session), journey.session);
    for (const line of GoldenWalk.lines().slice(0, GoldenWalk.opened())) { await AsMeant.ask(walk.r, line); }
    // The workings' first level's bands (its wolves go about it, and newcomers come to it from beyond) taken out of it,
    // but the goblin chief at its spring: the loop is the subject, and a careful first life worn by three ways down
    // falls to them.
    for (const room of ['mouth', 'adit', 'stope', 'shaft_head', 'crossing', 'beyond']) { walk.clear(`region__s1_ud_adit_${room}`); }
    // And the hungry dead of the ossuary worn down before they are met: on the SRD's blows (OR-11018) their heavy one
    // ends a lone first life that answers nothing, and the loop is walked past them, not lost to them.
    Wounded.at(journey.campaign, 'region__s1_u_dead', 4);
    walk.s = walk.r.said('look');
    return walk;
  }
  // Whoever lives in a room taken out of it.
  clear(room: string): void {
    const c = this.session.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(x: unknown): void };
    const here = this.session.campaign.world.related('at').filter(r => r.args[1] === room
      && this.session.campaign.module.entities.some(e => e.id === r.args[0] && e.type === 'group'));
    c.commit(c.world.apply(here.map(r => ({ kind: 'retract', call: ModuleWriter.call('at', ...r.args) }))));
    // And gone for good, so that none of them comes back to the room or goes about the level.
    const members = here.flatMap(r => this.session.campaign.readout.inhabitants[r.args[0]!] ?? []);
    const store = (this.session.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire(members);
    try {
      for (const k of lease.creatures) { k.state.hp = 0; }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
  }
  holds(name: string, ...args: string[]): boolean {
    return this.session.campaign.world.test(ModuleWriter.call(name, ...args));
  }
  row(words: string): Row | undefined { return rows(this.s).find(TalkWay.called(new RegExp(words, 'i'))); }
  async play(steps: string[]): Promise<void> {
    for (const step of this.called.all(...steps)) {
      // Found as the page's player finds it, a talk open (TalkWay, OR-1451).
      const way = step === 'through' ? undefined
        : await TalkWay.find(this.r, this.s, TalkWay.called(new RegExp(step.slice(1), 'i')));
      if (way) { this.s = way.said; }
      const row = way?.o;
      if (step !== 'through' && !row) { throw new Error(`No ${step} after ${this.log.slice(-4).join(' / ')}: ${this.said()}`); }
      const before = this.r.session.campaign.following;
      let said = await AsMeant.ask(this.r, JSON.stringify({ act: row?.id ?? RunnerFight.through }));
      // Pressed on, the fight is handed back at each new danger (PressOn, OR-830), and pressed on again past it.
      for (let i = 0; i < 40 && step === 'through' && !('error' in said) && said.moment === 'fight'; i++) {
        said = await AsMeant.ask(this.r, JSON.stringify({ act: RunnerFight.through }));
      }
      expect([step, 'error' in said ? said.error : '']).toEqual([step, '']);
      this.s = await TalkWay.gone(this.r, said as Said, row, before);
      // At every turn: something to do, unless the company is dead.
      expect([step, !!this.s.end || rows(this.s).length > 0]).toEqual([step, true]);
      const screen = ScreenModel.build(this.session.campaign);
      this.log.push(`${screen.expedition.time} ${screen.place.id} ${this.s.you ?? ''} :: ${step}`);
      if (step === 'through') { this.fights++; }
    }
  }
  // What was said at the last act, and the scene as it stands.
  said(): string { return [...this.s.scene.lines, ...this.r.said('look').scene.lines].join(' ').replaceAll('’', "'"); }
  level(): number { return ScreenModel.build(this.session.campaign).party[0]!.level; }
}
describe('the reference journey under Porthalen', () => {
  it('is walked by the offered rows alone, out and back twice, and the town answers', async () => {
    const walk = await Walk.begun();
    // What the adit and Hesper's going missing are, as Situations (BRIEF §6): records of their own, the lint content.
    const records = (walk.session.campaign.module.semantic ?? []).filter(r => r.kind === 'situation').map(r => r.id);
    expect(records).toEqual(expect.arrayContaining(['situation:adit/under_the_fall', 'situation:region/s1_hesper_missing']));
    expect(Situations.lint(walk.session.campaign.module)).toEqual([]);
    // The salter is turned to for the question the notice sent the company to ask, not his talk of the old kingdom
    // (OR-199); and so is the innkeeper, for the quarry, whose key opens its gate.
    await walk.play(established.slice(0, 2));
    expect(rows(walk.s).find(x => x.id === 'region__s1_merchant#talk')?.label).toMatch(/rats in the corn-store/);
    // Come into the inn hurt from the rats' nest, the company is seen to be (the town answering its state, once).
    const inn = established.indexOf('~Into the Stone Horn') + 1;
    await walk.play(established.slice(2, inn));
    expect(walk.said()).toMatch(/Bleed on my floor and I'll charge you for the sand/);
    // And the innkeeper's row says what there is to ask him: the rats fought for the salter take up nothing by
    // themselves that would be led on from, and the quarry's question stands (OR-14254).
    expect(rows(walk.s).find(x => x.id === 'region__s1_innkeeper#talk')?.label).toMatch(/ask about the old quarry$/);
    expect(walk.session.campaign.following).toBeUndefined();
    await walk.play([...established.slice(inn), ...churchyard]);
    console.log(walk.log.join('\n'));
    // Established, prepared, the job done and paid; the bed taken; the salter a friend; the vault opened by its
    // letters.
    expect(walk.holds('region__s1_u_paid', 'region__s1_u_rats_job')).toBe(true);
    expect(walk.holds('grateful', 'region__s1_merchant', 'party')).toBe(true);
    expect(walk.holds('knows', 'party', 'region__s1_u_vault_found')).toBe(true);
    expect(walk.fights).toBe(4);
    // At the vault's door by one way only: the keeper said, before it is fought, to be a fight that could be lost, and
    // what would help (beyond her while a fourth save of a kind in one fight failed whatever was thrown, as it did in
    // half of these; by the SRD each is thrown for: of 400 fights she wins 34 in the hundred, where it was 25); the
    // stair behind it shut to one it has not let by, and no rite known.
    expect(walk.row('^Attack the keeper of the vault')?.aside).toMatch(
      /^Could be lost: You may well lose to it\./);
    expect(walk.row('stair below the vault')).toBeUndefined();
    expect(walk.row('rite of the door')).toBeUndefined();
    await walk.play(['~Up to the undercroft']);
    expect(walk.session.campaign.world.one('at', 'party')).toBe('region__s1_u_undercroft');
  }, 300000);
  // Read over a hundred fights from where the company stands at its door, by the game's own tactics (as the gate-well's
  // conger is), not the one the walk would fight: on the dice keyed by who draws them (OR-6302) the walk's own fight
  // was won, where on the old stream it had killed.
  it('fought at the second level, taken at the undercroft\'s rest, the vault\'s keeper can still kill', async () => {
    const walk = await Walk.begun();
    const rested = churchyard.indexOf('~Rest six hours') + 1;
    await walk.play([...established, ...churchyard.slice(0, rested)]);
    // The second level, taken at the undercroft's rest: four fights are worth it by the SRD's awards (OR-8123).
    expect(walk.level()).toBe(2);
    // And its perk asked there as the four lead, and taken by its row (OR-8260): the leader has the perk chosen, and
    // the four ask no other. (Before the keeper the company is engaged, and only what answers the threat is asked.)
    const c = walk.session.campaign, leader = c.readout.partyIds[0]!;
    const perks = (s: Said) => (s.offer?.primary ?? []).filter(o => o.does?.startsWith('take_perk('));
    const asked = perks(walk.s);
    expect(asked.length).toBeGreaterThan(0);
    expect(walk.s.offer!.primary.slice(0, asked.length)).toEqual(asked);
    const traits = () => c.readout.creatures.find(x => x.id === leader)!.traits ?? [], before = traits().length;
    const taken = await AsMeant.ask(walk.r, JSON.stringify({ act: asked[0]!.id }));
    expect('error' in taken ? taken.error : '').toBe('');
    walk.s = taken as Said;
    expect(traits().length).toBe(before + 1);
    expect(perks(walk.s)).toEqual([]);
    await walk.play(churchyard.slice(rested));
    const read = c.readout;
    const us = read.partyIds.map(id => read.creatures.find(x => x.id === id)!).filter(x => x.state.hp > 0);
    const keeper = Beside.members(c.world, read.inhabitants, 'region__s1_u_keeper')
      .map(id => read.creatures.find(x => x.id === id)!);
    expect(keeper.length).toBeGreaterThan(0);
    const lost = Array.from({ length: 100 }, (_, i) => Gauntlet.fought(Gauntlet.between(c.catalog, us, keeper,
      `keeper-${i}`))).filter(f => !f.won).length;
    console.log(`the keeper of the vault: ${us.map(x => x.name).join(', ')} lose ${lost} of 100`);
    // Grave, as it is told at the door ("Could be lost"): not won more than four times in five (Gauntlet.ceiling).
    expect(lost).toBeGreaterThanOrEqual(20);
  }, 300000);
  it('gone all three ways with care, grows to the second level, the dead\'s book opens the way past the keeper, and what '
    + 'is brought up out of the workings sends the company down again, another way and deeper',
    async () => {
      const walk = await Walk.begun();
      await walk.play(established);
      // Whose fights a lone first-level warrior loses as often as not (OR-10497) are brought near their end first: what
      // the journey is about is what comes after them.
      for (const who of ['spiders', 'mother', 'dead', 'raiser']) {
        Wounded.at(walk.session.campaign, `region__s1_u_${who}`);
      }
      await walk.play(careful);
      expect(walk.level()).toBe(2);
      expect(walk.holds('knows', 'party', 'region__s1_u_keeper_rite')).toBe(true);
      const coin = walk.s.purse?.coin ?? 0;
      await walk.play(["~Lay ten coin at the keeper's feet", '~Down to the stair below the vault']);
      // Under the town, not out on a hillside (OR-205).
      expect(walk.s.scene.lines.join(' ')).not.toMatch(/hillside/);
      await walk.play(['~way in']);
      expect(walk.s.purse?.coin).toBe(coin - 10);
      expect(walk.holds('able', 'region__s1_u_keeper')).toBe(true);
      expect(walk.session.campaign.world.one('at', 'party')).toBe('region__s1_ud_adit_mouth');
      // Still under the town at the workings' own mouth (OR-205's remainder: "a timbered mouth opens in the hillside").
      expect(walk.s.scene.lines.join(' ')).not.toMatch(/hillside/);
      // The vault's aim ends once the keeper lets the company by.
      expect(walk.s.aims?.some(a => a.id === 'region__s1_u_vault_sought')).toBe(false);
      // Into the workings' first stretch: star-iron found in the stope, the goblin chief met at the spring and fought.
      Wounded.at(walk.session.campaign, 'region__s1_ud_adit_race_head_dwellers');
      await walk.play(workings);
      expect(walk.fights).toBe(7);
      // Out again by the churchyard, and the salter buys the star-iron; only then does he say where the rest of it
      // went: down the shaft, to the heart of the vein, the aim the town gives the company for having been down. The
      // crypt's bats may come down as the slab is shifted, by the hour (the opening's beats, OR-441, take a few minutes
      // more than they did): fought through where they do.
      const up = homeward.indexOf('~Up to the churchyard');
      await walk.play(homeward.slice(0, up));
      if (walk.s.moment === 'fight') { await walk.play(['through']); }
      await walk.play(homeward.slice(up, up + 1));
      // The town answers what the company did (sprint 3: a settlement that responds, the world remembering): the
      // graves the man with the black candle opened are dug again and turfed.
      expect(walk.said()).toMatch(/three graves by the wall have been dug again/);
      await walk.play(homeward.slice(homeward.indexOf('~Up to the churchyard') + 1));
      expect(walk.row('where the rest of the star-iron went')).toBeUndefined();
      await walk.play(['~Sell a lump of star-iron to {merchant}']);
      expect(walk.holds('knows', 'party', 'region__s1_ud_story')).toBe(false);
      await walk.play(['~where the rest of the star-iron went']);
      expect(walk.holds('knows', 'party', 'region__s1_ud_story')).toBe(true);
      expect(walk.s.aims?.some(a => a.id === 'region__s1_ud_bring')).toBe(true);
      // The star-iron sold sits on the salter's counter while he keeps it.
      await walk.play(['~To the landing at Porthalen', "~To {merchant}'s salt-house"]);
      expect(walk.said()).toMatch(walk.called.like(/lump of star-iron sits at the end of {merchant}'s counter/));
      // And word that the company went through the floor of the undercroft is at the inn before it is, once.
      await walk.play(['~To the landing at Porthalen', '~^Into the Stone Horn']);
      expect(walk.said()).toMatch(/They're saying you've been under the undercroft/);
      // Down again another way, by the churchyard's stone door, past the keeper sitting, and further: the casket's
      // riddle, the seized wheel freed, the cage let down to the shaft bottom, below where the first went.
      await walk.play(again);
      expect(walk.session.campaign.world.one('at', 'party')).toBe('region__s1_ud_haulage_shaft_bottom');
      // Home from below the first level, the inn's keeper, who said nobody goes below it, is told that the company has.
      await walk.play(['~Up to the shaft head|To the shaft head', '~Out to the churchyard', '~landing at Porthalen',
        '~^Into the Stone Horn']);
      // Told by the company, and in words that name no way it may not have gone by (OR-10874).
      expect(walk.said()).not.toMatch(/Below the first floor\?/);
      await walk.play(['~you have been below the first floor']);
      expect(walk.said()).toMatch(walk.called.like(/Below the first floor\?.* says {innkeeper}/));
      expect(walk.holds('onTheHouse', 'region__s1_innkeeper', 'party')).toBe(true);
      // And with the spiders gone, the Hobb boy is let out to the quarry again.
      expect(walk.session.campaign.world.one('at', 'region__s1_u_hobb')).toBe('region__s1_u_pit');
    }, 300000);
});
