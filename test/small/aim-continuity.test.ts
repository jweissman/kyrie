import { describe, expect, it } from 'bun:test';
import { SiteRest } from '../../src/presentation/site-rest';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import { Tiny } from '../support/tiny';

// Gold continuity (the owner's trust contracts, 18 November, B): with an aim followed, the glance always says how it
// goes on from here: its step gold, or what stands (Glance.continuance), never a silent nothing. The gold walks of
// scripts/gold-continuity.ts had found gold gone out at Ironkeep's gate (a1), at the strongroom's door (b2) and in
// the gate-well (iscoed), each where the lead named a step and no act was gold. A hold off the moor.
const hold = (aim: string, more = '') => `
  Place moor "the moor" is room outdoors.
  Place hold "the hold" is site.
  Place door "the door of the hold" is room within hold outdoors.
  Place hall "the hall" is room within hold indoors.
  Place crack "a spy-crack" is room within hold indoors.
  Passage track "the moor track" is path between moor and door.
  Passage way_in "the way in" is door between door and hall.
  Passage cleft "a cleft in the wall" is path between hall and crack.
  Company party "You" of 1 at door.
  Thing writing "the old writing" at crack { State cut "Letters are cut in the rock.". }
  ${more}
  ${aim}
  Goal false.`;
const debt = 'Objective debt when quantity(party, gold) < 50 toward hold "You owe fifty coin: what is in such places could pay it.".';
const words = 'Relation read(entity). Objective words when not read(writing) toward writing "Copy the old writing in {hold}.".';
// Spiders that lie in wait in a room, and could end the company, their sign at the way to it (DeepSounds).
const spiders = (room: string, from: string) => `Person spiders "the spiders" at ${room} { Role "spiders". Species spider.
    Numbers 6. Level 6. Temperament ambush. Lair ${room}. }
  ${DeepSounds.beside({ id: 'spiders', room, temperament: 'ambush' }, [from]).join('\n')}`;
describe('how the aim followed goes on', () => {
  it('is its step, gold, where an act here is the step', async () => {
    const t = await Tiny.start(hold(words), { horizon: ['probing', 'inhabitants'] });
    await t.follow('words').play('To the hall');
    expect(t.glance.continuance).toMatchObject({ kind: 'step' });
    expect(t.gold.map(a => a.choice)).toEqual([(t.glance.continuance as { witness: string }).witness]);
  });
  // Where nothing within is known to hold what it waits on, the debt's gold had not walked the hold's rooms (PL-23),
  // and nothing was gold for twenty acts in the barrow (the owner's play, 3 December; OR-7352): the way on into a room
  // not yet been to is gold, and the frontier said beside it.
  it('says a frontier, never nothing, where nothing within is known to hold what it waits on, and leads further in',
    async () => {
      const t = await Tiny.start(hold(debt), { horizon: ['probing', 'inhabitants'] });
      await t.follow('debt').play('To the hall');
      expect(t.gold.map(a => a.command)).toEqual(['go(t__cleft,t__crack)']);
      expect(t.glance.continuance).toEqual({ kind: 'gilded', witness: t.gold[0]!.choice,
        said: 'Nothing here is known to hold what your aim waits on: the hold is still to be explored.' });
    });
  // What lies in wait shows by a sign alone, which no mark reckons: the way on had been said to be held by more than
  // the company can take, and led in gold all the same, and the company died of it (tazegoze's warrior, OR-10952).
  it('leads into no lair whose keeper could end the company, and says what is left lies past it', async () => {
    const t = await Tiny.start(hold(debt, spiders('crack', 'hall')), { horizon: ['probing', 'inhabitants', 'canon'] });
    await t.follow('debt').play('To the hall');
    expect(t.glance.acts.filter(x => x.command?.includes('t__crack'))).toEqual([]);
    expect(t.glance.continuance).toEqual({ kind: 'frontier', said: SiteRest.past('the hold', { alone: true }), need: true });
  });
  // But the aim's own way in from outside is led, marked: withheld, it had led s4's seeker of a lost sister away from
  // the air shaft and back to it, round (OR-10952). And the fight waiting in it is said and asked of on the way in, as
  // one heard there is: it makes no sound, but its sign is seen (OR-11151, s4's thief and the spider in the ore bin).
  it('leads by the aim\'s own way into a lair from outside, marked, never round it', async () => {
    const into = 'Objective in when not been(party, door) toward door "Look into the hold.".';
    const t = await Tiny.start(hold(into, spiders('door', 'moor')).replace('of 1 at door', 'of 1 at moor'),
      { horizon: ['probing', 'inhabitants', 'canon'] });
    t.follow('in');
    expect(t.glance.acts[0]).toMatchObject({ command: 'go(t__track,t__door)', marks: [{ kind: 'fight', ask: true,
      said: expect.stringMatching(/by the look of it, what is in there is more than you can take/i) }, { kind: 'lurks' }] });
  });
  // A drop with no coming back, what is beyond the company lying in wait below it, is never gold, looked down first or
  // not: the aim to find a deep's bottom had been gold down an ore pass, feet first (talirawe's warrior; OR-11099). One
  // with what it should beat is, its row saying what it is: refused, the aim had led out of the deep and in again.
  it('is gold down a drop with something in wait below it only where the company could beat it', async () => {
    for (const [what, gold] of [[spiders('crack', 'hall'), false], [spiders('crack', 'hall').replace('Species spider', 'Species rat')
      .replace('Numbers 6. Level 6', 'Numbers 1. Level 1'), true]] as const) {
      const t = await Tiny.start(hold('Objective end when not been(party, crack) toward crack "Find the end of {hold}.".', what)
        .replace('is path between hall and crack', 'is shaft between hall and crack one way'),
      { horizon: ['probing', 'inhabitants', 'canon'] });
      await t.follow('end').play('To the hall');
      if (t.journey.offers('Look down')) { await t.play('Look down a cleft in the wall first'); }
      const drop = t.glance.acts.find(a => a.command === 'go(t__cleft,t__crack)');
      expect(drop?.marks.map(m => m.kind) ?? ['one-way', 'lurks']).toEqual(expect.arrayContaining(['one-way', 'lurks']));
      expect(t.gold.some(a => a.command === 'go(t__cleft,t__crack)')).toBe(gold);
      if (!gold) { expect(t.glance.continuance).toMatchObject({ kind: 'frontier', need: true }); }
    }
  });
  // A bar across the way to the step: what is done to it is the step, gold (b2's strongroom door, with nothing to do
  // to it, says "… bars the way, and nothing here opens it yet": scripts/gold-continuity.ts).
  it('is gold on what bars the way to the step', async () => {
    const t = await Tiny.start(hold(words,
      'Thing grille "an iron grille" on cleft { State down blocking "An iron grille is down across the cleft.". }'),
    { horizon: ['probing', 'inhabitants'] });
    await t.follow('words').play('To the hall');
    expect(t.gold.map(a => a.command)).toEqual(['push(t__grille)']);
    expect(t.glance.continuance?.kind).toMatch(/^(step|gilded)$/);
  });
  // Never the bar of a room only still to be seen, beside a deed here that moves the aim on (OR-10841): on the
  // gatehouse leads, the three to be cut down there, the page had said that the gate-ward's door barred the way, had
  // offered no word of the deed, and had led down to the bank and up again.
  it('is the deed at hand, not the shut door of a room further in', async () => {
    const t = await Tiny.start(`
      Place bank "the bank" is room outdoors.
      Place gatehouse "the gatehouse" is site.
      Place road "the gate road" is room within gatehouse outdoors.
      Place leads "the gatehouse leads" is room within gatehouse outdoors.
      Place ward "the ward-room" is room within gatehouse indoors.
      Passage path "the bank path" is path between road and bank opening when not been(party, leads) "The tide is in.".
      Passage pier "the pier steps" is steps between bank and leads.
      Passage arch "the arch" is arch between road and ward.
      Passage stair "the gate-ward's stair" is stair between road and leads.
      Thing lock "the gate-ward's door" on stair {
        State shut blocking "The gate-ward's door is shut.".
        State open "The gate-ward's door stands open.".
        Change force "Put a shoulder to the door" from shut to open.
      }
      Company party "You" of 1 at road.
      Relation cut(place).
      Action cut_down(actor: group, site: place) "Cut the three down" {
        Requires able(actor) and at(actor, site) and at(actor, leads) and not cut(leads).
        On success { Assert cut(leads). }
        Result "You cut them down.".
      }
      Objective freed when not cut(leads) toward gatehouse "Three men hang from {gatehouse}.".
      Goal false.`, { horizon: ['probing', 'inhabitants', 'belongings'] });
    await t.follow('freed').play('To the bank', 'To the gatehouse leads');
    expect(t.glance.lead?.source).toBe('deeper');
    expect(t.gold.map(a => a.command)).toEqual(['t__cut_down(party,t__leads)']);
    expect(t.glance.continuance?.kind).toBe('step');
  });
  // Whom the aim is pursued toward has asked something of the company, and nothing else is said to them until it is
  // answered: answering is the aim's step, gold, and the page says why, never that nothing here bears on the aim
  // (OR-10846). Answered, the aim's own question leads again, though the first row of their talk is one asked already
  // (OR-8125: dropped as asked again, the talk had hidden it). That is where the answers leave the page no row: where
  // they do, its own question stands beside them, the step still (OR-13435: test/small/question-asked-at-a-press).
  it('answers whom it is pursued toward in gold, and then leads to its own question', async () => {
    const others = ['wool', 'salt', 'work'].map(x => `
      Topic fin_${x} with fin "Say you have come for ${x}" answering fin_why when true { Says "'So,' says Finnan.". }`);
    const t = await Tiny.start(`
      Place house "the house" is room indoors.
      Person fin "Finnan" at house { Role "the innkeeper". Ancestry human. Peaceable. Pronouns he. } Company party "You" of 1 at house.
      Entity cloth: fact "The cloth came down the road.". Entity news: fact "The ford is up.".
      Topic fin_news with fin "Ask Finnan for news" when true once {
        Says "'The ford is up,' says Finnan.". On discuss { Assert knows(actor, news). }
      }
      Topic fin_cloth with fin "Ask Finnan about the cloth" when true once {
        Says "'It came down the road,' says Finnan.". On discuss { Assert knows(actor, cloth). }
      }
      Topic fin_why with fin "Finnan asks what brings you here" when addressed(fin, actor) once {
        Says "'What brings you here?' says Finnan.". }
      Topic fin_herbs with fin "Say you have come for herbs" answering fin_why when true {
        Says "'Herbs, then,' says Finnan.". }${others.join('')}
      Objective asking when not knows(party, cloth) toward fin "Ask {fin} about the cloth.".
      Goal false.`, { horizon: ['inhabitants', 'services'] });
    await t.follow('asking').perform('t__fin_news');
    // Nothing is owed him till he puts his question: not in the press that he has answered in (OR-14094).
    expect(t.glance.continuance?.kind).toBe('step'); await t.play('Take your leave', 'Talk to Finnan');
    expect(t.gold.map(a => a.label)).toEqual(['Talk to Finnan']);
    expect(t.glance.continuance).toEqual({ kind: 'gilded', witness: t.gold[0]!.choice,
      said: 'Finnan waits for your answer first.' });
    await t.perform('t__fin_herbs');
    expect(t.gold.map(a => a.label)).toEqual(['Talk to Finnan']);
  });
  // Two aims that wait, each at the other's end of a way: beside the one followed, the other is offered; taken up, the
  // one set aside for it is not offered back while it waits in its turn, or the gold goes round between them. The nest
  // to be burnt, with nothing to burn it, and the finding of one's feet, thirty acts (OR-8125).
  it('does not offer back the aim set aside for the one that waits now', async () => {
    const t = await Tiny.start(`
      Place house "the house" is room indoors.
      Place barn "the barn" is room indoors.
      Passage door "the barn door" is door between house and barn.
      Company party "You" of 1 at barn.
      Entity burnt: fact "The nest is burnt.". Entity settled: fact "You have found your feet.".
      Objective nest when not knows(party, burnt) toward barn "Burn the nest in the barn.".
      Objective feet when not knows(party, settled) toward house "Find your feet at the house.".
      Goal false.`, { horizon: ['inhabitants'] });
    const offered = () => t.glance.acts.filter(a => a.command?.startsWith('follow:')).map(a => a.command);
    await t.follow('nest');
    expect(t.glance.continuance?.kind).toBe('frontier');
    expect(offered()).toEqual(['follow:t__feet']);
    await t.follow('feet').play('To the house');
    expect(t.campaign.following?.aside).toEqual(['t__nest']);
    expect(t.glance.continuance?.kind).toBe('frontier');
    expect(offered()).toEqual([]);
  });
  // At the place the aim names, what its words are about is the step: the pawl to be brought up out of the gate-well,
  // lying there, is taken for it, gold (cold play 5, CL-33: "Collect the sea-gate's pawl" unmarked, and the frontier
  // saying nothing here bore on the aim).
  it('is gold on taking what the aim is about, at the place it names', async () => {
    const t = await Tiny.start(`
      Place well "the gate-well" is room indoors.
      Company party "You" of 1 at well.
      Kind pawl_kind "the sea-gate's pawl" is gear worth 6 weighing 6 described "A tooth of iron.".
      Item pawl "the sea-gate's pawl" is pawl_kind at well.
      Objective bring when not holding(party, pawl_kind) toward well "Bring the sea-gate's pawl up out of the gate-well.".
      Goal false.`, { horizon: ['belongings', 'inhabitants'] });
    t.follow('bring');
    expect(t.gold.map(a => a.command)).toEqual([expect.stringMatching(/^take_item\(t__pawl,/)]);
    expect(t.glance.continuance?.kind).toMatch(/^(step|gilded)$/);
  });
  // Someone the aim names, everything said, is no step of it: at Corvell House in Calamy the gold had stayed on the
  // collector with every question put to him, and a player who followed it had nothing to say (OR-10721).
  it('leaves whom the aim names once there is nothing new to say to them, and says what stands', async () => {
    const t = await Tiny.start(`
      Place hall "the hall" is room indoors.
      Place walk "the walk" is room outdoors.
      Passage door "the hall door" is door between hall and walk.
      Company party "You" of 1 at hall.
      Person gideon "Sir Gideon" at hall { Role "a collector". Ancestry human. Peaceable. Pronouns he. }
      Relation told(group).
      Entity gone: fact "Sir Gideon's library is gone.".
      Entity walked: fact "The books walked.".
      Topic loss with gideon "Ask Sir Gideon about his library" when true once {
        Says "'Gone.'". On discuss { Assert knows(party, gone). } }
      Objective find when not knows(party, walked) and not told(gideon) "Find out how Sir Gideon's library went.".
      Goal false.`, { horizon: [] });
    t.follow('find');
    expect(t.gold.map(a => a.subject)).toEqual(['t__gideon']);
    await t.play('Ask Sir Gideon about his library');
    expect(t.gold).toEqual([]);
    expect(t.glance.continuance?.kind).toBe('frontier');
  });
});
describe('the frontier of a site whose name is of many', () => {
  // "The old stones above Glenwatch is still to be explored" (the second outings, 27 December, OR-12512).
  it('is said of them', async () => {
    const stones = hold(debt).replace('"the hold"', '"the old stones above Holm"');
    const t = await Tiny.start(stones, { horizon: ['probing', 'inhabitants'] });
    await t.follow('debt').play('To the hall');
    expect(t.glance.continuance?.said).toEndWith('the old stones above Holm are still to be explored.');
  });
});
