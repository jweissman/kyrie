import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import { StoryChecks } from '../../scripts/story-graph/story-checks';
import { StoryGraph } from '../../scripts/story-graph/story-graph';

// A world read as a graph from its declarations alone, and what is shown of it that can never be: a cellar whose lever
// is inside it, two questions each waiting on the other's answer, a man's name nobody tells, a stone only looked at.
describe('the graph of a story, read and not played', () => {
  const read = (more = '') => new StoryGraph({ player: 'party', module: ModuleParser.parse(`Module t "T" {
    Relation opened(passage).
    Place t__hall "the hall" is room. Place t__yard "the yard" is room. Place t__cellar "the cellar" is room.
    Company party "You" of 1 at t__hall.
    Passage t__arch "the arch" is path between t__hall and t__yard.
    Passage t__hatch "the hatch" is path between t__hall and t__cellar.
    Initially Assert opened(t__arch).
    Entity t__why: fact "Why". Entity t__who: fact "Who". Entity t__name: fact "His name". Entity t__told: fact "Told".
    Action go(actor: group, way: passage, from: place, to: place) "Go" {
      Requires at(actor, from) and connects(way, from, to) and opened(way).
      On success { Assert at(actor, to). Retract at(actor, from). }
    }
    Action t__lever "Pull the lever" { Requires at(party, t__cellar). On success { Assert opened(t__hatch). } }
    Action t__ask_why "Ask why" { Requires knows(party, t__who). On success { Assert knows(party, t__why). } }
    Action t__ask_who "Ask who" { Requires knows(party, t__why). On success { Assert knows(party, t__who). } }
    Action t__name_him "Name him" { Requires knows(party, t__name). On success { Assert knows(party, t__told). } }
    Thing t__idol "the idol" at t__yard is scenery { Marvel. State still "An idol.". State lit "It glows.". }
    ${more}
    Objective t__look when at(party, t__yard) until knows(party, t__told) toward t__idol "See the idol.".
    Goal false.
  }`) });
  const found = (g: StoryGraph) => new Map(new StoryChecks(g).all().map(f => [`${f.check} ${f.id}`, f]));
  it('holds its places, acts, facts, aims and wonders, and which of them play may come to', () => {
    const { nodes, edges, reached } = read();
    expect([...reached].sort()).toEqual(['t__hall', 't__yard']);
    expect(nodes.get('t__cellar')).toEqual({ id: 't__cellar', kind: 'place', reached: false });
    expect(nodes.get('t__idol')).toEqual({ id: 't__idol', kind: 'wonder', reached: true });
    expect(nodes.get('t__look')?.reached).toBe(true);
    expect(edges).toContainEqual({ from: 't__idol', to: 't__yard', kind: 'at' });
    expect(edges).toContainEqual({ from: 'knows(party, t__name)', to: 't__name_him', kind: 'asks' });
  });
  it('says what is never come to, what waits on itself, and what nothing teaches', () => {
    const all = found(read());
    expect(all.has('place t__cellar')).toBe(true);
    expect(all.has('place t__yard')).toBe(false);
    expect(all.has('behind t__ask_why')).toBe(true);
    expect(all.get('act t__name_him')?.why).toBe('waits on knows(party, t__name)');
    expect(all.has('endless t__look')).toBe(true);
  });
  it('says of a wonder that nothing meets it, until something does', () => {
    const touched = 'Action t__touch "Touch it" { Requires at(party, t__yard) and state(t__idol, still). }';
    expect(found(read()).has('unmet t__idol')).toBe(true);
    expect(found(read(touched)).has('unmet t__idol')).toBe(false);
    const looked = 'Initially Assert suits(t__idol, looking).';
    expect(found(read(looked)).has('unmet t__idol')).toBe(true);
    expect(found(read(`${looked} Initially Assert answers(t__idol, looking).`)).has('unmet t__idol')).toBe(false);
  });
});
