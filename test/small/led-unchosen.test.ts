import { describe, expect, it } from 'bun:test';
import { Runner } from '../../src/cli/runner';
import { Tiny } from '../support/tiny';
import { LedUnchosen } from '../../src/presentation/led-unchosen';

const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['inhabitants'], ...options });

// A row led turn after turn and passed over gives its place (OR-5440; the repetition census, scripts/repetition-
// census.ts: "To Tegwen's eel-weir", a held aim's way, had stood in the mage's four thirteen turns running): led before
// six commands running, none of them its own, it is held, still drawn among the rest, and no longer one of the four.
// Never the followed aim's own step: the gold stays continuous to its destination.
const town = `
  Place town "Lowmouth" is settlement.
  Place green "the landing" is room within town at 1, 0 outdoors.
  Place shop "Mik's salt-house" is room within town at 0, 0 indoors.
  Place chapel "the chapel" is room within town at 2, 0 indoors.
  Passage shop_door "the shop door" is door between green and shop.
  Passage chapel_door "the chapel door" is door between green and chapel.
  Company party "You" of 1 at green.
  Person mik "Mik" at shop { Role "a salter". Ancestry human. Peaceable. Pronouns he. }
  Entity rats: fact "Rats in the corn-store.". Relation asked(group).
  Topic rats_ask with mik "Ask Mik about the rats" when not asked(actor) once {
    Says "'Rats,' says Mik.". On discuss { Assert asked(actor). }
  }
  Objective job when not asked(party) toward mik "Ask Mik about the rats.".
  Goal false.`;
const four = (t: Tiny) => t.glance.offer!.primary.map(o => o.label);
const rest = (t: Tiny) => t.glance.offer!.rest.map(o => o.label);

describe('a row led and passed over', () => {
  it('gives its place in the four after six commands, and is still drawn among the rest', async () => {
    const t = await start(town);
    const way = four(t).find(l => /chapel/.test(l))!;
    expect(way).toBeDefined();
    for (let n = 0; n < LedUnchosen.after; n++) {
      expect(four(t)).toContain(way);
      await t.perform('wait(party)');
    }
    expect(four(t)).not.toContain(way);
    expect(rest(t)).toContain(way);
    // Never the place's first lead: the salt-house been in, the chapel is what the place leads with, and is led again.
    await t.perform('go(t__shop_door,t__shop)');
    await t.perform('go(t__shop_door,t__green)');
    expect(four(t)).toContain(way);
  });
  it('gives even the first ordinary way a rest after repeated choices in place, keeping a way out', async () => {
    const t = await start(`
      Place hall "the hall" is room at 0, 0 indoors.
      Place yard "the yard" is room at 1, 0 outdoors.
      Place tower "the tower" is room at 2, 0 indoors.
      Passage gate "the gate" is door between hall and yard.
      Passage stair "the stair" is door between hall and tower.
      Company party "You" of 1 at hall.
      Goal false.`);
    const ways = () => four(t).filter(l => /tower|yard/.test(l));
    expect(ways()).toHaveLength(2);
    const first = ways()[0]!;
    for (let i = 0; i < LedUnchosen.after + 1; i++) { await t.perform('wait(party)'); }
    for (let i = 0; i < LedUnchosen.after; i++) {
      expect(ways()).toHaveLength(1);
      expect(ways()).not.toContain(first);
      expect(rest(t)).toContain(first);
      await t.perform('wait(party)');
    }
    expect(ways()).toContain(first);
  });
  it('never takes the followed aim\'s own step out of the four', async () => {
    const t = await start(`
      Place cellar "the cellar" is room at 0, 0 indoors.
      Place runs "the rat-runs" is room at 1, 0 indoors.
      Passage hole "a hole in the wall" is crawl between cellar and runs.
      Place yard "the yard" is room at 2, 0 outdoors.
      Passage door "the door" is door between cellar and yard.
      Company party "You" of 1 at cellar.
      Person rats "the rats" at runs { Role "rats". Species rat. Numbers 2. Level 1. Temperament territorial. Lair runs. }
      Objective job when able(rats) toward cellar, rats "Clear the rats out of {cellar}.".
      Goal false.`);
    t.follow('job');
    await t.perform('go(t__hole,t__runs)');
    await t.perform('go(t__hole,t__cellar)');
    // A competing way could replace this one if it were only a suggestion. Check the final four
    // through two rotations, including the runner's gold after exits and filler have been ordered.
    for (let n = 0; n <= 4 * LedUnchosen.after + 2; n++) {
      const way = 'exit:t__runs';
      expect(t.gold.map(a => a.choice)).toEqual([way]);
      expect(t.glance.offer!.primary[0]?.choice).toBe(way);
      const page = await new Runner(t.session).ask(JSON.stringify({ look: true }));
      if ('error' in page) { throw new Error(page.error); }
      expect(page.led).toEqual(['go(t__hole,t__runs)']);
      expect(page.offer.primary[0]?.id).toBe(way);
      await t.perform('wait(party)');
    }
  });
  // Someone turned to is chosen from the four, once, however much is then asked of them: in Quillet the way to the
  // church green had stood unchosen in the four eight turns, three people spoken with meanwhile (OR-10723).
  it('counts turning to someone the four led with, and not the next thing asked of the same one', async () => {
    const t = await start(`
      Place green "the green" is room at 0, 0 outdoors.
      Place chapel "the chapel" is room at 1, 0 indoors.
      Place barn "the barn" is room at 0, 1 indoors.
      Passage chapel_door "the chapel door" is door between green and chapel.
      Passage barn_door "the barn door" is door between green and barn.
      Company party "You" of 1 at green.
      Person ann "Ann" at green { Role "a neighbour". Ancestry human. Peaceable. Pronouns she. }
      Entity bells: fact "The bells were rung.". Entity rope: fact "The rope is new.".
      Topic one with ann "Ask Ann about the bells" when true once { Says "'Rung.'". On discuss { Assert knows(party, bells). } }
      Topic two with ann "Ask Ann about the rope" when true once { Says "'New.'". On discuss { Assert knows(party, rope). } }
      Goal false.`);
    const ways = () => four(t).filter(l => /chapel|barn/.test(l)).length;
    expect([four(t).some(l => /Ann/.test(l)), ways()]).toEqual([true, 2]);
    await t.play('Ask Ann about the bells', 'Ask Ann about the rope');
    for (let n = 0; n < LedUnchosen.after - 2; n++) { await t.perform('wait(party)'); }
    expect(ways()).toBe(2);
    await t.perform('wait(party)');
    expect(ways()).toBe(1);
  });
});
