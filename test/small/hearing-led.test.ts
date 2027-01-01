import { expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// In the Moot Hall at one, the Hearing sitting since noon, the page said "Your aim waits until 2:00 p.m.", when time
// alone ends it, and led the company out: it was told after that the Assessor did not come (nuvabefu's warrior, 27
// December: OR-12382). An act to be done here that the aim's end wants by way of the acts after it is the step, before
// any hour is said to be waited for.
const world = `
  Place landing "the Ward landing" is room outdoors.
  Place row "Tench Row" is room outdoors.
  Place hall "the Moot Hall" is room.
  Passage stair "the stair" is path between landing and hall.
  Passage lane "the lane" is path between landing and row.
  Company party "You" of 1 at landing.
  Kind exhibit. Entity ex_tally: exhibit "the tally".
  Entity hearing: fact "The Council hears the Finding at noon.".
  Relation sits(place). Relation done(place). Relation begun(group). Relation laid(entity).
  Relation named(group). Relation remedied(group).
  Initially Assert established(hearing). Initially Assert knows(party, hearing).
  Person fenn "Registrar Fenn" at hall { Role "the Registrar". Peaceable. }
  Rule opens when watch(clock) >= 0 and not sits(hall) and not done(hall) once { Assert sits(hall). }
  Rule closes when watch(clock) >= 12 and sits(hall) once { Retract sits(hall). Assert done(hall). }
  Action rise "Rise and give your Finding to the Council" at hall { Requires sits(hall) and not begun(actor).
    Time 1. On success { Assert begun(actor). } Result "You rise.". }
  Action lay "Lay the tally before the Council" at hall {
    Requires begun(actor) and sits(hall) and not named(actor) and not laid(ex_tally).
    Time 1. On success { Assert laid(ex_tally). } Result "You lay it down.". }
  Action name_cause "Name the cause: the Channel" at hall { Requires begun(actor) and sits(hall) and not named(actor).
    Time 1. On success { Assert named(actor). } Result "You name it.". }
  Action ask_close "Ask the Council to close the Channel" at hall {
    Requires named(actor) and sits(hall) and not remedied(actor).
    Time 1. On success { Assert remedied(actor). } Result "You ask.". }
  Action rest_finding "Rest your Finding, and let the Council decide" at hall { Requires remedied(actor) and sits(hall).
    Time 1. On success { Retract sits(hall). Assert done(hall). } Result "You sit.". }
  Objective give_finding when knows(party, hearing) and not done(hall) toward hall
    "Give your Finding to the Council at the Hearing in {hall}.".
  Goal false.`;
it('leads through every act of a Hearing that sits, and never says to wait for its end', async () => {
  const t = await Tiny.start(world, { horizon: ['belongings', 'services'], follow: 'give_finding', unread: true });
  await t.play('To the Moot Hall');
  const led: string[] = [];
  for (let step = t.gold[0]; step && led.length < 6; step = t.gold[0]) {
    expect(t.leaf.glance?.continuance?.said).toBeUndefined();
    led.push(step.label);
    await t.play(step.label);
  }
  expect(led).toEqual(['Rise and give your Finding to the Council', 'Name the cause: the Channel',
    'Ask the Council to close the Channel', 'Rest your Finding, and let the Council decide']);
});
