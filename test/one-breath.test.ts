import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';

// One breath of a talk holds one turn of it (OR-14094): whoever has just answered the company, or been asked something
// it has the answers to before it, neither puts a question of their own nor greets it in the same press. Asked about a
// dead boy, Pernel Marsh had said that he would not be long, and asked in the same breath for a lantern to be set down
// for somebody else's mother; and Samwise had answered, and then met the company as a stranger.
class Breath {
  static readonly rats = `Topic asks with gek "Gek asks something of you" when addressed(gek, actor) and not knows(actor, word) once {
      Says "'Will you see to the rats?'". On discuss { Assert knows(actor, word). } }
    Topic takes with gek "Say that you will" answering asks when true { Says "'Good,' says Gek.". }`;
  static readonly hal = `Topic about with gek "Ask Gek about Hal" when true once { Says "'He said that he would not be long,' says Gek.". }`;
  static yard(topics: string): Promise<Tiny> {
    return Tiny.start(`Place yard "the yard" is room outdoors.
      Company party "You" of 1 at yard.
      Person gek "Gek" at yard { Role "merchant". Ancestry human. Peaceable. Pronouns she. Manner proud. }
      Entity word: fact "a word". Entity dead: fact "Hal is dead".
      ${topics} Goal false.`, { horizon: [] });
  }
  // What the last press told: the world's own words, and the tables'.
  static told(t: Tiny): string {
    const e = t.session.campaign.history.at(-1)!;
    return [e.response, ...(e.perceptions ?? []).map(p => p.text), ...(e.voiced ?? []).map(v => v.text)].join(' ');
  }
  static asked(t: Tiny): boolean { return t.session.campaign.world.related('asks').length > 0; }
}
describe('one breath of a talk', () => {
  it('holds an answer and no greeting after it', async () => {
    const t = await Breath.yard(Breath.hal);
    await t.perform('t__about');
    expect(t.session.campaign.history.at(-1)!.voiced?.map(v => v.kind)).toEqual(['answer']);
    expect(Breath.told(t)).toContain('would not be long');
  });
  it('holds an answer and no question of theirs, which is put as they are next turned to', async () => {
    const t = await Breath.yard(`${Breath.hal} ${Breath.rats}`);
    await t.perform('t__about');
    expect(Breath.told(t)).not.toContain('rats');
    expect(Breath.asked(t)).toBe(false);
    expect(t.glance.acts[0]?.label).toBe('Talk to Gek');
    await t.play('Talk to Gek');
    expect(Breath.told(t)).toContain('Will you see to the rats?');
    await t.perform('t__takes');
    expect(Breath.asked(t)).toBe(false);
  });
  it('puts no question over one the company has the answers to still before it', async () => {
    const t = await Breath.yard(`${Breath.hal} ${Breath.rats}
      Topic truly with gek "Say that he is dead" answering about when true { Says "'Dead,' says Gek.". }`);
    await t.perform('t__about');
    await t.play('Take your leave', 'Talk to Gek');
    expect(Breath.told(t)).not.toContain('rats');
    await t.perform('t__truly');
    expect(Breath.told(t)).not.toContain('rats');
    await t.play('Take your leave', 'Talk to Gek');
    expect(Breath.told(t)).toContain('Will you see to the rats?');
  });
  it('holds an answer and the question that it opened, of the one story', async () => {
    const t = await Breath.yard(`Topic about with gek "Tell Gek that Hal is dead" when true once {
        Says "'Dead,' says Gek.". On discuss { Assert knows(actor, dead). } }
      Topic asks with gek "Gek asks who saw it" when addressed(gek, actor) and knows(actor, dead) once { Says "'Who saw it?'". }
      Topic takes with gek "Say that you did" answering asks when true { Says "'Good,' says Gek.". }`);
    await t.perform('t__about');
    expect(Breath.told(t)).toContain('Who saw it?');
  });
  // Marian Brook had something to ask, and was first answered about a dead man; with ground to sell, her talk was only
  // turned from, and for seventy presses nothing on her page or behind it would have her ask (OR-14234).
  it('leaves no aim to hear somebody without its row where they are, whatever they were told first or have besides', async () => {
    const aim = 'Objective hear when not knows(party, word) toward gek "Hear what Gek has to ask.".';
    const truly = `Topic truly with gek "Say that he is dead" answering about when true { Says "'Dead,' says Gek.". }`;
    const spare = 'Topic spare with gek "Ask Gek about iron" when true { Says "\'Dear,\' says Gek.". }';
    for (const said of [['t__about'], ['t__spare'], ['t__about', 't__truly'], ['t__about', 't__spare', 't__truly']]) {
      const t = await Breath.yard([Breath.hal, Breath.rats, aim, spare, ...said.includes('t__truly') ? [truly] : []].join('\n'));
      for (const act of said) { await t.perform(act); }
      expect([said, Breath.asked(t), t.glance.offer!.primary[0]?.label]).toEqual([said, false, 'Talk to Gek']);
      await t.play('Talk to Gek');
      expect(Breath.told(t)).toContain('Will you see to the rats?');
    }
  });
  // Of a hand short of bushel, Samwise had answered, and told in the same breath of a party gone in for a king's horn:
  // the page of a talk holds the answer and what can be said next, and the other story is told once it is left.
  it('holds an answer and no word of another story, which is told once, on the first page after the talk', async () => {
    const horn = `Place lane "the lane" is room outdoors.
      Passage gap "the gap" is path between yard and lane.
      Entity horn: fact "a party went in for the horn".
      Rule tells when at(party, yard) and not knows(party, horn)
        says "'A party went in for the horn,' says Gek." teaches horn { Assert toldBy(party, gek, horn). }`;
    const about = `Topic about with gek "Tell Gek that Hal is dead" when not knows(actor, dead) once {
        Says "'Dead,' says Gek.". On discuss { Assert knows(actor, dead). } }
      Topic who with gek "Ask who saw it" when knows(actor, dead) once { Says "'Nobody,' says Gek.". }`;
    for (const [after, told] of [['wait', /^(?!As you go).*went in for the horn/], ['go(t__gap,t__lane)', /As you go, .*went in for the horn/]] as const) {
      const t = await Breath.yard(`${horn} ${about}`), pages: string[] = [];
      for (const act of ['t__about', 't__who', after, 'wait']) { await t.perform(act); pages.push(Breath.told(t)); }
      expect(pages.map(p => p.includes('the horn'))).toEqual([false, false, true, false]);
      expect(pages[2]).toMatch(told);
    }
  });
});
