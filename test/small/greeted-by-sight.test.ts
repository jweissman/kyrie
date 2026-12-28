import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';
import { Voice } from '../../src/narrative/voice';
import { VoiceContext } from '../../src/narrative/voice-context';

// A stranger takes the company by what is seen of it (OR-11380: of twenty-two lives stood before the same people, not
// one had been greeted by what it is), and nobody greets it twice in the same words.
const world = (more = '') => `
  Place green "the green" is room outdoors.
  Company party "You" of 1 at green.
  Person finnan "Finnan" at green { Role "an innkeeper". Ancestry dwarf. Peaceable. Pronouns he. Manner grim. }
  Person wend "Wend" at green { Role "a hayward". Ancestry human. Peaceable. Pronouns she. Manner grim. }
  Topic finnan_talk with finnan "Ask Finnan the news" when true { Says "None.". }
  Topic wend_talk with wend "Ask Wend the news" when true { Says "None.". }
  Initially Assert hearsTalk(finnan, green, inn_talk). ${more}
  Goal false.`;
class Greeted {
  // The ids of what each says as they are turned to, in turn.
  static async by(whom: string[], classId: string, more = '', raceId = 'human'): Promise<string[]> {
    const t = await Tiny.start(world(more), { horizon: ['station', 'dominion', 'bonds'], party: [{ name: 'Oswin', raceId, classId }] }), said: string[] = [];
    for (const who of whom) {
      const e = await Played.leg(t.session, `talk_to(t__${who})`);
      said.push((e.voiced ?? []).find(v => v.kind === 'address')?.id ?? 'nothing');
      await Played.leg(t.session, `take_leave(t__${who})`);
    }
    return said;
  }
}
// Edwy, come down a stair in the dark after his brother, had finished "his work before looking round"
// (careful-reader-v3-13, P107; OR-12762).
describe('a line that supposes work', () => {
  const below = `Place hole "the hole" is room underground 1 down. Passage stair "the stair" is path between green and hole.
    Person edwy "Edwy" at hole { Role "come down after a brother". Ancestry human. Peaceable. Manner stoic. }
    Person cook "Cook" at hole { Role "a cook". Ancestry human. Peaceable. }
    Initially Assert hearsTalk(cook, hole, inn_talk).
    Person naivara "Naivara" at green { Role "a charcoal-burner". Ancestry human. Peaceable. }
    Initially Set hire(naivara) to 6.`;
  it('is said of nobody below ground or looking for work, but of whoever keeps a house there, or works above', async () => {
    const t = await Tiny.start(world(below), { horizon: ['station', 'dominion', 'bonds', 'people'] });
    await t.play('>t__hole');
    const idle = (who: string) => VoiceContext.of(t.campaign, { kind: 'address', actor: `t__${who}` } as never, new Set()).idle;
    expect(['edwy', 'cook'].map(idle)).toEqual(['yes', undefined]);
    await t.play('>t__green');
    expect(['naivara', 'wend'].map(idle)).toEqual(['yes', undefined]);
  });
  it('asks that there is some', () => {
    for (const kind of ['address', 'farewell']) {
      const lines = Voice.table(kind)!.lines
        .filter(l => /\bwork\b(?! a )|\b(?:is|are|was|were)\]? doing\b/.test(l.text) && !l.when?.station);
      expect([kind, lines.length > 0, lines.filter(l => l.unless?.idle !== 'yes').map(l => l.id)]).toEqual([kind, true, []]);
    }
  });
});
describe('a greeting', () => {
  it('is by the calling of whoever comes, as the keeper of that house takes it', async () => {
    for (const calling of ['warrior', 'mage', 'thief', 'cleric', 'monk', 'ranger']) {
      expect(await Greeted.by(['finnan'], calling)).toEqual([`address.inn.${calling}`]);
      for (const house of ['shop', 'shrine']) {
        expect(Voice.fitting('address', { moment: 'first', kind: 'person', manner: 'grim', bond: 'stranger', calling, house })
          .map(l => l.id)).toEqual([`address.${house}.${calling}`]);
      }
    }
  });
  it('is by a station other than a hero\'s, and by one\'s own people', async () => {
    const of = async (station: string) => (await Greeted.by(['finnan', 'wend'], 'warrior', `Initially Assert stationOf(party, ${station}).`));
    expect((await of('station_commoner'))[0]).toMatch(/^address\.inn\.(commoner|warrior)$/);
    expect((await of('station_prince'))[0]).toMatch(/^address\.inn\.(aristocrat|warrior)$/);
    expect(await Greeted.by(['finnan'], 'warrior', 'Initially Retract hearsTalk(finnan, green, inn_talk).', 'dwarf')).toEqual(['address.first.own']);
  });
  it('is one\'s own family\'s, a grief\'s or a captive\'s before it is a stranger\'s', async () => {
    expect((await Greeted.by(['finnan'], 'thief', 'Initially Assert kin(party, finnan).'))[0]).toMatch(/^address\.kin\.first/);
    const held = await Greeted.by(['finnan', 'finnan', 'finnan', 'finnan'], 'thief', 'Initially Assert captured(wend, finnan).');
    expect(held.slice(0, 3).every(id => id.startsWith('address.bound.'))).toBe(true);
    expect([new Set(held).size, held[3]]).toEqual([4, 'own-again']);
  });
  it('is never twice in one speaker\'s mouth, and is another\'s only when nothing is left unsaid', async () => {
    const said = await Greeted.by(Array.from({ length: 9 }, () => 'finnan'), 'mage');
    const lines = said.filter(id => id !== 'own-again');
    expect(new Set(lines).size).toBe(lines.length);
    expect(lines.length).toBeGreaterThan(4);
    const two = await Greeted.by(['finnan', 'wend', 'finnan', 'wend', 'finnan', 'wend'], 'monk');
    expect(new Set(two).size).toBe(two.length);
  });
  // OR-8043, OR-8011: chosen by manner alone, a line said to a stranger had been a neighbour's too, and one that looks
  // forward to hearing how it went was said by somebody who had been told, and had paid for it.
  it('is a stranger\'s to nobody who knew the company, and looks forward to nothing already done', () => {
    const strange = /stranger|new face|road dust|know you,|whoever you are|not from here|cannot place|acquaintances/i;
    const said = (kind: string, more: Record<string, string>) => VoiceContext.manners.flatMap(manner =>
      ['day', 'night', 'morning'].flatMap(time => ['first', 'heard', 'again'].flatMap(moment =>
        Voice.tiers(kind, { kind: 'person', number: 'one', manner, time, moment, ...more }).flat().map(l => l.text))));
    for (const bond of ['kin', 'neighbour', 'creditor', 'friend']) {
      expect(said('address', { bond, known: 'yes', home: 'kept' }).filter(t => strange.test(t))).toEqual([]);
      expect(said('farewell', { bond, known: 'yes', home: 'kept', errand: 'done' }).filter(t => strange.test(t)))
        .toEqual([]);
    }
    expect(said('address', { bond: 'stranger' }).some(t => strange.test(t))).toBe(true);
    const forward = /how it goes|Tell me after/;
    expect([said('farewell', { bond: 'stranger', errand: 'done' }), said('farewell', { bond: 'stranger', errand: 'out' })]
      .map(all => all.some(t => forward.test(t)))).toEqual([false, true]);
  });
  it('is short of a name that runs on, and a farewell knows the errand they gave', async () => {
    const t = await Tiny.start(`
      Place green "the green" is room outdoors.
      Company party "You" of 1 at green.
      Relation sent(group). Relation told(group).
      Person leif "Leif, the ferryman, let out of the customs-house" at green { Role "a ferryman". Ancestry human.
        Peaceable. Pronouns he. Manner cheerful. Greets "'Yes?' says Leif.". }
      Topic job with leif "Ask Leif about the rope" when not sent(actor) once { Says "'Splice it.'". On discuss { Assert sent(actor). } }
      Topic back with leif "Tell Leif the rope is spliced" when sent(actor) once { Says "'Good.'".
        On discuss { Assert told(actor). } }
      Objective rope when sent(party) and not told(party) toward leif "Splice the rope.".
      Goal false.`, { horizon: ['inhabitants', 'bonds'] });
    const words = async (command: string) =>
      ((await Played.leg(t.session, command)).voiced ?? []).map(v => v.text).join(' ');
    const round = async (...topics: string[]) => {
      const met = await words('talk_to(t__leif)');
      for (const topic of topics) {
        await Played.leg(t.session, t.campaign.offered().find(o => o.id.startsWith(topic))!.id);
      }
      return [met, await words('take_leave(t__leif)')];
    };
    const first = await round(), given = await round('t__job'), done = await round('t__back');
    expect(given[0]).toBe('Leif turns to you.');
    expect([first, given, done].map(([, left]) => /how it goes/.test(left!))).toEqual([false, true, false]);
  });
  // Dai Probert, shut in an old drift with a beast between him and the day, had joined with "It's not as if anything is
  // keeping me here" (OR-7995).
  it('is of someone in a plight as they are, and nothing keeps them there but it', async () => {
const t = await Tiny.start(world(`
      Person dai "Dai" at green { Role "a hand's boy". Ancestry human. Peaceable. Pronouns he. Manner grim.
        State frightened "Dai stands with his back to the wall.". }`), { horizon: ['inhabitants', 'bonds'] });
    const joins = (who: string) => Voice.fitting('join', VoiceContext.of(t.campaign,
      { kind: 'join', actor: who, command: '' } as Parameters<typeof VoiceContext.of>[1], new Set())).map(l => l.id);
    expect(joins('t__dai')).toEqual(['join.plight']);
    expect(joins('t__finnan')).toEqual(['join.stranger.1', 'join.stranger.2']);
  });
  // And of someone whose own are in the house, somebody is (OR-13183: the woodcutter, her hurt brother in bed there).
  it('is never of nothing to keep them, with one of their family there', async () => {
    const t = await Tiny.start(world(`
      Person wen "Wen" at green { Role "a woodcutter". Ancestry human. Peaceable. Pronouns she. }
      Person bas "Bas" at green { Role "her brother". Ancestry human. Peaceable. Pronouns he. }
      Person ode "Ode" at green { Role "your cousin". Ancestry human. Peaceable. Pronouns they. }
      Initially Assert kin(wen, bas).
      Initially Assert kin(party, ode).`), { horizon: ['inhabitants', 'bonds'] });
    const joins = (who: string) => Voice.fitting('join', VoiceContext.of(t.campaign,
      { kind: 'join', actor: who, command: '' } as Parameters<typeof VoiceContext.of>[1], new Set())).map(l => l.id);
    expect([joins('t__wen'), joins('t__bas')]).toEqual([['join.leaves'], ['join.leaves']]);
    // Never for the company itself, which they come along with.
    expect(joins('t__ode')).not.toContain('join.leaves');
  });
});
