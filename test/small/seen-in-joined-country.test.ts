import { describe, expect, it } from 'bun:test';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { CompanyRecall } from '../../src/presentation/company-recall';
import { Pursuit } from '../../src/session/pursuit';
import { PlaySession } from '../../src/session/play-session';
import { GoldBreach } from '../support/gold-breach';
import { HonestPlayer } from '../support/honest-player';
import { Played } from '../support/played';

// Whoever the company has stood beside is remembered where it saw them, in a country taken up after the life began as
// in the one it began in (OR-12073: every record of who is where was begun with the first world and never told of the
// next, so that the company saw nobody in any country it walked to; the s9 heir, out of the cellar by gold toward the
// giantess at the hearth, and in the hall beside her "Nothing here bears on your aim now").
class Hold {
  // asks: what she wants to be so before she will tell it.
  private static readonly files = (asks: string): Record<string, string> => ({
    'jc/road/road.kyr': `Module road "The road" { Place road "the road" is room outdoors.
      Company party "You" of 1 at road. Goal false. }`,
    'jc/road/module.json': JSON.stringify({ version: 1, source: 'road.kyr', rules: ['world'], globals: ['party'],
      exports: { party: 'party', road: 'road' } }),
    'jc/road.campaign.json': JSON.stringify({ version: 1, name: 'road',
      modules: [{ id: 'r', bundle: 'road/module.json' }],
      party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] }),
    'jc/hold/hold.kyr': `Module hold "The hold" {
      Entity party: group "Your company". Place road "the road" is room outdoors.
      Place keep "the keep" is site. Place hall "the hall" is room within keep.
      Place hearth "the hearth" is room within keep. Place cellar "the cellar" is room within keep.
      Passage gate "the gate" is passage between road and hall.
      Passage arch "the arch" is passage between hall and hearth.
      Passage steps "the steps" is stair between hall and cellar.
      Person old "the old giantess" at hearth { Role "a giantess by the fire". Ancestry human. Peaceable. }
      Person carter "the carter" at road { Role "a carter". Ancestry human. Peaceable. }
      Entity why: fact "Why they keep the salt.".
      Relation given(group). Topic tells with old "Ask her why they keep it" when ${asks} {
        Says "She tells you.". On discuss { Assert knows(actor, why). } }
      Objective learn when not knows(party, why) toward old "Learn why they keep the salt.".
      Goal false. }`,
    'jc/hold/module.json': JSON.stringify({ version: 1, source: 'hold.kyr', rules: ['world'],
      imports: ['party', 'road'], roles: { party: { type: 'group' }, road: { type: 'place' } } }),
  });
  // The company on the road, and the hold come into the world after its first pages are drawn.
  static async come(asks: string): Promise<PlaySession> {
    const source = new OverlayBundleSource(NodeBundleSource.shared, this.files(asks));
    const s = await PlaySession.start(source.resolve('jc/road.campaign.json'), 'joined', source);
    await Played.perform(s, 'wait'); await Played.perform(s, 'wait');
    // Its record is begun, as a page drawn begins it.
    expect(CompanyRecall.of(s.campaign).been('r__road')).toBe(true);
    await s.campaign.install({ id: 'h', bundle: source.resolve('jc/hold/module.json'),
      imports: { party: 'r.party', road: 'r.road' } }, source);
    return s;
  }
  static async go(s: PlaySession, ...ways: [by: string, to: string][]) {
    for (const [by, to] of ways) { await Played.perform(s, `go(h__${by},h__${to})`); }
  }
  // Where the gold goes from the cellar and from the hall over it, she once stood beside at the hearth.
  static async back(asks: string): Promise<{ cellar?: string; hall?: string }> {
    const s = await this.come(asks), led = () => GoldBreach.led(s.campaign, new HonestPlayer(s).glanced.glance).gold;
    Pursuit.follow(s.campaign, undefined);
    await this.go(s, ['gate', 'hall'], ['arch', 'hearth'], ['arch', 'hall']);
    Pursuit.follow(s.campaign, 'h__learn');
    await this.go(s, ['steps', 'cellar']);
    const cellar = led();
    await this.go(s, ['steps', 'hall']);
    return { cellar, hall: led() };
  }
  // What the page leads with and says of the aim, in the game played on (here) and in the same game saved there and
  // opened again.
  static led(s: PlaySession) {
    return { here: this.read(s), opened: this.read(PlaySession.resume(JSON.parse(JSON.stringify(s.checkpoint())))) };
  }
  private static read(s: PlaySession) {
    const { glance: g } = new HonestPlayer(s).glanced, where = (id: string) => CompanyRecall.where(s.campaign, id);
    return { acts: g.acts.map(a => a.label), gold: g.acts.filter(a => a.continues).map(a => a.label),
      said: g.continuance?.said, last: [where('h__carter'), where('h__old')] };
  }
}
describe('someone seen in a country taken up after the life began', () => {
  // OR-11361: an aim toward somebody the company had stood beside said that nobody had told it where they were, until
  // they were spoken to or the game was saved and opened again.
  it('is remembered and led toward with no word said to them, alike when the game is opened again', async () => {
    const s = await Hold.come('true'), read: ReturnType<typeof Hold.led>[] = [];
    const at = async (...ways: [by: string, to: string][]) => { await Hold.go(s, ...ways); read.push(Hold.led(s)); };
    expect(CompanyRecall.where(s.campaign, 'h__carter')).toBe('r__road');
    await Hold.go(s, ['gate', 'hall']);
    expect(CompanyRecall.where(s.campaign, 'h__old')).toBeUndefined();
    await Hold.go(s, ['arch', 'hearth']);
    Pursuit.follow(s.campaign, 'h__learn');
    await at(); await at(['arch', 'hall']); await at(['steps', 'cellar']);
    expect(read.map(r => r.here)).toEqual(read.map(r => r.opened));
    expect(read.map(r => r.here.last)).toEqual([1, 2, 3].map(() => ['r__road', 'h__hearth']));
    expect(read.map(r => [...r.here.gold, r.here.said])).toEqual([['Talk to the old giantess', undefined],
      ['To the hearth', undefined], ['To the hall', undefined]]);
  });
  it('is led toward from neither, while they have nothing for the aim', async () => {
    expect(await Hold.back('given(actor)')).toEqual({ cellar: undefined, hall: undefined });
  });
});
