import { describe, expect, it } from 'bun:test';
import { Attending } from '../../src/presentation/attending';
import { PlayerView } from '../../src/presentation/player-view';
import { SceneModel } from '../../src/presentation/scene';
import { TalkFocus } from '../../src/presentation/talk-focus';
import { Tiny } from '../support/tiny';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['inhabitants'], ...options });

// A place gone through doing nothing is not led back to (CompanyRecall.idle), unless what the aim followed asks is to
// be done there: a curious walker in the laboratory went twice into Mik's shop without asking him about the rats, and
// from the chapel nothing led back to Mik for the rest of the walk (the laboratory's lost turns, Gate 1).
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

describe('a place gone through doing nothing', () => {
  it('is led back to where the aim followed is to be done there', async () => {
    const t = await start(town);
    t.follow('job');
    for (let n = 0; n < 2; n++) {
      await t.perform('go(t__shop_door,t__shop)');
      await t.perform('go(t__shop_door,t__green)');
    }
    await t.perform('go(t__chapel_door,t__chapel)');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/landing|salt-house/)]);
    expect([t.costs.region, t.costs.world]).toEqual([undefined, undefined]);
  });
  // Fled back up from the rats' run, the way down to them is still the aim's while they stand (the laboratory).
  it('leads back down to whoever the aim names, still standing where the company has been', async () => {
    const t = await start(`
      Place cellar "the cellar" is room indoors.
      Place runs "the rat-runs" is room indoors.
      Passage hole "a hole in the wall" is crawl between cellar and runs.
      Company party "You" of 1 at cellar.
      Person rats "the rats" at runs { Role "rats". Species rat. Numbers 2. Level 1. Temperament territorial. Lair runs. }
      Objective job when able(rats) toward cellar, rats "Clear the rats out of {cellar}.".
      Goal false.`);
    t.follow('job');
    await t.perform('go(t__hole,t__runs)');
    await t.perform('go(t__hole,t__cellar)');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/rat-runs/)]);
  });
});

// Led for the news they have, or for what they sell, and for no aim: any new fact had let the same talk lead again, so
// that a warrior was led to one question of the lands beyond fifty-seven times running, and a commoner to a storekeeper
// some sixty times, buying a thing each time (LeadBears; OR-11163, OR-9576). Not so what is their own to tell: the cook
// of Haddle Cross's questions, and the pot they open on, had been lost to a rule that counted every word alike.
describe('someone with nothing for the aim', () => {
  const lands = [1, 2, 3, 4, 5], chart = { width: 1, height: 1, cover: '.', rivers: [], roads: {}, parts: {},
    places: Object.fromEntries(['town', ...lands.map(n => `gate_${n}`)].map(p => [p, 0])),
    signs: Object.fromEntries(lands.map(n => [`gate_${n}`, 'gate'])) };
  const ask = (id: string, what: string, tells: string) => `Entity ${id}_known: fact "${tells}".
  Topic ${id} with eldon "Ask Eldon ${what}" when at(party, inn) once { Says "'${tells},' says Eldon.".
    On discuss { Assert knows(actor, ${id}_known). } }`;
  const places = `
  Place region "the lowlands" is region.
  Place town "Lowmouth" is settlement within region.
  Place green "the landing" is room within town outdoors.
  Place shop "Garret's store" is room within town indoors.
  Place inn "the Old Gate" is room within town indoors.
  Passage shop_door "the shop door" is door between green and shop.
  Passage inn_door "the inn door" is door between green and inn.
  Company party "You" of 1 at green.
  Person garret "Garret" at shop { Role "a storekeeper". Ancestry human. Peaceable. Pronouns he.
    Sells torch for 1 coin from 6. Sells candle for 1 coin from 6. Sells shovel for 3 coin from 3. }
  Person eldon "Eldon" at inn { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
  ${ask('leg', 'about his leg', 'Trodden on')}
  ${ask('ox', 'about the ox', 'Sold')}
  ${lands.map(n => `Place gate_${n} "the gate of the country ${n} days off" is region within region.
  Entity far_${n}_known: fact "There are hills ${n} days off.".
  Topic far_${n} with eldon "Ask Eldon what lies ${n} days off" when not knows(actor, far_${n}_known) {
    Says "'Hills,' says Eldon.". On discuss { Assert knows(actor, far_${n}_known). } }
  Initially Assert leadsTo(far_${n}_known, gate_${n}).`).join('\n  ')}
  Initially Set quantity(party, gold) to 20.
  Goal false.`;
  const start = async (way: string, more = '') => {
    const t = await Tiny.start(places + more, { horizon: ['inhabitants', 'services', 'discovery'], earned: true, chart, unread: true });
    await t.perform(`go(${way})`);
    return t;
  };
  // The page's lead taken while it is Eldon, as its reader takes it: the reply it marks, or else the first it shows.
  const asked = async (t: Tiny, most: number) => {
    const said: string[] = [];
    for (let n = 0; n < most; n++) {
      const lead = t.glance.acts[0], { screen } = t, { weighty = [], paying = [] } = screen;
      if (lead?.subject !== 't__eldon') { break; }
      const replies = Attending.all(Attending.place(SceneModel.build(screen)).subjects
        .find(x => x.id === lead.subject)?.choices ?? []).filter(c => c.command);
      const pick = replies.find(c => c.command === lead.for) ?? TalkFocus.of(replies, { asked: [],
        marked: lead.inside?.map(i => i.command) ?? [], weighty, paying }).salient[0]!;
      said.push(pick.label);
      await t.perform(pick.command!);
    }
    return said;
  };
  const led = (t: Tiny, who: string) => t.glance.acts.filter(a => a.subject === who);
  it('is led to for each thing of their own, and never for all the news they have', async () => {
    const t = await start('t__inn_door,t__inn');
    expect(await asked(t, 8)).toEqual(['Ask Eldon about his leg', 'Ask Eldon about the ox']);
    // What he has heard is there to be asked for still.
    expect(PlayerView.choices(t.campaign).filter(c => /^t__far_/.test(c.choice.id)).length).toBe(lands.length);
  });
  // Kynes of Iscoed's taproom, with a job to give, was led to for what she owed, and for every question else before the
  // one that gave it, ten moves running (OR-10845).
  it('is led to for what they owe by the question that gives it, before any other', async () => {
    const t = await start('t__inn_door,t__inn', `
  Relation paid(group).
  Topic due with eldon "Ask Eldon for the two coin he owes you" when not paid(actor) once {
    Says "'There,' says Eldon.". On discuss { Assert paid(actor). Increase quantity(actor, gold) by 2. } }`);
    expect(led(t, 't__eldon').map(a => [a.why, a.for])).toEqual([['owed', 't__due']]);
    expect(await asked(t, 3)).toEqual(['Ask for the two coin he owes you', 'Ask Eldon about his leg',
      'Ask Eldon about the ox']);
  });
  it('is led to once for the shop, and never for each thing on the shelf', async () => {
    const t = await start('t__shop_door,t__shop'), seen = [led(t, 't__garret').length];
    for (const ware of ['torch', 'candle']) {
      if (seen.length < 2) { await t.perform('talk_to(t__garret)'); }
      await t.perform(`buy_item(t__garret_${ware}_1,t__member_party_1)`);
      seen.push(led(t, 't__garret').length);
    }
    expect(seen).toEqual([1, 0, 0]);
  });
});
