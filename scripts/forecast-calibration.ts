// The fight forecast held to the fights the walks fight (OR-10211, OR-10069): lives walked by the page's leads alone
// (HonestPlayer) through the reference slice, and at every fight an act begins, what the company was told of it
// beforehand (DangerSense) set beside that very encounter fought again on many seeds by the game's own fight
// (ForecastCalibration). Prints each fight, then each band: how often its fights were won against the odds its words
// claim, how often one of the company was down at a win's end, and the fights whose words were untrue.
//   bun scripts/forecast-calibration.ts [--worlds talirawe,s0] [--as human/fighter/Tam,elf/mage/Ilse]
//     [--opening oubliette] [--steps 160] [--n 200] [--json out.json] [--keep <label pattern> --into fixture.json]
// --keep: the positions whose label matches, written whole (but their catalog, which is the campaign's) for a spec to
// hold its forecast to (test/fixtures/forecast).
import '../src/boot/preload';
import { writeFileSync } from 'node:fs';
import { Campaign } from '../src/campaign/campaign';
import { ItemCatalog } from '../src/item-catalog';
import { PlayTool } from '../src/cli/play-tool';
import { DangerSense } from '../src/presentation/danger-sense';
import { ForecastCalibration, type Position, type Reading } from '../src/autoplay/forecast-calibration';
import { HonestPlayer } from '../test/support/honest-player';

// Also the handler of a proxy over the fight's making, so that each is caught before it is made, its campaign the
// receiver.
class Calibrate implements ProxyHandler<Campaign['encounterBattle']> {
  static readonly caught: Position[] = [];
  static life = '';
  static flag(name: string, given: string): string {
    const i = process.argv.indexOf(`--${name}`);
    return i < 0 ? given : process.argv[i + 1] ?? given;
  }
  // Every fight an act begins, caught as it is made, with the forecast the company had of it then.
  static watch(): void {
    Campaign.prototype.encounterBattle = new Proxy(Campaign.prototype.encounterBattle, new Calibrate());
  }
  apply(make: Campaign['encounterBattle'], campaign: Campaign, args: [string, boolean?]): ReturnType<typeof make> {
    Calibrate.catch(campaign, args[0], !!args[1]);
    return make.apply(campaign, args);
  }
  static catch(campaign: Campaign, id: string, assault: boolean): void {
    const encounter = campaign.encounterOf(id, assault), group = encounter.group, caught = this.caught;
    const reckoning = assault ? DangerSense.assault(campaign, group) : DangerSense.reckon(campaign, group);
    const ids = new Set(encounter.participants.map(p => p.creatureId));
    if (!reckoning) { return; }
    caught.push({ label: `${this.life} ${caught.length} ${group.replace(/^region__/, '')}${assault ? ' (falls on)' : ''}`,
      reckoning, encounter, creatures: structuredClone(campaign.readout.creatures.filter(c => ids.has(c.id))),
      catalog: campaign.catalog });
  }
  static async walk(world: string, as: string, opening: string, steps: number): Promise<void> {
    this.life = `${world}/${as.split('/')[1]}`;
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', world, '--as', as, '--opening', opening]));
    const s = journey.session, h = new HonestPlayer(s);
    for (let i = 0; i < steps && s.campaign.running; i++) {
      try { if (!await h.step()) { break; } } catch (e) {
        console.error(`${this.life}: ${(e as Error).message.slice(0, 200)}`); break;
      }
    }
  }
  static pc(x: number): string { return `${Math.round(100 * x)}%`; }
  static row(r: Reading): string {
    const pc = this.pc.bind(this);
    return `${r.label.padEnd(58)} ${r.danger.padEnd(6)} ${pc(r.stated[0])}-${pc(r.stated[1])}  won ${pc(r.won)} `
      + `[${pc(r.low)}-${pc(r.high)}] downed ${pc(r.downed)} lead ${pc(r.lead)} cost ${pc(r.spent)}`
      + (r.untrue.length ? `  UNTRUE: ${r.untrue.join('; ')}` : '');
  }
  static bands(readings: Reading[]): void {
    for (const danger of ['slight', 'fair', 'hard', 'grave', 'deadly']) {
      const of = readings.filter(r => r.danger === danger);
      if (!of.length) { continue; }
      const won = of.reduce((n, r) => n + r.won * r.n, 0) / of.reduce((n, r) => n + r.n, 0);
      // And those whose wins downed one of the company one time in ten or more, its words naming no one who could fall.
      const unnamed = of.filter(r => !r.falls && r.downed >= ForecastCalibration.downed).length;
      console.log(`${danger.padEnd(6)} fights ${of.length}  won ${Math.round(100 * won)}%  untrue ${
        of.filter(r => r.untrue.length).length}  a win cost ${this.pc(of.reduce((n, r) => n + r.spent, 0) / of.length)}  downed 1 in 10+ unnamed ${unnamed}`);
    }
  }
  static async main(): Promise<void> {
    const worlds = this.flag('worlds', 'talirawe').split(','), lives = this.flag('as', 'human/fighter/Tam').split(',');
    const opening = this.flag('opening', 'oubliette'), steps = Number(this.flag('steps', '160'));
    const n = Number(this.flag('n', '200')), json = this.flag('json', '');
    this.watch();
    for (const world of worlds) { for (const as of lives) { await this.walk(world, as, opening, steps); } }
    const readings = this.caught.map(p => ForecastCalibration.read(p, n));
    for (const r of readings) { console.log(this.row(r)); }
    this.bands(readings);
    if (json) { writeFileSync(json, `${JSON.stringify(readings, null, 1)}\n`); }
    const keep = this.flag('keep', ''), into = this.flag('into', '');
    if (keep && into) {
      // What is carried and not of the rules' own catalog (a module's finds) does not bear on the fight, and is left.
      const kept = this.caught.filter(p => new RegExp(keep).test(p.label)).map(({ catalog: _, ...p }) => ({ ...p,
        creatures: p.creatures.map(c => ({ ...c, state: { ...c.state, inventory: (c.state.inventory ?? [])
          .filter(i => i.equipped || ItemCatalog.canon.has(i.definition)) } })) }));
      writeFileSync(into, `${JSON.stringify(kept)}\n`);
    }
  }
}
await Calibrate.main();
