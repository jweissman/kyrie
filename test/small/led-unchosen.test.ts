import { describe, expect, it } from 'bun:test';
import { Runner } from '../../src/cli/runner';
import { Tiny } from '../support/tiny';
import { LevelEarned } from '../support/level-earned';
import { PlayerView } from '../../src/presentation/player-view';
import { LedUnchosen } from '../../src/presentation/led-unchosen';
import { Delta } from 'kyr-lang';
import { JourneyLeg } from '../../src/record';

const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['inhabitants'], ...options });

// A row led turn after turn and passed over gives its place (OR-5440; the repetition census, scripts/repetition-
// census.ts: "To Tegwen's eel-weir", a held aim's way, had stood in the mage's four thirteen turns running): led before
// six commands running, none of them its own, it is held, still drawn among the rest, and no longer one of the four.
// Never the followed aim's own step: the gold stays continuous to its destination.
const town = `
  Place town "Lowmouth" is settlement.
  Place green "the landing" is room within town outdoors.
  Place shop "Mik's salt-house" is room within town indoors.
  Place chapel "the chapel" is room within town indoors.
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

describe('a talk led for a question', () => {
  // Somebody an aim only held would ask a thing of, at two talks with them gone by (OR-12986).
  it('is of the four no more once the question has been left unasked twice', async () => {
    const t = await start(`${town.replace('Goal false.', '').replace('Assert asked(actor).', 'Assert asked(actor). Assert knows(actor, rats).')}
      Topic weather with mik "Ask Mik about the weather" when true { Says "'Wet,' says Mik.". }
      Objective salt when not been(party, chapel) toward chapel "See {chapel}.". Goal false.`);
    await t.follow('salt');
    await t.perform('go(t__shop_door,t__shop)');
    const led: string[][] = [];
    for (let n = 0; n < 4; n++) {
      led.push(four(t).filter(l => /Mik/.test(l)));
      await t.perform('talk_to(t__mik)');
      await t.perform('take_leave(t__mik)');
    }
    // By one row, the talk itself, and none beside it for the aim held that is asked of him (DR-652).
    expect(led).toEqual([['Talk to Mik'], ['Talk to Mik'], [], []]);
    expect(rest(t)).toContain('Talk to Mik');
  });
});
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
  // An aim taken up is chosen from the four as a command is, though it is none in the log (OR-10853).
  it('counts an aim taken up from the four as one of the six', async () => {
    const t = await start(town);
    const way = four(t).find(l => /chapel/.test(l))!;
    await t.follow('job');
    for (let n = 1; n < LedUnchosen.after; n++) {
      expect(four(t)).toContain(way);
      await t.perform('wait(party)');
    }
    expect(four(t)).not.toContain(way);
  });
  // The aim to take up had never given way ("Take up this aim", ten turns running in Finnan's house and thirteen on
  // another wanderer's): it does while the company stays, still held in the Notes, and is offered again elsewhere.
  it('takes the aim to take up from the four while the company stays where it was passed over', async () => {
    const t = await start(town), aim = () => four(t).find(l => l.startsWith('Resolve to ask Mik'));
    for (let n = 0; n < LedUnchosen.after; n++) {
      expect(aim()).toBeDefined();
      await t.perform('wait(party)');
    }
    expect(four(t).length).toBeGreaterThan(0);
    expect(aim()).toBeUndefined();
    expect(t.screen.aims?.map(a => a.id)).toContain('t__job');
    await t.perform('go(t__chapel_door,t__chapel)');
    expect(aim()).toBeDefined();
    await t.perform('go(t__chapel_door,t__green)');
    expect(aim()).toBeDefined();
  });
  // Nor from place to place for ever (OR-12182: "Resolve to get Lambert Pendle up", in the four thirteen turns running
  // through the bridge, the green, the gardens and the inn of another town): as many passed over on the way through
  // several places, it rests for as many, and is offered again.
  it('takes the aim to take up from the four for a while where it was passed over from place to place', async () => {
    // A lane behind the houses, so that the chapel has more to go by than its one way out, which it is never left with
    // alone (LedUnchosen; a village's house has no walk to the next by way of the green: OR-13284).
    const lane = 'Passage lane "the back lane" is path between shop and chapel.\n  Company party';
    const t = await start(town.replace('Company party', lane)), had: boolean[] = [];
    const aim = () => four(t).some(l => l.startsWith('Resolve to ask Mik'));
    const round = ['go(t__chapel_door,t__chapel)', 'wait(party)', 'go(t__chapel_door,t__green)', 'wait(party)'];
    for (let n = 0; n < 3 * LedUnchosen.after; n++) { had.push(aim()); await t.perform(round[n % round.length]!); }
    const run = (yes: boolean) => Array.from({ length: LedUnchosen.after }, () => yes);
    expect(had).toEqual([...run(true), ...run(false), ...run(true)]);
  });
  it('gives even the first ordinary way a rest after repeated choices in place, keeping a way out', async () => {
    const t = await start(`
      Place hall "the hall" is room indoors.
      Place yard "the yard" is room outdoors.
      Place tower "the tower" is room indoors.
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
      Place cellar "the cellar" is room indoors.
      Place runs "the rat-runs" is room indoors.
      Passage hole "a hole in the wall" is crawl between cellar and runs.
      Place yard "the yard" is room outdoors.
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
  // At night in the woods, a bed the gold, the way to the one who would come into the aim's fight had stood second for
  // eight turns (the census's s0 wanderer): it waits for the morning as any other way does.
  it('rests the way to whoever would go along while the company goes first to a bed, and never otherwise', () => {
    const way = { choice: 'travel:inn', kind: 'travel', whys: ['help'], marks: [] } as never;
    expect(LedUnchosen.subject(way, { aimed: true })).toBe(false);
    expect(LedUnchosen.subject(way, { aimed: true }, true)).toBe(true);
    const stands = { choice: 'travel:inn', kind: 'travel', whys: ['help', 'danger'], marks: [] } as never;
    expect(LedUnchosen.subject(stands, { aimed: true }, true)).toBe(false);
  });
  it('counts turning to someone the four led with, and not the next thing asked of the same one', async () => {
    const t = await start(`
      Place green "the green" is room outdoors.
      Place chapel "the chapel" is room indoors.
      Place barn "the barn" is room indoors.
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
  // A lesson bought of Finnan was a row of the four, and was chosen from it each time it was bought (OR-10830); what is
  // asked in his talk was chosen from the talk's own page.
  it('counts an act with someone that was a row of the four itself', () => {
    const act = 'lesson(party,wenna,green)', row = 'lesson(wenna,green)', way = 'to:chapel';
    const run = (shown: string[]) => {
      const history = Array.from({ length: LedUnchosen.after }, () => ({ action: act, speaker: 'finnan' }));
      const campaign = { history, changed: () => Delta.none } as unknown as Parameters<typeof LedUnchosen.run>[0];
      const rows = new Set([...shown, way]);
      return LedUnchosen.run(campaign, new Map(history.map((_, i) =>
        [i, { four: { here: 'green', shown: rows, led: rows, drawn: rows, owed: new Set<string>(),
          talks: new Set<string>() } }])), way);
    };
    expect([run([row]), run([])]).toEqual([LedUnchosen.after, 0]);
  });
  // Finnan's talk, come back to after a notice and a word with Thea, opens on a word of its own, and was a row of the
  // four all the same: uncounted, it had kept an aim to take up on the page an eighth turn (the repetition census).
  it('counts the first word of a talk come back to, whatever it opens on', () => {
    const word = { action: 'who_none(party,green)', speaker: 'finnan' }, rows = new Set(['who_us', 'to:chapel']);
    const history = [word, { action: 'wait(party)' }, word, word];
    const campaign = { history, changed: () => Delta.none } as unknown as Parameters<typeof LedUnchosen.run>[0];
    const run = (...talks: string[]) => LedUnchosen.run(campaign, new Map(history.map((_, i) =>
      [i, { four: { here: 'green', shown: rows, led: rows, drawn: rows, owed: new Set<string>(), talks: new Set(talks) } }])),
      'to:chapel');
    expect([run('finnan'), run()]).toEqual([3, 1]);
  });
  // A place gone through on the way to another was not chosen: the edge of the woods, crossed from the wolf hollow to
  // Finnan's house, had begun its run again (OR-10830).
  it('takes a journey as chosen for where it ended', () => {
    const rows = new Set(['to:edge', 'to:house']), way = ['edge', 'green', 'house'];
    const wait = { action: 'wait(party)' }, legs = way.map(p => ({ action: `go(party,path,${p})` }));
    const history = [wait, wait, ...legs, wait] as unknown as Parameters<typeof LedUnchosen.run>[0]['history'];
    legs.slice(1).forEach(l => JourneyLeg.mark(l as unknown as Parameters<typeof JourneyLeg.mark>[0]));
    const changed = (e: { action: string }) => Delta.made(way.filter(p => e.action === `go(party,path,${p})`)
      .map(p => ({ name: 'at', args: ['party', p], sign: '+' as const })));
    const at = { here: 'hollow', shown: rows, led: rows, drawn: rows, owed: new Set<string>(), talks: new Set<string>() };
    const by = new Map([0, 1, 2, 5].map(i => [i, { four: at }]));
    const campaign = { history, changed } as unknown as Parameters<typeof LedUnchosen.run>[0];
    const run = (key: string) => LedUnchosen.run(campaign, by, key);
    expect([run('to:edge'), run('to:house')]).toEqual([4, 1]);
  });
});
// A level's perks are asked before the four, each from no row of theirs (PerkAsked): with a mirror to sell, the way to
// the apothecary who buys it had stood first through three of them, and was gone at the third (OR-12213).
describe('a perk taken as a level comes', () => {
  it('passes over no row of the four', async () => {
    const t = await start(`
      Place inn "the inn" is room indoors.
      Place green "the green" is room outdoors.
      Place chapel "the chapel" is room indoors.
      Passage inn_door "the inn door" is door between inn and green.
      Passage arch "the arch" is door between green and chapel.
      Company party "You" of 1 at inn. Initially Set quantity(party, gold) to 5.
      Person keeper "Branwen" at inn { Profession priest. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
      Goal false.`, { horizon: ['services', 'needs', 'inhabitants'],
      party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] });
    LevelEarned.by(t.campaign);
    await t.perform(PlayerView.choices(t.campaign).find(r => r.choice.id.startsWith('take_lodging('))!.choice.id);
    await t.perform('go(t__inn_door,t__green)');
    const perk = t.glance.offer!.primary[0]!.command!;
    expect(perk).toStartWith('take_perk(');
    const way = () => four(t).includes('To the chapel');
    for (let n = 0; n < LedUnchosen.after; n++) {
      expect(way()).toBe(true);
      await t.perform('wait(party)');
    }
    await t.perform(perk);
    expect(way()).toBe(true);
    await t.perform('wait(party)');
    expect(way()).toBe(false);
  });
});

describe('an aim to take up, with a danger here', () => {
  // With grave-robbers before the thief, five ways of meeting them on the page, it had asked beside them whether to go
  // out to Magot about a heifer (the census of the page's verbs, 28 December; OR-12935).
  it('waits till it is settled, or a step away, but not one that is about them', async () => {
    const wolves = (aim = '') => start(town.replace('  Objective job', `
  Person wolves "the wolves" at chapel { Role "wolves, thin and bold". Species wolf. Numbers 2. Level 1. }${aim}
  Objective job`));
    const aims = (t: Tiny) => [four(t).length > 0, ...four(t).filter(l => l.startsWith('Resolve to'))];
    const t = await wolves(), rats = 'Resolve to ask Mik about the rats';
    expect(aims(t)).toEqual([true, rats]);
    await t.perform('go(t__chapel_door,t__chapel)');
    expect(aims(t)).toEqual([true]);
    await t.perform('go(t__chapel_door,t__green)');
    expect(aims(t)).toEqual([true, rats]);
    const about = await wolves('\n  Objective pack when not asked(party) toward wolves "Drive the wolves out of the chapel.".');
    await about.perform('go(t__chapel_door,t__chapel)');
    expect(aims(about)).toEqual([true, 'Resolve to drive the wolves out of the chapel']);
  });
});
