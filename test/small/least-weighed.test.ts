import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { EntityIndex, type Operator } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import type { CampaignView } from '../../src/campaign-view';
import type { Creature } from '../../src/creature';
import type { Trial } from '../../src/presentation/rehearsed';
import { Keepers, type WayInfo } from '../../src/process';
import { ChoiceFight } from '../../src/ui/choice-fight';
import { AimAside } from '../../src/presentation/aim-aside';
import { CompanyRecall } from '../../src/presentation/company-recall';
import { DangerSense } from '../../src/presentation/danger-sense';
import { Guarded } from '../../src/presentation/guarded';
import { KnownWays } from '../../src/presentation/known-ways';
import { OpenQuestion } from '../../src/presentation/open-question';
import { PlayerRevision } from '../../src/presentation/player-revision';
import { SiteOutsides } from '../../src/presentation/site-outsides';
import { SiteRest } from '../../src/presentation/site-rest';
import { Stranded } from '../../src/presentation/stranded';
import { WayPast } from '../../src/presentation/way-past';
import type { Promoted } from '../../src/presentation/glance-types';
import type { Candidate } from '../../src/presentation/promotion';
import type { Screen } from '../../src/presentation/screen-types';

// A page plays out the fights that something on it turns on, and no others (OR-13133). Every band on the way to eight
// rooms of a site was weighed by each question before the quiet room that the page led to; every room on the way out,
// before the way; and a man on the road whole and both ways, for a row that then said nothing of him.
const wolves = (id: string, at: string) => `Person ${id} "the ${id}" at ${at} { Role "${id}, grey-muzzled".
  Species wolf. Numbers 2. Level 1. Temperament territorial. Lair ${at}. }`;
const works = (quiet = true) => `
  Place town "Hythe" is settlement.
  Place green "the green" is room within town outdoors.
  Place works "the old workings" is site.
  ${[['stair', 'the stair foot'], ['kennel', 'the kennel'], ['midden', 'the midden'], ['hall', 'the hall'],
    ['nook', 'the nook']].map(([id, name]) => `Place ${id} "${name}" is room within works underground.`).join('\n  ')}
  Passage steps "the steps" is stair between green and stair taking 5 minutes.
  Passage gap "the gap" is path between stair and kennel taking 1 minutes.
  Passage hole "the hole" is path between stair and midden taking 1 minutes.
  Passage arch "the arch" is path between stair and hall taking 5 minutes.
  Passage crack "the crack" is path between hall and nook taking 5 minutes.
  ${wolves('hounds', 'kennel')}
  ${wolves('curs', 'midden')}
  ${quiet ? '' : `${wolves('dogs', 'hall')}\n  ${wolves('whelps', 'nook')}`}
  Company party "You" of 2 at green.
  Goal at(party, nook).`;
const party = ['Wenna', 'Thea'].map(name =>
  ({ name, raceId: 'human' as const, classId: 'warrior' as const, outfit: 'own' as const }));
const below = async (quiet?: boolean) => {
  const t = await Tiny.start(works(quiet), { party, seed: 'least', horizon: ['inhabitants', 'probing', 'needs'] });
  await t.perform('go(t__steps,t__stair)');
  DangerSense.forget();
  return t;
};
// What is said, and by how many fights played for it.
const played = <T>(say: () => T): { said: T; fights: number } => {
  const from = DangerSense.played, said = say();
  return { said, fights: DangerSense.played - from };
};

describe('the fights a page has no need of', () => {
  beforeEach(() => { DangerSense.forget(); });
  it('are not played for the rooms nearer than the quiet one that the rest of a site is gone to by', async () => {
    const { campaign } = await below(), at = { campaign };
    expect(played(() => SiteRest.way(at, 't__stair', 't__works'))).toEqual({ said: ['t__hall'], fights: 0 });
    // Asked why it goes round, they are what it goes round, and are weighed.
    expect(Guarded.dreading(campaign, 't__kennel')).toBeDefined();
  });
  it('are not played past the first room open to the company, asked whether anything of a site is left', async () => {
    const quiet = await below(), some = await below(false);
    expect(played(() => SiteRest.any({ campaign: quiet.campaign }, 't__stair', 't__works')))
      .toEqual({ said: true, fights: 0 });
    DangerSense.forget();
    const any = played(() => SiteRest.any({ campaign: some.campaign }, 't__stair', 't__works'));
    expect(any.said).toBe(!!SiteRest.way({ campaign: some.campaign }, 't__stair', 't__works'));
  });
  it('are not played for a band on no way that the company would go by', async () => {
    const { campaign } = await below();
    expect(played(() => WayPast.clear(campaign, 't__stair', id => id === 't__green')))
      .toEqual({ said: ['t__green'], fights: 0 });
  });
  // A hard fight that nobody would likely fall in, for a man on the road whose row had no word of it: 288 fights.
  it('are not reckoned whole for words that say nothing of the fight they could come to', () => {
    const act = { id: 'ask', schema: 'ask' } as unknown as Operator, failing = { band: 'man', now: true }, asked: string[] = [];
    const reckon = (band: string, coming = false) => {
      asked.push(`${band} ${coming}`);
      return { danger: 'grave' as const, text: 'You may well lose to him.' };
    };
    expect([ChoiceFight.of(act, { failing }, reckon, () => false), asked]).toEqual([undefined, []]);
    // Where either way of it asks, struck at or falling on the company, it is said, as the worse of the two.
    expect(ChoiceFight.of(act, { failing }, reckon, (_, coming) => !coming)).toMatchObject({ failed: true, band: 'man' });
    expect(asked).toEqual(['man true', 'man false']);
  });
});

// Asked of several bands at once, a page is answered by whichever is plain the soonest (OpenQuestion, OR-13453). In
// the order they are come to, one near a line of its odds had been played out to the last, 192 fights, before the
// next was looked at, whom six settle; and theirs was the answer. How each fight goes is given here, by who is
// fought: rats lost to by nobody, bears by all; wolves won three times in five, on the very line of a fight beyond
// the company, and goblins seven in ten.
const pit = async (...of: ('rat' | 'bear' | 'wolf' | 'goblin')[]) => {
  const rooms = ['stair', 'hall', 'nook'], t = await Tiny.start(`Place green "the green" is room outdoors.
    Place pit "the pit" is site. ${rooms.map(id => `Place ${id} "the ${id}" is room within pit underground.`).join(' ')}
    Passage steps "the steps" is stair between green and stair. Passage arch "the arch" is path between stair and hall.
    Passage crack "the crack" is path between hall and nook.
    ${of.map((kind, i) => `Person pack${i} "the pack" at ${rooms[i]} { Role "a pack". Species ${kind}. Numbers 1. }`).join(' ')}
    Relation found(group). Objective ring when not found(party) toward hall "Find the ring.".
    Initially Assert been(party, hall). Company party "You" of 2 at green. Goal false.`,
  { party, seed: 'least', horizon: ['inhabitants'] });
  const { campaign } = t.follow('ring');
  DangerSense.forget();
  return campaign;
};
const fought = (_: unknown, [foe]: Creature[], { seed }: { seed: string }): Trial => {
  const n = Number(seed.split(':').at(-1)), three = n % 5 % 2 === 0;
  const won = { rat: true, wolf: three, goblin: three || n % 10 === 1 }[foe!.raceId] ?? false;
  return { won, lead: !won, fell: [], hurt: 0, harmed: false, blows: 1, blunted: 0, hurtBy: [] };
};
describe('a question of several fights', () => {
  beforeEach(() => {
    // Asked afresh, with nothing kept of what the page drawn as it began had asked.
    PlayerRevision.keeping = false;
    spyOn(DangerSense as unknown as { fought: typeof fought }, 'fought').mockImplementation(fought);
  });
  afterEach(() => { PlayerRevision.keeping = true; mock.restore(); DangerSense.forget(); });
  const warded = (campaign: CampaignView) => played(() => Guarded.warded(campaign, 't__stair', 't__green'));
  it('is answered by the plainest of them, wherever it stands', async () => {
    expect(warded(await pit('wolf', 'rat', 'bear'))).toEqual({ said: false, fights: 18 });
    const past = await pit('wolf', 'bear'), way = ['t__green', 't__stair', 't__hall'];
    expect(played(() => Stranded.shuns(past, way))).toEqual({ said: true, fights: 18 });
    DangerSense.forget();
    const leg = (from: string, to: string) => [from, [{ from, to, status: 'open' }]] as unknown as [string, WayInfo[]];
    spyOn(KnownWays, 'graph').mockReturnValue(new Map([leg('t__green', 't__stair'), leg('t__stair', 't__hall')]));
    expect(played(() => WayPast.clear(past, 't__green', id => id === 't__hall', { lesser: true })))
      .toEqual({ said: undefined, fights: 18 });
    // A room come to only past two, the nearer of them on the line and the other plainly beyond the company.
    const shut = await pit('bear', 'wolf'), at = { world: shut.world, byId: EntityIndex.of(shut.module.entities).byId };
    const clear = (room: string) => OpenQuestion.some(Keepers.bands(shut, room)
      .map(band => DangerSense.open(shut, 'beyond', band))).not;
    expect(played(() => SiteOutsides.open(at, 't__nook', clear).answer())).toEqual({ said: false, fights: 18 });
  });
  it('that no few of them could answer yes plays none, and one on the line is not played to the last', async () => {
    expect(warded(await pit('bear', 'bear'))).toEqual({ said: false, fights: 0 });
    expect(warded(await pit('bear', 'bear', 'bear'))).toEqual({ said: true, fights: 18 });
    // By the side it lies on, as it would be played to the last: neither a warning lost to it, nor one it makes.
    expect(warded(await pit('wolf', 'wolf', 'wolf'))).toEqual({ said: true, fights: 72 });
    expect(warded(await pit('wolf', 'goblin', 'wolf'))).toEqual({ said: false, fights: 60 });
  });
  // On the line, and nothing turns on it: the way out goes by them, or there is none.
  it('that no way goes round is not asked, and is once another way is open', async () => {
    const campaign = await pit('wolf', 'wolf'), rooms = ['t__nook', 't__hall', 't__stair', 't__green'];
    const leg = (from: string, ...to: string[]) => [from, to.map(id => ({ from, to: id, status: 'open' }))] as const;
    const ways = (...also: (readonly [string, readonly object[]])[]) => spyOn(KnownWays, 'graph')
      .mockReturnValue(new Map([...rooms.slice(0, -1).map((r, i) => leg(r, rooms[i + 1]!)), ...also]) as never);
    spyOn(KnownWays, 'way').mockReturnValue({ legs: rooms.slice(1).map(to => ({ to })) } as never);
    const out = () => played(() => WayPast.first(campaign, 't__nook', id => id === 't__green'));
    ways();
    expect(out()).toEqual({ said: 't__hall', fights: 0 });
    ways(leg('t__nook', 't__hall', 't__shaft'), leg('t__shaft', 't__green'));
    expect(out()).toEqual({ said: 't__shaft', fights: 36 });
  });
  // Led further in, nothing the page says turns on who is on the way out; led out by them, it does.
  it('that the way out goes by is not asked of a company led the other way', async () => {
    const campaign = await pit('rat', 'wolf'), ends = ['t__hall', 't__stair', 't__green'];
    const leg = (from: string, ...to: string[]) => [from, to.map(id => ({ from, to: id, status: 'open' }))] as const;
    spyOn(KnownWays, 'graph').mockReturnValue(new Map([leg('t__nook', 't__hall', 't__deep'), leg('t__hall', 't__stair'),
      leg('t__stair', 't__green')]) as never);
    spyOn(KnownWays, 'way').mockReturnValue({ legs: ends.map(to => ({ to })) } as never);
    spyOn(CompanyRecall, 'of').mockReturnValue({ been: () => true, sawAt: () => undefined } as never);
    const screen = { place: { id: 't__nook' }, exits: ['t__hall', 't__deep'].map(id => ({ id: `to ${id}`,
      destination: { id } })) } as unknown as Screen;
    const led = (to: string) => played(() => WayPast.led(campaign, screen, { acts: [{ choice: to, exit: `to ${to}`,
      why: 'leads', continues: true }] as unknown as Promoted[], cands: [{ choice: to, exit: `to ${to}`, kind: 'way',
      does: 'go', whys: [], marks: [] }] as unknown as Candidate[], continuance: { kind: 'frontier', said: '' } }).said);
    expect(led('t__deep')).toEqual({ said: undefined, fights: 0 });
    const out = led('t__hall');
    expect([out.said, out.fights > 0]).toEqual([expect.stringMatching(/^The way out is by the hall/), true]);
  });
  // Whether an aim waits is one thing, and in what words another: a page passes over each aim held by the first alone.
  it('that only the words of an aim turn on is played where they are told', async () => {
    const campaign = await pit('rat', 'wolf'), by = played(() => AimAside.keeper(campaign, { place: { id: 't__green' } })!);
    expect(by.fights).toBeLessThanOrEqual(24);
    const told = played(() => by.said.said);
    expect([told.said, told.fights > 100]).toEqual([expect.stringMatching(/^Your aim waits: The hall/), true]);
  });
});
