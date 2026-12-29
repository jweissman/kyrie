import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ModuleParser } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { PendingPlacements } from '../../src/campaign/pending-placements';
import { PlaySession } from '../../src/session/play-session';
import { KyrTemplates } from '../../src/world/kyr-template';
import { Horizon } from './horizon';
import { TownLife } from './town-life';

// The smallest town whose trade its roads decide (OR-11960): an inn, and two roads with a keeper each, who puts his bar
// down and takes it up at a word. The inn's trade is the country's own (settlement.kyrt's `trade`, filled as
// CountryLines.economy fills it for a town of two roads): a ration two coin, three while either road is tolled, and one
// more in the house each dawn while neither is.
const at = 'test/fixtures/two-roads', roads = ['east', 'west'];
// placed: the east keeper is a placement of his own, his toll standing from the start, whom a life may hold back until
// it nears Easton, where he lodges (LazyUnit, its toll settled: OR-11295). also: more of the town's own Kyr.
export interface TownAsked { placed?: boolean; also?: string }
export class TwoRoads {
  private static readonly horizon = new Horizon(['services', 'exploring']);
  private static trade(): string {
    const template = KyrTemplates.parse(readFileSync('data/generation/town/settlement.kyrt', 'utf8'));
    const told = ['trade', 'dear'].flatMap(group => KyrTemplates.met(template, group, {}));
    return KyrTemplates.fill(told, { t: 'oak', stock: '6',
      tolled: roads.map(r => `tolls(?collector, ${r})`).join(' or '),
      open: roads.map(r => `not tolls(?collector, ${r})`).join(' and '), at: 'oak_taproom' }).join('\n');
  }
  private static keeper(r: string, where = r): string {
    const act = (id: string, how: string, when: string, then: string) => `Action ${id}_${r} "Have the ${r} bar ${how}" at ${r} {
      Time 1 minutes. Requires ${when}tolls(${r}_keeper, ${r}). On success { ${then} tolls(${r}_keeper, ${r}). } Result "Done.". }`;
    return `Person ${r}_keeper "the ${r} keeper" at ${where} {
        Role "who keeps the ${r} bar". Ancestry human. Peaceable. Pronouns he. }
      ${act('bar', 'put down', 'not ', 'Assert')} ${act('lift', 'taken up', '', 'Retract')}`;
  }
  private static kyr({ placed, also = '' }: TownAsked): string {
    return `Module town "Oakhythe" {
      Place region "The country" is region.
      Place oak "Oakhythe" is settlement within region.
      Place oak_green "the green" is room within oak outdoors.
      Place oak_taproom "the Bell" is room within oak indoors.
      Passage oak_inn_door "the inn's door" is door between oak_taproom and oak_green.
      Person oak_innkeeper "Finnan" at oak_taproom {
        Role "innkeeper". Ancestry human. Peaceable. Pronouns she. Sells rations for 2 coin from 4. }
      ${roads.map(r => `Place ${r} "the ${r} road" is room outdoors.
        Passage ${r}_way "the way ${r}" is path between oak_green and ${r} taking 2 minutes.`).join('\n')}
      Place easton "Easton" is settlement within region.
      Place easton_green "Easton green" is room within easton outdoors.
      Passage east_on "the road on" is path between east and easton_green taking 1 hour.
      ${(placed ? ['west'] : roads).map(r => this.keeper(r)).join('\n')}
      ${this.trade()} ${also}
      Company party "You" of 1 at oak_taproom. Initially Set quantity(party, gold) to 20. Goal false.
    }`;
  }
  private static files(asked: TownAsked): Record<string, string> {
    const bundle = { version: 1, rules: this.horizon.manifest, globals: ['party'] };
    const roles = { party: { type: 'group' }, stead: { type: 'place' }, east: { type: 'place' } };
    const settles = [ModuleParser.predicate('tolls(toll__east_keeper, town__east)')];
    return { 'town/town.kyr': this.kyr(asked),
      'town/module.json': JSON.stringify({ ...bundle, source: 'town.kyr',
        exports: { party: 'party', easton_green: 'easton_green', east: 'east' }, chart: { width: 20, height: 14, cover: '',
          rivers: [], roads: {}, parts: {}, places: { oak: 21, easton: 31, t1: 26 } } }),
      'toll/toll.kyr': `Module toll "The toll on the east road" { Entity party: group "You".
        Place stead "where he lodges" is room. Place east "the road" is room. ${this.keeper('east', 'stead')}
        Initially Assert tolls(east_keeper, east). Goal false. }`,
      'toll/module.json': JSON.stringify({ ...bundle, source: 'toll.kyr', imports: Object.keys(roles), roles }),
      'town.campaign.json': JSON.stringify({ version: 1, name: 'Oakhythe', canon: false,
        party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }],
        modules: [{ id: 'town', bundle: 'town/module.json' }, ...asked.placed ? [{ id: 'toll', bundle: 'toll/module.json',
          imports: { party: 'town.party', stead: 'town.easton_green', east: 'town.east' } }] : []],
        ...asked.placed ? { lazy: [{ id: 'toll', modules: ['toll'], settles }] } : {} }) };
  }
  private readonly source: OverlayBundleSource;
  private constructor(asked: TownAsked) {
    this.source = new OverlayBundleSource(NodeBundleSource.shared,
      Object.fromEntries(Object.entries(TwoRoads.files(asked)).map(([f, text]) => [`${at}/${f}`, text])));
  }
  static prepared(asked: TownAsked = {}): TwoRoads { return new TwoRoads(asked); }
  // The town as files on disk, for a host that reads a campaign by its path (the play service): its manifest's path.
  static written(directory: string, asked: TownAsked = {}): string {
    for (const [file, text] of Object.entries(this.files(asked))) {
      mkdirSync(dirname(join(directory, file)), { recursive: true });
      writeFileSync(join(directory, file), text);
    }
    return join(directory, 'town.campaign.json');
  }
  // A life opened of it: assembled at the first, and every one after of the same seed the campaign's own copy of that
  // (Campaign.loads). held: with whoever may wait held back.
  async open({ held = false, seed = 'oak' } = {}): Promise<TownLife> {
    const s = await TwoRoads.horizon.within(() => PlaySession.start(this.source.resolve(`${at}/town.campaign.json`), seed,
      this.source, held ? { lazy: true } : {}));
    return new TownLife(s.extend({ expand: c => PendingPlacements.nearing(c, this.source) }));
  }
}
