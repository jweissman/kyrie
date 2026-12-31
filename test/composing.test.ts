import { describe, expect, it } from 'bun:test';
import type { Module } from 'kyr-lang';
import { Campaign } from '../src/campaign/campaign';
import type { Unasked } from '../src/campaign/composing';
import { ComposedWorlds } from '../scripts/story-graph/composed-worlds';
import { StoryGraph } from '../scripts/story-graph/story-graph';
import { ComposedApart, type Written } from './support/composed-apart';

const hearth = (more: string): Written => ({ exports: ['party', 'maud', 'hall', 'town', 'shire', 'stair'], kyr: `
  Place shire "the shire" is region. Place town "the town" is settlement within shire.
  Place hall "the hall" is room within town outdoors. Place yard "the yard" is room within town outdoors.
  Place cellar "the cellar" is room within town outdoors.
  Company party "You" of 1 at hall. Person maud "Maud" at hall { Peaceable. }
  Passage lane "the lane" is path between hall and yard.
  Passage stair "the stair" is path between hall and cellar opening when able(maud) "The stair is shut.".
  Kind cup_kind "a silver cup" is treasure worth 5 weighing 1 described "A silver cup.".
  Item cup "the silver cup" is cup_kind at yard. ${more}
  Goal false.` });
const shed: Written = { exports: ['oswin'], imports: { hall: 'hearth.hall', town: 'hearth.town' }, kyr: `
  Place hall "the hall" is room. Place town "the town" is settlement.
  Place shed "the shed" is room within town outdoors. Person oswin "Oswin" at shed { Peaceable. }
  Passage path "the path" is path between hall and shed.` };
const loft = (more: string, conditions: Record<string, string[]>, who: string): Written => ({ conditions,
  imports: { who, stair: 'hearth.stair', hall: 'hearth.hall', town: 'hearth.town', shire: 'hearth.shire' }, kyr: `
  Entity who: group "somebody". Entity stair: passage "the stair". Place hall "the hall" is room.
  Place town "the town" is settlement. Place shire "the shire" is region.
  Place attic "the attic" is room within town outdoors.
  Passage ladder "the ladder" is path between hall and attic. ${more}` });

interface Planted { first?: string; last?: string; asks?: Record<string, string[]>; who?: string }
// What the world's own modules say of it joined.
const said = ({ entities, objectives = [], initial }: Module) => ({ objectives: objectives.map(o => o.id),
  entities: entities.map(e => e.id).filter(id => /^(hearth|shed|loft)__/.test(id)), changes: initial.length });
const asked = (unasked: readonly Unasked[]) => unasked.map(({ by, role, entity }) => `${by}: ${role} ${entity}`);
const planted = (name: string, at: Planted) => ComposedApart.source(name, { hearth: hearth(at.first ?? ''), shed,
  loft: loft(at.last ?? '', at.asks ?? {}, at.who ?? 'hearth.maud') });

// Two things of a module turn on the world it comes into: what its roles ask of whoever fills them (RoleRequirements),
// and the surveys a guild makes (VenturingSurveys). No shipped campaign has either as it is composed (OR-13898), so
// they are planted here.
describe('a country composed with no game begun in it', () => {
  const both = async (name: string, at: Planted) => {
    const { source, path } = planted(name, at), fold = await ComposedApart.of({ source, path }, 'story');
    return { fold, game: () => Campaign.load(path, 'story', source) };
  };
  it.each<[string, Planted, string]>([
    ['what is declared', { asks: { who: ['peaceable(who)'] } }, 'loft: who hearth__maud'],
    ['whether somebody is able', { asks: { who: ['able(who)'] } }, 'loft: who hearth__maud'],
    ['whether a way is open that opens as the game begins', { asks: { stair: ['not unopened(stair)'] } },
      'loft: stair hearth__stair'],
  ])('is the game\'s own, and says that a role is still to ask %s', async (name, at, unasked) => {
    const { fold, game } = await both(name, at);
    expect(said(fold.module)).toEqual(said((await game()).module));
    expect(asked(fold.unasked)).toEqual([unasked]);
  });
  it.each<[string, Planted, string[]]>([
    ['a thing where it lies', { last: 'Initially Assert guildRange(hall, shire).' }, ['hearth__cup__guild_survey']],
    ['no thing the company is handed as it begins', { last: 'Initially Assert guildRange(hall, shire).',
      first: 'Initially Assert handed(cup, party).' }, []],
  ])('has the game\'s own surveys, of %s', async (name, at, surveys) => {
    const { fold, game } = await both(name, at);
    expect(said(fold.module)).toEqual(said((await game()).module));
    expect(fold.module.objectives?.map(o => o.id) ?? []).toEqual(surveys);
  });
  // Nobody of a later module is anything yet but what is declared of them, as the next comes in: everyone is made
  // able, awake or paid once the last is in (Campaign.enter). So the fold is no promise that a module comes in.
  it('says what a game refuses: whether somebody of a later module is able', async () => {
    const { fold, game } = await both('able, of a later module', { asks: { who: ['able(who)'] }, who: 'shed.oswin' });
    expect(asked(fold.unasked)).toEqual(['loft: who shed__oswin']);
    expect(said(fold.module).entities).toContain('loft__attic');
    // And its graph lists it so, for whoever reads the graph.
    const { source, path } = planted('able, of a later module', { asks: { who: ['able(who)'] }, who: 'shed.oswin' });
    const world = await ComposedWorlds.begun({ scenario: path, seed: 'story' }, source);
    expect(world.unasked).toEqual(fold.unasked);
    expect(new StoryGraph(world).nodes.has('loft__attic')).toBe(true);
    await expect(game()).rejects.toThrow('Unsatisfied requirement for role who: shed__oswin');
  });
});
