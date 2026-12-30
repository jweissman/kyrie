import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import type { CampaignEvent } from '../../src/record/command-event';
import { LivedChecks } from '../../scripts/story-graph/lived-checks';
import { PlayedLife } from '../../scripts/story-graph/played-life';
import { StoryGraph } from '../../scripts/story-graph/story-graph';

// The story graph held to lives lived (OR-13683): every place a life comes to, every act it takes, of the things it
// took it of, and every fact it learns is reached in its world's graph. How a miss is said, here, of a life made up;
// the lives themselves are held where they are played already: the kept traces' in test/traces, an adventure's to its
// end in test/cleave.
describe('the story graph held to a played life', () => {
  const graph = () => new StoryGraph({ player: 'party', module: ModuleParser.parse(`Module t "T" {
    Relation opened(passage).
    Place t__hall "the hall" is room. Place t__yard "the yard" is room. Place t__cellar "the cellar" is room.
    Company party "You" of 1 at t__hall.
    Passage t__arch "the arch" is path between t__hall and t__yard.
    Passage t__hatch "the hatch" is path between t__hall and t__cellar.
    Initially Assert opened(t__arch).
    Entity t__name: fact "His name". Entity t__told: fact "Told".
    Action go(actor: group, way: passage, from: place, to: place) "Go" {
      Requires at(actor, from) and connects(way, from, to) and opened(way).
      On success { Assert at(actor, to). Retract at(actor, from). }
    }
    Action t__name_him "Name him" { Requires knows(party, t__name). On success { Assert knows(party, t__told). } }
    Action t__call "Call" { Requires at(party, t__yard). On success { Assert knows(party, t__told). } }
    Observe t__sign at t__hall when true "A board points to {t__yard}.".
    Thing t__idol "the idol" at t__yard is scenery { Marvel. State still "An idol.". State lit "It glows.". }
    Goal false.
  }`) });
  const event = (declaration: string, changes: string[], bindings: Record<string, string> = {}): CampaignEvent =>
    ({ action: `${declaration}(${Object.values(bindings).join(',')})`, act: { installation: 't', declaration }, changes,
      elapsed: 0, result: 'success', combat: [], resolution: { bindings } as unknown as CampaignEvent['resolution'] }) as CampaignEvent;
  const going = (way: string, to: string) => event('go', ['- at(party, t__hall)', `+ at(party, ${to})`],
    { actor: 'party', way, from: 't__hall', to });
  it('names what a life came to and its graph does not: a place, an act, one of other things, a fact', () => {
    const life = new PlayedLife([going('t__arch', 't__yard'), event('t__call', ['+ knows(party, t__told)']),
      going('t__hatch', 't__cellar'), event('t__name_him', ['+ knows(party, t__name)']), event('t__fly', [])], 'party', 't__hall');
    expect(new LivedChecks(graph()).misses(life)).toEqual([
      { kind: 'place', id: 't__cellar', why: 'the graph comes to it by no way' },
      { kind: 'fact', id: 't__name', why: 'nothing the graph reaches teaches it' },
      { kind: 'act', id: 'go(party,t__hatch,t__hall,t__cellar)', why: 'not of these: opened(t__hatch)' },
      { kind: 'act', id: 't__name_him()', why: 'the graph never comes to it: knows(party, t__name)' },
      { kind: 'act', id: 't__fly()', why: 'its world declares no such act' }]);
  });
  it('counts apart what is possible, what is told of before it is come to, and what was met', () => {
    const of = graph(), life = new PlayedLife([event('t__call', ['+ knows(party, t__told)'])], 'party', 't__hall');
    expect(new LivedChecks(of).counts([life])).toEqual({
      place: { possible: 2, signposted: 1, met: 1 }, wonder: { possible: 1, signposted: 1, met: 0 },
      act: { possible: 2, met: 1 }, fact: { possible: 1, met: 1 } });
  });
});
