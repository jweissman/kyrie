import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['conflict', 'probing'], ...options });

// The aim followed and its next step are one record, read by every client (US-07, PD-08): the aim, where its next step
// was learned, and the step. At a1's Mistlake the brothers' errand had named only the place the company stood in, and
// nothing said the speaking door was the step: the old writing is read in the hall beyond it (PB-16b). The record says
// so without gilding the door's grave words (the lead's ruling, 15 November; test/speaking-door-business).
const hold = `
  Place moor "the moor" is wilderness.
  Place lane "the drove lane" is room within moor outdoors.
  Place porch "the porch of the hold" is room within moor outdoors.
  Place hold "the old hold" is site within moor.
  Place hall "the carved hall" is room within hold indoors.
  Passage track "the track" is path between lane and porch.
  Passage arch "the arch" is door between porch and hall.
  Company party "You" of 1 at lane.
  Entity history: fact "Who made the hold".
  Thing slab "the fallen slab" on arch {
    State shut blocking "A fallen slab fills the arch.".
    State aside "The slab lies heaved aside, and the arch is open.".
    Change heave "Heave the slab aside" from shut to aside.
  }
  Observe carving at hall when true "Words are cut along the wall, of the hold's makers." teaches history.
  Objective writing when not knows(party, history) toward porch "Read the old writing at {porch}.".
  Goal false.`;
const green = `
  Place hythe "Hythe" is settlement.
  Place green "the green at Hythe" is room within hythe outdoors.
  Place yard "the churchyard" is room within hythe outdoors.
  Place crypt "the crypt" is room within hythe underground 1 down.
  Passage gate "the lych-gate" is gate between green and yard.
  Passage stair "the crypt stair" is stair between yard and crypt.
  Company party "You" of 1 at green.
  Person dead "the restless dead" at crypt { Role "the dead, up out of their graves". Species zombie. }
  Objective crypt when true toward dead by yard "Lay the dead under {yard}.".
  Goal false.`;

// An aim that waits on having been somewhere further in (a work's _sought: a1's cistern, down to its spring-head) names
// only the work; at its door the gold walker had nothing led (PB-16), the door's tries not the aim's step.
// Work to be asked after at a house on a green, whose other way goes into woods where the same may be seen (OR-13179).
const village = `
  Place road "the road in" is room outdoors. Place green "the green" is room outdoors.
  Place house "Aiden's house" is room indoors.
  Place wood "the old woods" is site.
  Place margin "the wood's edge" is room within wood outdoors.
  Passage lane_in "the road" is road between road and green. Passage door "the door" is door between green and house.
  Passage up "the path up" is path between green and margin.
  Person keeper "Aiden" at house { Role "a healer". Ancestry human. Peaceable. Pronouns he. }
  Entity stones: fact "Old stones lie in the woods.". Entity heard: fact "Work is heard of at Aiden's house.".
  Initially Assert established(heard). Initially Assert knows(party, heard). Initially Assert tellsWhere(heard, keeper, house).
  Observe seen at margin as fixture when true "Grey stones lie in a row." teaches stones.
  Company party "You" of 1 at road.
  Objective work when not knows(party, stones) toward keeper "Ask at {house} after the work.".
  Goal false.`;
const head = hold.replace(/Observe carving[^\n]*\n\s*Objective writing[^\n]*/,
  'Objective writing when not been(party, hall) toward porch "Go down into the old hold.".');

// An aim to go through a place (EX-03: to explore it, as such): it waits on having been in each of its rooms, and its
// gold goes room by room, back through the hall from a side room, until it is done.
const survey = `
  Place moor "the moor" is wilderness.
  Place porch "the porch of the hold" is room within moor outdoors.
  Place hold "the old hold" is site within moor.
  Place hall "the carved hall" is room within hold indoors.
  Place well "the well-room" is room within hold indoors.
  Place store "the store" is room within hold indoors.
  Passage arch "the arch" is door between porch and hall.
  Passage low "the low door" is door between hall and well.
  Passage side "the side door" is door between hall and store.
  Company party "You" of 1 at porch.
  Objective survey when not (been(party, well) and been(party, store)) toward porch "Go through the old hold.".
  Goal false.`;

// Works found by either of two ways in: found by one, the other is no step of an aim held once they are found.
const found = `
  Place green "the green" is room outdoors.
  Place lane "the back lane" is room outdoors.
  Place works "the old workings" is site.
  Place pit "the pit" is room within works indoors.
  Place den "the den" is room within works indoors.
  Passage street "the street" is path between green and lane.
  Passage mouth "the mouth" is door between lane and pit.
  Passage crack "the crack" is door between pit and den.
  Company party "You" of 1 at green.
  Entity news: fact "The news".
  Milestone works_found "found the old workings" worth 25 when been(party, pit) or been(party, den).
  Observe post at green when achieved(works_found) "The news is posted here." teaches news.
  Objective far when achieved(works_found) and not knows(party, news) toward green "Learn the news on {green}.".
  Goal false.`;

describe('the aim followed and its next step', () => {
  it('is never a room that would only bring about what is done already', async () => {
    const t = await start(found);
    await t.play('To the back lane', 'Into the old workings');
    t.follow('far');
    expect(t.glance.lead).toEqual({ aim: 't__far', source: 'toward', next: ['t__green'] });
  });
  it('goes room by room through a place the aim waits on having been in, and back through the hall', async () => {
    const t = await start(survey);
    t.follow('survey');
    const gone: string[] = [];
    for (let i = 0; i < 6 && t.gold[0]; i++) {
      gone.push(t.gold[0].label);
      await t.perform(t.gold[0].command ?? t.gold[0].choice);
    }
    expect(gone).toEqual(['Into the old hold', 'To the store', 'To the carved hall', 'To the well-room']);
    expect(t.glance.lead).toBeUndefined();
  });
  it('is the way on to the place the aim waits on having been in', async () => {
    const t = await start(head);
    t.follow('writing');
    await t.play('To the porch of the hold');
    expect(t.glance.lead).toEqual({ aim: 't__writing', source: 'barred', next: ['t__slab'] });
    await t.perform('change_thing(t__slab_heave)');
    expect(t.glance.lead).toEqual({ aim: 't__writing', source: 'beyond', next: ['t__hall'] });
  });
  it('is what bars the way to what the aim waits on, and then the place beyond', async () => {
    const t = await start(hold);
    expect(t.glance.lead).toBeUndefined();
    t.follow('writing');
    expect(t.glance.lead).toEqual({ aim: 't__writing', source: 'toward', next: ['t__porch'] });
    await t.play('To the porch of the hold');
    expect(t.glance.lead).toEqual({ aim: 't__writing', source: 'barred', next: ['t__slab'] });
    // The runner says which of the four act on it (Said.led): heaving the slab, gold or not, and the tries at it, each
    // a row of its own since a look at it no longer opens on them (PB-29).
    expect(new Runner(t.session).said().led).toEqual(['change_thing(t__slab_heave)', 'push(t__slab)', 'listen(t__slab)']);
    await t.perform('change_thing(t__slab_heave)');
    expect(t.glance.lead).toEqual({ aim: 't__writing', source: 'taught', next: ['t__hall'] });
  });
  it('is whoever it is toward, where the company was told they are, and no wood beside the way that could teach as much',
    async () => {
      const t = await start(village);
      t.follow('work');
      for (const place of ['road', 'green']) {
        expect([place, t.where(), t.glance.lead]).toEqual([place, `t__${place}`,
          { aim: 't__work', source: 'toward', next: ['t__keeper'] }]);
        if (place === 'road') { await t.play('To the green'); }
      }
    });
  it('is the way its author says the aim is gone to by, until it is taken', async () => {
    const t = await start(green);
    t.follow('crypt');
    expect(t.glance.lead).toEqual({ aim: 't__crypt', source: 'route', next: ['t__yard'] });
    const r = new Runner(t.session), said = r.said();
    expect(said.led?.map(id => said.offer.primary.find(o => RunnerOffer.act(o) === id)?.label))
      .toEqual(['To the churchyard']);
    // Then the nearest room under the town not yet been in, whoever is sought being somewhere past it (27 December,
    // OR-12838: it had been the dead themselves, whom no known way led to).
    await t.play('To the churchyard');
    expect(t.glance.lead).toEqual({ aim: 't__crypt', source: 'toward', next: ['t__crypt'] });
  });
});
