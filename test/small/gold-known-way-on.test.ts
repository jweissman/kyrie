import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// The gold toward a site goes on along the way the frontier says is known (OR-8860): on s7 a ranger's aim, the crown
// out of the barrow under the beeches, was gold from the green into the old woods, and at the wood's edge the frontier
// said the way toward the barrow known (Itineraries.plan, on to the barrow's mouth) while no way there acted on it
// (KnownWays.first, asked for the site itself and never a room within it), so the page's leads went back by the store
// and the green for the rest of 200 moves. The step's first leg is the known way's, read from the same itinerary.
const country = `
  Place town "Brookland" is settlement.
  Place green "the green" is room within town outdoors.
  Place edge "the wood's edge" is room outdoors.
  Place ride "the old ride" is room outdoors.
  Place field "the flattened barley" is room outdoors.
  Place barrow "the barrow under the beeches" is site.
  Place mouth "the barrow's mouth" is room within barrow outdoors.
  Passage path "the path up into the old woods" is path between green and edge.
  Passage barley "the barley's gap" is path between edge and field.
  Passage into "the old ride under the trees" is path between edge and ride.
  Passage slope "the slope up to the mound" is path between ride and mouth.
  Company party "You" of 1 at green.
  Entity crown_out: fact "The crown is out of the barrow.".
  Objective bring when not knows(party, crown_out) toward barrow "Bring the crown of the first king out of the barrow.".
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human' as const, classId: 'ranger' as const }];
describe('a known way toward a site', () => {
  it('is gold leg by leg from where the frontier would say it is known, never said known with nothing going on', async () => {
    const t = await Tiny.start(country, { party, horizon: ['inhabitants'], unread: true });
    // The woods walked once, the barrow's mouth seen from the ride, never gone into.
    await t.play('>t__edge', '>t__ride', '>t__edge', '>t__green');
    const led: string[] = [];
    for (let n = 0; n < 5; n++) {
      const gold = t.follow('bring').glance.acts.find(a => a.continues);
      led.push(gold?.choice ?? `frontier: ${t.glance.continuance?.said ?? ''}`);
      if (!gold) { break; }
      await t.perform(gold.command!);
    }
    expect(led.slice(0, 3)).toEqual(['exit:t__edge', 'exit:t__ride', 'exit:t__mouth']);
  });
});
// For the lamp on the ledge under the fallen stones, the stones on the dead man's map, the gold led from the woods'
// edge up to an old fold, the nearer of two ways not yet seen, and from the fold back down to the edge (the blind
// returner of 27 December, P99 and P100; OR-12606).
// church: the stair come to from the town too, the long way round, through the crypt (OR-13410).
const woods = (told: boolean, church = '') => `
  Place town "Brookland" is settlement.
  Place green "the green" is room within town outdoors.
  Place wood "the old woods" is site.
  Place edge "the edge of the woods" is room within wood outdoors.
  Place fold "the old fold" is room within wood outdoors.
  Place ride "the old ride" is room within wood outdoors.
  Place stones "the fallen stones" is room within wood outdoors.
  Place stair "the stair under the fallen stones" is room within town underground.
  Passage path "the path up" is path between green and edge taking 20 minutes.
  Passage foldway "the path out to the fold" is path between edge and fold taking 20 minutes.
  Passage into "the way under the trees" is path between edge and ride taking 30 minutes.
  Passage beeches "the deer-path" is path between ride and stones taking 30 minutes.
  Entity slot: fact "Between two of the stones a slot goes down.".
  Passage down "the slot" is stair between stones and stair hidden until slot.
  ${church}
  Entity marked: fact "The dead man's map marks the fallen stones.".
  Initially Assert leadsTo(marked, stones). Initially Assert leadsVia(marked, into).
  Initially Assert leadsVia(marked, beeches).
  ${told ? 'Initially Assert established(marked). Initially Assert knows(party, marked).' : ''}
  Company party "You" of 1 at green.
  Objective lamp when not been(party, stair) toward stair "Light the lamp on the ledge under the fallen stones.".
  Goal false.`;
describe('an aim at a place nobody has found the way down to', () => {
  const gold = async (told: boolean | string, ...way: string[]) => {
    const t = await Tiny.start(woods(!!told, typeof told === 'string' ? told : ''), { party, horizon: ['inhabitants'], unread: true });
    await t.play(...way);
    return t.follow('lamp').gold.map(a => a.label);
  };
  it('leads to where it is gone down from, once that is told of, and not up another way unseen', async () => {
    expect(await gold(true, '>t__edge')).toEqual(['To the old ride']);
    // Not told of, the woods are still to be looked through, and nothing says where the way down is.
    expect(await gold(false, '>t__edge')).toEqual(['To the old fold']);
  });
  // A way known round by the church's crypt is the gold from the green and the wood's edge, being the sooner; from the
  // ride the stones are, half an hour up the slope, where it had turned back through the town (OR-13410).
  it('leads on to it from near by, and not back out by a longer way that is known', async () => {
    const crypt = 'Passage breach "the hole in the crypt wall" is path between green and stair taking 25 minutes.';
    expect(await gold(crypt)).toEqual(['Down to the stair under the fallen stones']);
    expect(await gold(crypt, '>t__edge')).toEqual(['Enter Brookland']);
    expect(await gold(crypt, '>t__edge', '>t__ride')).toEqual(['To the fallen stones']);
  });
});
// Sent to a track that leaves a clearing in the woods, with a field and the ride both unseen from their edge, the gold
// had gone out to the green and back to the edge, over and over (s7's fifth homecoming), or first out to the field,
// that nobody had named (OR-13418). The Corrow has a second gate, gone to through the town. Under a roof the rooms on
// the way are come upon, and never told.
const track = (kept = 'outdoors') => `
  Place town "Brookland" is settlement.
  Place green "the green" is room within town outdoors.
  Place gate "the gate of the Corrow" is room outdoors.
  Place wood "the old woods" is site within town.
  Place edge "the edge of the woods" is room within wood ${kept}.
  Place field "the flattened barley" is room within wood ${kept}.
  Place ride "the old ride" is room within wood ${kept}.
  Place clearing "the burners' clearing" is room within wood ${kept}.
  Place west "the west track" is room within wood ${kept}.
  Passage path "the path up" is path between green and edge taking 20 minutes.
  Passage road "the coast road" is road between green and gate taking 300 minutes.
  Passage barley "the gap in the barley" is path between edge and field taking 10 minutes.
  Passage into "the way under the trees" is path between edge and ride taking 30 minutes.
  Passage burnway "the burners' track" is path between ride and clearing taking 20 minutes.
  Entity told: fact "A track goes west from the burners' clearing.".
  Passage out "the west track" is path between clearing and west taking 30 minutes hidden until told.
  Initially Assert established(told). Initially Assert knows(party, told).
  Company party "You" of 1 at green.
  Objective corrow when not (been(party, west) or been(party, gate)) toward west "Take the west track from {clearing}.".
  Goal false.`;
describe('an aim at a place in the woods that the company was told the way to', () => {
  // The gold's presses from where a company has walked to, each with where it comes to.
  const presses = async (...way: string[]) => {
    const t = await Tiny.start(track(), { party, horizon: ['inhabitants'] }), led: string[] = [];
    await t.play(...way);
    t.follow('corrow');
    while (led.length < 6 && t.where() !== 't__west') {
      const label = t.gold.map(a => a.label).join();
      await t.perform(t.glance.acts.find(a => a.continues)!.command!);
      led.push(`${label}: ${t.where()!.slice(3)}`);
    }
    return led;
  };
  const told = ['To the old ride: ride', "To the burners' clearing: clearing", 'To the west track: west'];
  it('leads there by that way, a stretch at a time, past a nearer field and never back out of the woods', async () => {
    expect(await presses()).toEqual(['Into the old woods: edge', ...told]);
  });
  // Ground walked is gone over whole (OR-13449), and what was only told of is gone a stretch at a time from its end.
  it('goes whole over as much of that way as it has walked, and on from there as it was told', async () => {
    expect(await presses('>t__edge', '>t__ride', '>t__clearing', '>t__ride', '>t__edge', '>t__green')).toEqual(told.slice(1));
  });
  it('tells no way through rooms not yet seen under a roof', async () => {
    const t = await Tiny.start(track('indoors'), { party, horizon: ['inhabitants'], unread: true });
    await t.play('>t__edge');
    expect(t.follow('corrow').glance.lead).toEqual({ aim: 't__corrow', source: 'beyond', next: ['t__west'] });
  });
});
// But never out of the site to it: in Ironkeep, whose road the debt's aim is told by, the gold had led back out to a
// village up that road, only heard of, with the keep's rooms unseen (CI on 27 December, four led walks; OR-12606).
const keep = `
  Place road "the road below the keep" is room outdoors.
  Place village "Riverview" is room outdoors.
  Place keep "the keep" is site.
  Place gate "the gate-passage" is room within keep indoors.
  Place yard "the inner yard" is room within keep indoors.
  Passage arch "the gate" is door between road and gate.
  Passage arcade "the arcade" is path between gate and yard.
  Passage north "the north road" is path between road and village taking 60 minutes.
  Entity heard: fact "Riverview is up the north road.".
  Initially Assert leadsTo(heard, village). Initially Assert leadsVia(heard, north).
  Initially Assert established(heard). Initially Assert knows(party, heard).
  Entity paid: fact "The debt is paid.".
  Company party "You" of 1 at road.
  Objective debt when not knows(party, paid) toward road "Find something to pay the debt with in the keep.".
  Goal false.`;
describe('an aim told by the road before a site', () => {
  it('leads on through the site from inside it, never out to a place up that road', async () => {
    const t = await Tiny.start(keep, { party, horizon: ['inhabitants'], unread: true });
    await t.play('>t__gate');
    expect(t.follow('debt').glance.lead).toMatchObject({ source: 'deeper', next: ['t__yard'] });
  });
});
